"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPaymentIntent = createPaymentIntent;
exports.paymentWebhook = paymentWebhook;
const db_1 = require("../utils/db");
const stripe_1 = require("../lib/stripe");
const config_1 = require("../config");
const email_1 = require("../services/email");
const sms_1 = require("../lib/sms");
// Creates (or reuses) a Stripe PaymentIntent for an order and returns its
// client secret, for the frontend's embedded Stripe Elements card form.
// Unlike a hosted-checkout redirect flow, there's no separate redirect URL
// here - the card form is rendered directly on the checkout page.
async function createPaymentIntent(req, res) {
    try {
        const { orderId } = req.body;
        if (!orderId) {
            return res.status(400).json({ message: 'Order ID is required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order, error } = await supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .eq('user_id', req.user.id)
            .single();
        if (error || !order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        if (order.payment_status === 'completed') {
            return res.status(400).json({ message: 'Order already paid' });
        }
        const { data: user } = await supabase
            .from('website_users')
            .select('name, email, phone')
            .eq('id', req.user.id)
            .single();
        const fullName = order.shipping_address?.fullName || user?.name || 'Customer';
        const amountCents = Math.round(Number(order.total) * 100);
        const stripe = (0, stripe_1.getStripeClient)();
        // Reuse the existing PaymentIntent if the user re-opens checkout (e.g.
        // after a failed card) instead of creating a new one each time, so a
        // retried payment still lands on the same order via payment_id.
        let paymentIntent;
        if (order.payment_id) {
            try {
                paymentIntent = await stripe.paymentIntents.retrieve(order.payment_id);
                if (paymentIntent.status === 'succeeded' || paymentIntent.status === 'canceled') {
                    paymentIntent = null;
                }
            }
            catch {
                paymentIntent = null;
            }
        }
        if (!paymentIntent) {
            paymentIntent = await stripe.paymentIntents.create({
                amount: amountCents,
                currency: 'lkr',
                description: `Order #${order.order_number}`,
                receipt_email: user?.email || order.email || undefined,
                metadata: {
                    order_id: order.id,
                    order_number: order.order_number,
                },
                shipping: order.shipping_address
                    ? {
                        name: fullName,
                        address: {
                            line1: order.shipping_address.addressLine1 || order.shipping_address.address || '',
                            line2: order.shipping_address.addressLine2 || undefined,
                            city: order.shipping_address.city || '',
                            postal_code: order.shipping_address.postalCode || undefined,
                            country: order.shipping_address.country || 'LK',
                        },
                    }
                    : undefined,
            }, { idempotencyKey: `order-${order.id}` });
            await supabase
                .from('orders')
                .update({ payment_id: paymentIntent.id, updated_at: new Date().toISOString() })
                .eq('id', order.id);
        }
        res.json({ success: true, clientSecret: paymentIntent.client_secret });
    }
    catch (error) {
        console.error('Create payment intent error:', error);
        res.status(500).json({ message: error?.message || 'Failed to initiate payment' });
    }
}
// Stripe webhook handler. Mounted with a raw-body parser (see index.ts) so
// the signature can be verified against the exact bytes received. This is
// the source of truth for marking an order paid - the frontend's own
// confirmPayment() result is never trusted on its own, since a user could
// close the tab before it resolves, or a 3DS redirect could complete
// out-of-band.
async function paymentWebhook(req, res) {
    const stripe = (0, stripe_1.getStripeClient)();
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], config_1.STRIPE_WEBHOOK_SECRET);
    }
    catch (err) {
        console.error('Stripe webhook signature verification failed:', err);
        return res.sendStatus(400);
    }
    try {
        if (event.type !== 'payment_intent.succeeded' &&
            event.type !== 'payment_intent.payment_failed' &&
            event.type !== 'charge.refunded') {
            return res.sendStatus(200);
        }
        const supabase = (0, db_1.getSupabaseClient)();
        if (event.type === 'charge.refunded') {
            const charge = event.data.object;
            if (!charge.payment_intent)
                return res.sendStatus(200);
            const { data: refundedOrder } = await supabase
                .from('orders')
                .select('*')
                .eq('payment_id', charge.payment_intent)
                .single();
            if (!refundedOrder)
                return res.sendStatus(200);
            await supabase
                .from('orders')
                .update({ payment_status: 'refunded', updated_at: new Date().toISOString() })
                .eq('id', refundedOrder.id);
            return res.sendStatus(200);
        }
        const paymentIntent = event.data.object;
        const orderId = paymentIntent.metadata?.order_id;
        const orderNumber = paymentIntent.metadata?.order_number;
        const { data: matchedOrder, error: matchedOrderError } = orderId
            ? await supabase.from('orders').select('*').eq('id', orderId).single()
            : await supabase.from('orders').select('*').eq('payment_id', paymentIntent.id).single();
        if (matchedOrderError || !matchedOrder) {
            console.error('Order not found for Stripe webhook, payment_intent:', paymentIntent.id);
            return res.sendStatus(200);
        }
        // The same event can be delivered more than once; make this safe to repeat.
        if (matchedOrder.payment_status === 'completed' || matchedOrder.payment_status === 'failed') {
            console.log(`Order ${orderNumber || matchedOrder.id} already ${matchedOrder.payment_status}; ignoring duplicate webhook`);
            return res.sendStatus(200);
        }
        const payment_status = event.type === 'payment_intent.succeeded' ? 'completed' : 'failed';
        const order_status = event.type === 'payment_intent.succeeded' ? 'processing' : 'cancelled';
        const { error: updateError } = await supabase
            .from('orders')
            .update({
            payment_status,
            order_status,
            payment_id: paymentIntent.id,
            payment_method: 'card',
            updated_at: new Date().toISOString(),
        })
            .eq('id', matchedOrder.id);
        if (updateError) {
            console.error('Failed to update order from webhook:', updateError);
            return res.sendStatus(500);
        }
        console.log(`Order ${matchedOrder.order_number} updated: payment=${payment_status}, order=${order_status}`);
        const { data: user } = await supabase
            .from('website_users')
            .select('email, name, phone')
            .eq('id', matchedOrder.user_id)
            .single();
        const customerPhone = matchedOrder.shipping_address?.phone || user?.phone;
        const customerName = user?.name || matchedOrder.shipping_address?.fullName || 'Customer';
        if (event.type === 'payment_intent.succeeded') {
            try {
                if (user?.email) {
                    const emailHtml = (0, email_1.getOrderStatusUpdateEmail)({
                        orderNumber: matchedOrder.order_number,
                        customerName,
                        status: 'processing',
                    });
                    await (0, email_1.sendEmail)({
                        to: user.email,
                        subject: `Payment Successful - Order ${matchedOrder.order_number}`,
                        html: emailHtml,
                    });
                }
                if (customerPhone) {
                    await (0, sms_1.sendOrderConfirmationSMS)(customerPhone, matchedOrder.order_number, customerName);
                }
                await (0, sms_1.sendAdminOrderNotificationSMS)(matchedOrder.order_number, customerName, customerPhone || 'N/A', matchedOrder.total);
            }
            catch (notificationError) {
                console.error('Failed to send payment success notifications:', notificationError);
            }
        }
        else {
            try {
                if (customerPhone) {
                    await (0, sms_1.sendOrderCancelledSMS)(customerPhone, matchedOrder.order_number, customerName);
                }
            }
            catch (notificationError) {
                console.error('Failed to send payment failure notification:', notificationError);
            }
        }
        res.sendStatus(200);
    }
    catch (error) {
        console.error('Stripe webhook error:', error);
        res.sendStatus(500);
    }
}
