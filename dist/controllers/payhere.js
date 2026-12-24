"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPayHereCheckout = createPayHereCheckout;
exports.payhereNotify = payhereNotify;
const db_1 = require("../utils/db");
const config_1 = require("../config");
const payhere_1 = require("../lib/payhere");
const email_1 = require("../services/email");
const sms_1 = require("../lib/sms");
function backendUrl() {
    return process.env.BACKEND_URL || 'https://lifting-social-backend.vercel.app';
}
// Returns the checkout URL + signed hidden fields for the frontend to build
// an auto-submitting form against PayHere's hosted checkout - the same
// redirect pattern PayHere's own docs describe, no SDK involved.
async function createPayHereCheckout(req, res) {
    try {
        const { orderId } = req.body;
        if (!orderId)
            return res.status(400).json({ message: 'Order ID is required' });
        if (!config_1.PAYHERE_MERCHANT_ID)
            return res.status(500).json({ message: 'PayHere is not configured' });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order, error } = await supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .eq('user_id', req.user.id)
            .single();
        if (error || !order)
            return res.status(404).json({ message: 'Order not found' });
        if (order.payment_status === 'completed') {
            return res.status(400).json({ message: 'Order already paid' });
        }
        const { data: user } = await supabase
            .from('website_users')
            .select('name, email, phone')
            .eq('id', req.user.id)
            .single();
        const amount = Number(order.total);
        const hash = (0, payhere_1.buildCheckoutHash)(order.order_number, amount);
        const fullName = order.shipping_address?.fullName || user?.name || 'Customer';
        const [firstName, ...rest] = fullName.trim().split(/\s+/);
        const lastName = rest.join(' ') || firstName;
        await supabase.from('orders').update({ payment_gateway: 'payhere' }).eq('id', order.id);
        res.json({
            checkoutUrl: (0, payhere_1.payhereCheckoutUrl)(),
            fields: {
                merchant_id: config_1.PAYHERE_MERCHANT_ID,
                return_url: `${process.env.FRONTEND_URL}/order-confirmation/${order.id}`,
                cancel_url: `${process.env.FRONTEND_URL}/checkout`,
                notify_url: `${backendUrl()}/api/payments/payhere/notify`,
                order_id: order.order_number,
                items: `Order ${order.order_number}`,
                currency: 'LKR',
                amount: amount.toFixed(2),
                first_name: firstName || 'Customer',
                last_name: lastName || firstName || 'Customer',
                email: user?.email || order.email || 'customer@theliftingsocial.com',
                phone: order.shipping_address?.phone || user?.phone || '',
                address: order.shipping_address?.address || '',
                city: order.shipping_address?.city || '',
                country: 'Sri Lanka',
                hash,
            },
        });
    }
    catch (err) {
        console.error('Create PayHere checkout error:', err);
        res.status(500).json({ message: 'Failed to initiate PayHere payment' });
    }
}
// PayHere IPN webhook - posted as application/x-www-form-urlencoded (see
// index.ts for the matching body-parser mounted ahead of the global JSON
// parser, same pattern as the Stripe webhook's raw-body requirement).
async function payhereNotify(req, res) {
    try {
        const body = req.body;
        const { merchant_id: merchantId, order_id: orderId, payhere_amount: payhereAmount, payhere_currency: payhereCurrency, status_code: statusCode, md5sig, payment_id: paymentId, } = body;
        if (!merchantId || !orderId || !md5sig || !statusCode) {
            return res.sendStatus(400);
        }
        const valid = (0, payhere_1.verifyNotifySignature)({ merchantId, orderId, payhereAmount, payhereCurrency, statusCode, md5sig });
        if (!valid) {
            console.error('PayHere IPN signature verification failed for order:', orderId);
            return res.sendStatus(400);
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order } = await supabase.from('orders').select('*').eq('order_number', orderId).single();
        if (!order) {
            console.error('Order not found for PayHere IPN, order_number:', orderId);
            return res.sendStatus(200);
        }
        if (order.payment_status === 'completed' || order.payment_status === 'failed') {
            return res.sendStatus(200); // already handled, idempotent
        }
        let payment_status = null;
        let order_status = null;
        if (statusCode === payhere_1.PAYHERE_STATUS.PAID) {
            payment_status = 'completed';
            order_status = 'processing';
        }
        else if ([payhere_1.PAYHERE_STATUS.CANCELLED, payhere_1.PAYHERE_STATUS.FAILED, payhere_1.PAYHERE_STATUS.CHARGEBACK].includes(statusCode)) {
            payment_status = 'failed';
            order_status = 'cancelled';
        }
        else {
            return res.sendStatus(200); // pending - nothing to update yet
        }
        await supabase
            .from('orders')
            .update({ payment_status, order_status, payment_id: paymentId, payment_method: 'card', payment_gateway: 'payhere' })
            .eq('id', order.id);
        const { data: user } = await supabase
            .from('website_users')
            .select('email, name, phone')
            .eq('id', order.user_id)
            .single();
        const customerPhone = order.shipping_address?.phone || user?.phone;
        const customerName = user?.name || order.shipping_address?.fullName || 'Customer';
        if (payment_status === 'completed') {
            try {
                if (user?.email) {
                    await (0, email_1.sendEmail)({
                        to: user.email,
                        subject: `Payment Successful - Order ${order.order_number}`,
                        html: (0, email_1.getOrderStatusUpdateEmail)({ orderNumber: order.order_number, customerName, status: 'processing' }),
                    });
                }
                if (customerPhone)
                    await (0, sms_1.sendOrderConfirmationSMS)(customerPhone, order.order_number, customerName);
                await (0, sms_1.sendAdminOrderNotificationSMS)(order.order_number, customerName, customerPhone || 'N/A', order.total);
            }
            catch (notificationError) {
                console.error('Failed to send PayHere payment success notifications:', notificationError);
            }
        }
        else if (customerPhone) {
            try {
                await (0, sms_1.sendOrderCancelledSMS)(customerPhone, order.order_number, customerName);
            }
            catch (notificationError) {
                console.error('Failed to send PayHere payment failure notification:', notificationError);
            }
        }
        res.sendStatus(200);
    }
    catch (err) {
        console.error('PayHere IPN error:', err);
        res.sendStatus(500);
    }
}
