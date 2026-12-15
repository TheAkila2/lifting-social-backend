import crypto from 'crypto'
import { LIFTSYNC_LICENSE_PRIVATE_KEY } from '../config'

export interface LicensePayload {
  email: string
  name: string | null
  googleId: string
  expiresAt: string
  status: 'active' | 'revoked'
  issuedAt: string
}

// Canonical (stable key order) JSON so the same payload always signs/verifies
// identically regardless of object property insertion order.
function canonicalize(payload: LicensePayload): string {
  return JSON.stringify({
    email: payload.email,
    name: payload.name,
    googleId: payload.googleId,
    expiresAt: payload.expiresAt,
    status: payload.status,
    issuedAt: payload.issuedAt,
  })
}

// Signs with the server-only Ed25519 private key. The desktop app verifies
// with the matching public key, which is safe to embed in the client build -
// see the plan's Security section for why this must be asymmetric, not HMAC.
export function signLicensePayload(payload: LicensePayload): { payload: LicensePayload; signature: string } {
  if (!LIFTSYNC_LICENSE_PRIVATE_KEY) {
    throw new Error('LIFTSYNC_LICENSE_PRIVATE_KEY is not configured')
  }
  const privateKey = crypto.createPrivateKey(LIFTSYNC_LICENSE_PRIVATE_KEY)
  const message = Buffer.from(canonicalize(payload), 'utf-8')
  const signature = crypto.sign(null, message, privateKey)
  return { payload, signature: signature.toString('base64') }
}

// Cryptographically-random activation code, e.g. LIFT-4F2K-9XQ2. Avoids
// visually-ambiguous characters (0/O, 1/I/L) since these are read aloud /
// typed by hand.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function generateActivationCode(): string {
  function group(len: number) {
    const bytes = crypto.randomBytes(len)
    let out = ''
    for (let i = 0; i < len; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
    return out
  }
  return `LIFT-${group(4)}-${group(4)}`
}
