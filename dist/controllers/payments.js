"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPayment = createPayment;
exports.paymentWebhook = paymentWebhook;
// PayHere integration stub. Fill in with real PayHere SDK/HTTP calls.
async function createPayment(req, res) {
    const { orderId, amount, currency = 'LKR' } = req.body;
    if (!orderId || !amount)
        return res.status(400).json({ message: 'Missing fields' });
    // TODO: create payment with PayHere and return payment URL/token
    return res.json({ ok: true, provider: 'payhere', paymentUrl: `https://payhere.example/pay?order=${orderId}` });
}
async function paymentWebhook(req, res) {
    // PayHere will call this endpoint with payment status updates.
    // Validate signature, update order status.
    console.log('payment webhook', req.body);
    res.status(200).send('OK');
}
