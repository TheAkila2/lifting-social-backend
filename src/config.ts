import dotenv from 'dotenv'
import path from 'path'

// Load .env file from the project root
dotenv.config({ path: path.resolve(__dirname, '../.env') })

export const SUPABASE_URL = process.env.SUPABASE_URL || ''
export const SUPABASE_KEY = process.env.SUPABASE_KEY || ''
export const JWT_SECRET = process.env.JWT_SECRET || 'change_me'
// Fail fast in production rather than signing tokens with a known default secret.
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || JWT_SECRET === 'change_me')) {
  throw new Error('JWT_SECRET must be set to a strong value in production')
}
export const PORT = process.env.PORT ? Number(process.env.PORT) : 5000
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || ''
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || ''
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || ''
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || ''
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || ''
// Shared secret for authenticating inbound WL-System sync webhooks.
// Must match SYNC_API_KEY configured on the WL-System backend.
export const SYNC_API_KEY = process.env.SYNC_API_KEY || ''

// Payments.lk payment gateway (https://payments.lk)
export const PAYMENTS_LK_SECRET_KEY = process.env.PAYMENTS_LK_SECRET_KEY || ''
// Signing secret for the /api/payments/webhook endpoint, from the dashboard
// under Developers > Webhooks once that URL is registered there.
export const PAYMENTS_LK_WEBHOOK_SECRET = process.env.PAYMENTS_LK_WEBHOOK_SECRET || ''
