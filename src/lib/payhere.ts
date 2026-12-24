import crypto from 'crypto'
import { PAYHERE_MERCHANT_ID, PAYHERE_MERCHANT_SECRET, PAYHERE_MODE } from '../config'

export function payhereCheckoutUrl() {
  return PAYHERE_MODE === 'live' ? 'https://www.payhere.lk/pay/checkout' : 'https://sandbox.payhere.lk/pay/checkout'
}

// Same algorithm PayHere's own docs specify, confirmed against a working
// reference implementation: merchant_id + order_id + amount + currency +
// md5(merchant_secret), each step uppercased before the next hash.
function hashedSecret(): string {
  return crypto.createHash('md5').update(PAYHERE_MERCHANT_SECRET).digest('hex').toUpperCase()
}

export function buildCheckoutHash(orderId: string, amount: number, currency = 'LKR'): string {
  const formattedAmount = amount.toFixed(2)
  return crypto
    .createHash('md5')
    .update(`${PAYHERE_MERCHANT_ID}${orderId}${formattedAmount}${currency}${hashedSecret()}`)
    .digest('hex')
    .toUpperCase()
}

// IPN (notify) signature check - same shape as the checkout hash but
// includes the status code PayHere is reporting, and compares against
// payhere_amount/payhere_currency as PayHere echoes them back (not
// necessarily identical formatting to what we originally sent).
export function verifyNotifySignature(params: {
  merchantId: string
  orderId: string
  payhereAmount: string
  payhereCurrency: string
  statusCode: string
  md5sig: string
}): boolean {
  const { merchantId, orderId, payhereAmount, payhereCurrency, statusCode, md5sig } = params
  if (merchantId !== PAYHERE_MERCHANT_ID) return false

  const localHash = crypto
    .createHash('md5')
    .update(`${merchantId}${orderId}${payhereAmount}${payhereCurrency}${statusCode}${hashedSecret()}`)
    .digest('hex')
    .toUpperCase()

  const a = Buffer.from(localHash)
  const b = Buffer.from(md5sig.toUpperCase())
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export const PAYHERE_STATUS = {
  PAID: '2',
  PENDING: '0',
  CANCELLED: '-1',
  FAILED: '-2',
  CHARGEBACK: '-3',
} as const
