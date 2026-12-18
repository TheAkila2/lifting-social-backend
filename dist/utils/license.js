"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signLicensePayload = signLicensePayload;
exports.generateActivationCode = generateActivationCode;
const crypto_1 = __importDefault(require("crypto"));
const config_1 = require("../config");
// Canonical (stable key order) JSON so the same payload always signs/verifies
// identically regardless of object property insertion order.
function canonicalize(payload) {
    return JSON.stringify({
        email: payload.email,
        name: payload.name,
        googleId: payload.googleId,
        expiresAt: payload.expiresAt,
        status: payload.status,
        issuedAt: payload.issuedAt,
    });
}
// Signs with the server-only Ed25519 private key. The desktop app verifies
// with the matching public key, which is safe to embed in the client build -
// see the plan's Security section for why this must be asymmetric, not HMAC.
function signLicensePayload(payload) {
    if (!config_1.LIFTSYNC_LICENSE_PRIVATE_KEY) {
        throw new Error('LIFTSYNC_LICENSE_PRIVATE_KEY is not configured');
    }
    const privateKey = crypto_1.default.createPrivateKey(config_1.LIFTSYNC_LICENSE_PRIVATE_KEY);
    const message = Buffer.from(canonicalize(payload), 'utf-8');
    const signature = crypto_1.default.sign(null, message, privateKey);
    return { payload, signature: signature.toString('base64') };
}
// Cryptographically-random activation code, e.g. LIFT-4F2K-9XQ2. Avoids
// visually-ambiguous characters (0/O, 1/I/L) since these are read aloud /
// typed by hand.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function generateActivationCode() {
    function group(len) {
        const bytes = crypto_1.default.randomBytes(len);
        let out = '';
        for (let i = 0; i < len; i++)
            out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
        return out;
    }
    return `LIFT-${group(4)}-${group(4)}`;
}
