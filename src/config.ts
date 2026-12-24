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
// Separate OAuth client registered as a Google "Desktop app" type, used by
// LiftSync's native loopback-redirect sign-in flow (no client secret - PKCE).
export const LIFTSYNC_GOOGLE_CLIENT_ID = process.env.LIFTSYNC_GOOGLE_CLIENT_ID || ''
export const LIFTSYNC_GOOGLE_CLIENT_SECRET = process.env.LIFTSYNC_GOOGLE_CLIENT_SECRET || ''
// Ed25519 private key (PEM, PKCS8) used to sign LiftSync license payloads.
// The matching public key is embedded in the desktop app build to verify
// signatures offline - see the plan's Security section for why this must be
// asymmetric (HMAC would let anyone extract the verification secret from the
// packaged Electron app and forge unlimited valid licenses).
// Normalize literal "\n" sequences to real newlines - most env var UIs
// (Render, Vercel, etc.) mangle multi-line PEM values pasted as a single
// line unless this is done; a no-op if real newlines were preserved.
//
// Deliberately NOT fail-fast like JWT_SECRET above: this backend serves the
// whole public website, and LiftSync licensing is one optional feature of
// it. A missing key here should only break /api/liftsync/* routes (handled
// in src/utils/license.ts, which throws there instead), never take down
// unrelated routes like /api/products.
export const LIFTSYNC_LICENSE_PRIVATE_KEY = (process.env.LIFTSYNC_LICENSE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
// Shared secret for authenticating inbound WL-System sync webhooks.
// Must match SYNC_API_KEY configured on the WL-System backend.
export const SYNC_API_KEY = process.env.SYNC_API_KEY || ''

// Stripe payment gateway (https://dashboard.stripe.com)
export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || ''
// Signing secret for the /api/payments/webhook endpoint - from the dashboard
// under Developers > Webhooks once that URL is registered there, or from
// `stripe listen` output when testing locally.
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || ''

// PayHere payment gateway (https://www.payhere.lk) - Sri Lanka-focused
// alternative to Stripe, hosted-checkout redirect + MD5-signed IPN webhook,
// no SDK. Admin picks which of Stripe/PayHere is active via app_settings.
export const PAYHERE_MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || ''
export const PAYHERE_MERCHANT_SECRET = process.env.PAYHERE_MERCHANT_SECRET || ''
// 'sandbox' or 'live' - controls which PayHere checkout host is used.
export const PAYHERE_MODE = process.env.PAYHERE_MODE || 'sandbox'

// Meta Graph API / Facebook Page sync. All optional until the admin finishes
// Meta Developer App setup; sync/webhook code must degrade gracefully (clear
// "not configured" status) rather than throw when these are empty.
export const META_APP_ID = process.env.META_APP_ID || ''
export const META_APP_SECRET = process.env.META_APP_SECRET || ''
export const FACEBOOK_PAGE_ID = process.env.FACEBOOK_PAGE_ID || ''
export const FACEBOOK_PAGE_ACCESS_TOKEN = process.env.FACEBOOK_PAGE_ACCESS_TOKEN || ''
export const META_GRAPH_API_VERSION = process.env.META_GRAPH_API_VERSION || 'v21.0'
// Arbitrary string the admin picks and enters into Meta's webhook subscription
// dialog; the GET verification handshake checks it matches before confirming.
export const FACEBOOK_WEBHOOK_VERIFY_TOKEN = process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN || ''
