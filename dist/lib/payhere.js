"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYHERE_STATUS = void 0;
exports.payhereCheckoutUrl = payhereCheckoutUrl;
exports.buildCheckoutHash = buildCheckoutHash;
exports.verifyNotifySignature = verifyNotifySignature;
const crypto_1 = __importDefault(require("crypto"));
const config_1 = require("../config");
function payhereCheckoutUrl() {
    return config_1.PAYHERE_MODE === 'live' ? 'https://www.payhere.lk/pay/checkout' : 'https://sandbox.payhere.lk/pay/checkout';
}
// Same algorithm PayHere's own docs specify, confirmed against a working
// reference implementation: merchant_id + order_id + amount + currency +
// md5(merchant_secret), each step uppercased before the next hash.
function hashedSecret() {
    return crypto_1.default.createHash('md5').update(config_1.PAYHERE_MERCHANT_SECRET).digest('hex').toUpperCase();
}
function buildCheckoutHash(orderId, amount, currency = 'LKR') {
    const formattedAmount = amount.toFixed(2);
    return crypto_1.default
        .createHash('md5')
        .update(`${config_1.PAYHERE_MERCHANT_ID}${orderId}${formattedAmount}${currency}${hashedSecret()}`)
        .digest('hex')
        .toUpperCase();
}
// IPN (notify) signature check - same shape as the checkout hash but
// includes the status code PayHere is reporting, and compares against
// payhere_amount/payhere_currency as PayHere echoes them back (not
// necessarily identical formatting to what we originally sent).
function verifyNotifySignature(params) {
    const { merchantId, orderId, payhereAmount, payhereCurrency, statusCode, md5sig } = params;
    if (merchantId !== config_1.PAYHERE_MERCHANT_ID)
        return false;
    const localHash = crypto_1.default
        .createHash('md5')
        .update(`${merchantId}${orderId}${payhereAmount}${payhereCurrency}${statusCode}${hashedSecret()}`)
        .digest('hex')
        .toUpperCase();
    const a = Buffer.from(localHash);
    const b = Buffer.from(md5sig.toUpperCase());
    return a.length === b.length && crypto_1.default.timingSafeEqual(a, b);
}
exports.PAYHERE_STATUS = {
    PAID: '2',
    PENDING: '0',
    CANCELLED: '-1',
    FAILED: '-2',
    CHARGEBACK: '-3',
};
