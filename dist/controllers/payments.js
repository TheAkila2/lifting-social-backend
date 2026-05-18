"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPayment = createPayment;
exports.paymentWebhook = paymentWebhook;
const db_1 = require("../utils/db");
const crypto_1 = __importDefault(require("crypto"));
const email_1 = require("../services/email");
const sms_1 = require("../lib/sms");
// Generate PayHere hash for payment request
function generatePayHereHash(params) {
    const { merchant_id, order_id, amount, currency, merchant_secret } = params;
    // First, hash the merchant secret
    const merchant_secret_hash = crypto_1.default.createHash('md5').update(merchant_secret).digest('hex').toUpperCase();
    // Concatenate values
    const hash_string = `${merchant_id}${order_id}${amount}${currency}${merchant_secret_hash}`;
    // Hash the concatenated string
    const final_hash = crypto_1.default.createHash('md5').update(hash_string).digest('hex').toUpperCase();
    console.log('[PayHere Hash Debug]', {
        merchant_id,
        order_id,
        amount,
        currency,
        merchant_secret_length: merchant_secret.length,
        merchant_secret_hash,
        hash_string,
        final_hash,
    });
    return final_hash;
}
// Create payment with PayHere
async function createPayment(req, res) {
    try {
        const { orderId } = req.body;
        if (!orderId) {
            return res.status(400).json({ message: 'Order ID is required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Get order details
        const { data: order, error } = await supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .eq('user_id', req.user.id)
            .single();
        if (error || !order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        // Check if order is already paid
        if (order.payment_status === 'completed') {
            return res.status(400).json({ message: 'Order already paid' });
        }
        // Check if mock mode is enabled (for development/testing without valid PayHere credentials)
        if (process.env.PAYHERE_MOCK_MODE === 'true') {
            console.log('[Mock Mode] PayHere payment creation in mock mode');
            try {
                // Safely extract names from shipping address
                const fullName = order.shipping_address?.fullName || 'Customer';
                const namesParts = fullName.split(' ');
                const firstName = namesParts[0] || 'Customer';
                const lastName = namesParts.slice(1).join(' ') || '';
                const orderId = order.order_number || order.id;
                const orderIdStr = String(orderId).substring(0, 8);
                const amount = order.total ? String(order.total).includes('.') ? order.total : order.total.toFixed(2) : '0.00';
                const paymentData = {
                    merchant_id: process.env.PAYHERE_MERCHANT_ID || 'MOCK_MERCHANT',
                    return_url: `${process.env.FRONTEND_URL}/payment-callback`,
                    cancel_url: `${process.env.FRONTEND_URL}/checkout`,
                    notify_url: `${process.env.API_URL}/api/payments/webhook`,
                    order_id: orderId,
                    items: `Order #${orderIdStr}`,
                    currency: 'LKR',
                    amount: amount,
                    first_name: firstName,
                    last_name: lastName,
                    email: order.email || 'customer@example.com',
                    phone: order.shipping_address?.phone || '',
                    address: order.shipping_address?.address || '',
                    city: order.shipping_address?.city || '',
                    country: 'Sri Lanka',
                    hash: 'mock_hash_for_testing',
                };
                console.log('[Mock Mode] Payment data created successfully', paymentData);
                return res.json({
                    success: true,
                    paymentData,
                    paymentUrl: `${process.env.FRONTEND_URL}/mock-payment`,
                    isMockMode: true,
                });
            }
            catch (mockError) {
                console.error('[Mock Mode] Error creating mock payment data:', mockError);
                return res.status(500).json({ message: 'Failed to create mock payment data', error: String(mockError) });
            }
        }
        // PayHere credentials from environment
        const merchant_id = process.env.PAYHERE_MERCHANT_ID || '';
        const merchant_secret_encoded = process.env.PAYHERE_MERCHANT_SECRET || '';
        // Decode the merchant secret from base64 (it's stored encoded for security)
        const merchant_secret = Buffer.from(merchant_secret_encoded, 'base64').toString('utf-8');
        if (!merchant_id || !merchant_secret) {
            console.error('PayHere credentials not configured');
            return res.status(500).json({ message: 'Payment gateway not configured' });
        }
        // Generate hash
        const amount = order.total.toFixed(2);
        const currency = 'LKR';
        const order_id = order.order_number || order.id;
        const hash = generatePayHereHash({
            merchant_id,
            order_id,
            amount,
            currency,
            merchant_secret,
        });
        // Get user details for payment form
        const { data: user } = await supabase
            .from('website_users')
            .select('name, email, phone')
            .eq('id', req.user.id)
            .single();
        // Return payment details for frontend to submit to PayHere
        const paymentData = {
            merchant_id,
            return_url: `${process.env.FRONTEND_URL}/payment-callback`,
            cancel_url: `${process.env.FRONTEND_URL}/checkout`,
            notify_url: `${process.env.API_URL}/api/payments/webhook`,
            order_id,
            items: `Order #${order_id.substring(0, 8)}`,
            currency,
            amount,
            first_name: order.shipping_address.fullName.split(' ')[0] || user?.name || 'Customer',
            last_name: order.shipping_address.fullName.split(' ').slice(1).join(' ') || '',
            email: user?.email || 'customer@example.com',
            phone: order.shipping_address.phone || user?.phone || '',
            address: order.shipping_address.address || '',
            city: order.shipping_address.city || '',
            country: 'Sri Lanka',
            hash,
        };
        console.log('[PayHere Payment Data]', {
            paymentData,
            paymentUrl: process.env.PAYHERE_SANDBOX === 'true'
                ? 'https://sandbox.payhere.lk/pay/checkout'
                : 'https://www.payhere.lk/pay/checkout',
        });
        res.json({
            success: true,
            paymentData,
            paymentUrl: process.env.PAYHERE_SANDBOX === 'true'
                ? 'https://sandbox.payhere.lk/pay/checkout'
                : 'https://www.payhere.lk/pay/checkout'
        });
    }
    catch (error) {
        console.error('Create payment error:', error);
        res.status(500).json({ message: 'Failed to create payment' });
    }
}
// PayHere webhook handler
async function paymentWebhook(req, res) {
    try {
        console.log('PayHere webhook received:', req.body);
        const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig, payment_id, method, } = req.body;
        // Validate webhook signature
        const merchant_secret_encoded = process.env.PAYHERE_MERCHANT_SECRET || '';
        const merchant_secret = Buffer.from(merchant_secret_encoded, 'base64').toString('utf-8');
        const local_md5sig = crypto_1.default
            .createHash('md5')
            .update(`${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${crypto_1.default.createHash('md5').update(merchant_secret).digest('hex').toUpperCase()}`)
            .digest('hex')
            .toUpperCase();
        if (local_md5sig !== md5sig) {
            console.error('Invalid PayHere webhook signature');
            console.error('Expected sig:', local_md5sig);
            console.error('Received sig:', md5sig);
            return res.status(400).send('Invalid signature');
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: matchedOrder, error: matchedOrderError } = await supabase
            .from('orders')
            .select('*')
            .or(`id.eq.${order_id},order_number.eq.${order_id}`)
            .single();
        if (matchedOrderError || !matchedOrder) {
            console.error('Order not found for payment webhook:', order_id);
            return res.status(404).send('Order not found');
        }
        // Update order based on status_code
        // 2 = Success, 0 = Pending, -1 = Canceled, -2 = Failed, -3 = Chargedback
        let payment_status;
        let order_status;
        switch (parseInt(status_code)) {
            case 2:
                payment_status = 'completed';
                order_status = 'processing';
                break;
            case 0:
                payment_status = 'pending';
                order_status = 'pending';
                break;
            case -1:
                payment_status = 'failed';
                order_status = 'cancelled';
                break;
            case -2:
                payment_status = 'failed';
                order_status = 'cancelled';
                break;
            case -3:
                payment_status = 'refunded';
                order_status = 'cancelled';
                break;
            default:
                payment_status = 'pending';
                order_status = 'pending';
        }
        const { error } = await supabase
            .from('orders')
            .update({
            payment_status,
            order_status,
            payment_id,
            payment_method: method || 'card',
            updated_at: new Date().toISOString(),
        })
            .eq('id', matchedOrder.id);
        if (error) {
            console.error('Failed to update order:', error);
            return res.status(500).send('Failed to update order');
        }
        console.log(`Order ${order_id} updated: payment=${payment_status}, order=${order_status}`);
        // Send notifications on successful payment
        if (status_code === '2') {
            try {
                const order = matchedOrder;
                if (order) {
                    const { data: user } = await supabase
                        .from('website_users')
                        .select('email, name, phone')
                        .eq('id', order.user_id)
                        .single();
                    // Send email notification
                    if (user?.email) {
                        const emailHtml = (0, email_1.getOrderStatusUpdateEmail)({
                            orderNumber: order.order_number,
                            customerName: user.name || order.shipping_address.fullName,
                            status: 'processing'
                        });
                        await (0, email_1.sendEmail)({
                            to: user.email,
                            subject: `Payment Successful - Order ${order.order_number}`,
                            html: emailHtml
                        });
                        console.log(`📧 Payment success email sent to ${user.email}`);
                    }
                    // Send SMS notification to customer
                    const customerPhone = order.shipping_address?.phone || user?.phone;
                    const customerName = user?.name || order.shipping_address?.fullName || 'Customer';
                    if (customerPhone) {
                        try {
                            const smsResult = await (0, sms_1.sendOrderConfirmationSMS)(customerPhone, order.order_number, customerName);
                            if (smsResult.success) {
                                console.log(`✅ Order confirmation SMS sent to ${customerPhone}`);
                            }
                            else {
                                console.warn(`⚠️ Order confirmation SMS failed: ${smsResult.message}`);
                            }
                        }
                        catch (smsError) {
                            console.error('Error sending order confirmation SMS:', smsError);
                        }
                    }
                    // Send admin notification SMS
                    try {
                        const adminSmsResult = await (0, sms_1.sendAdminOrderNotificationSMS)(order.order_number, customerName, customerPhone || 'N/A', order.total);
                        if (adminSmsResult.success) {
                            console.log(`✅ Admin notification SMS sent`);
                        }
                        else {
                            console.warn(`⚠️ Admin notification SMS failed: ${adminSmsResult.message}`);
                        }
                    }
                    catch (adminSmsError) {
                        console.error('Error sending admin SMS:', adminSmsError);
                        // Don't fail if admin SMS fails
                    }
                }
            }
            catch (notificationError) {
                console.error('Failed to send payment notifications:', notificationError);
                // Don't fail the webhook if notifications fail
            }
        }
        // Send cancellation SMS if payment failed
        if (status_code === '-1' || status_code === '-2' || status_code === '-3') {
            try {
                const order = matchedOrder;
                if (order) {
                    const { data: user } = await supabase
                        .from('website_users')
                        .select('name, phone')
                        .eq('id', order.user_id)
                        .single();
                    const customerPhone = order.shipping_address?.phone || user?.phone;
                    const customerName = user?.name || order.shipping_address?.fullName || 'Customer';
                    if (customerPhone) {
                        try {
                            await (0, sms_1.sendOrderCancelledSMS)(customerPhone, order.order_number, customerName);
                            console.log(`✅ Order cancellation SMS sent to ${customerPhone}`);
                        }
                        catch (smsError) {
                            console.error('Error sending cancellation SMS:', smsError);
                        }
                    }
                }
            }
            catch (cancelError) {
                console.error('Error handling order cancellation SMS:', cancelError);
            }
        }
        res.status(200).send('OK');
    }
    catch (error) {
        console.error('Payment webhook error:', error);
        res.status(500).send('Error processing webhook');
    }
}
