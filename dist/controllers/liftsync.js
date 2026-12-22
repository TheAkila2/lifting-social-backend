"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.googleAuth = googleAuth;
exports.activate = activate;
exports.renew = renew;
exports.verifyLicense = verifyLicense;
exports.adminListCodes = adminListCodes;
exports.generateSelfServeCode = generateSelfServeCode;
exports.adminCreateCodes = adminCreateCodes;
exports.adminUpdateCode = adminUpdateCode;
exports.getLatestRelease = getLatestRelease;
exports.adminListUsers = adminListUsers;
const axios_1 = __importDefault(require("axios"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../utils/db");
const jwt_1 = require("../utils/jwt");
const license_1 = require("../utils/license");
const config_1 = require("../config");
// --- Desktop app: Google sign-in (step 1) ---------------------------------
//
// Uses PKCE (code_verifier) for the authorization request, since the
// desktop app can't keep a secret confidential. Google's token endpoint
// still requires client_secret in the exchange regardless of app type
// though (confirmed via Google's own "invalid_request: client_secret is
// missing" error) - the "public client" distinction affects the consent
// screen, not this endpoint. The secret is only ever used here, server-side.
async function googleAuth(req, res) {
    try {
        const { code, codeVerifier, redirectUri } = req.body;
        if (!code || !codeVerifier || !redirectUri) {
            return res.status(400).json({ message: 'Missing code, codeVerifier, or redirectUri' });
        }
        if (!config_1.LIFTSYNC_GOOGLE_CLIENT_ID || !config_1.LIFTSYNC_GOOGLE_CLIENT_SECRET) {
            console.error('LiftSync Google OAuth not configured (missing LIFTSYNC_GOOGLE_CLIENT_ID/SECRET)');
            return res.status(500).json({ message: 'Google login not configured' });
        }
        let payload;
        try {
            const tokenResp = await axios_1.default.post('https://oauth2.googleapis.com/token', new URLSearchParams({
                code,
                client_id: config_1.LIFTSYNC_GOOGLE_CLIENT_ID,
                client_secret: config_1.LIFTSYNC_GOOGLE_CLIENT_SECRET,
                code_verifier: codeVerifier,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
            // Trusted without re-verifying the signature: this id_token came
            // directly from Google's token endpoint over TLS in exchange for a
            // one-time code + PKCE verifier only this app instance generated -
            // same reasoning the existing web Google login already relies on.
            const idToken = tokenResp.data?.id_token;
            payload = idToken ? jsonwebtoken_1.default.decode(idToken) : null;
        }
        catch (err) {
            console.error('LiftSync Google token exchange failed:', err?.response?.data || err.message);
            return res.status(401).json({ message: 'Google authentication failed' });
        }
        if (!payload?.email || !payload?.sub) {
            return res.status(401).json({ message: 'Google authentication failed' });
        }
        const googleId = payload.sub;
        const email = payload.email;
        const name = payload.name || email.split('@')[0];
        const avatar = payload.picture || null;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: existing } = await supabase
            .from('liftsync_app_users')
            .select('*')
            .eq('google_id', googleId)
            .single();
        if (!existing) {
            const { error } = await supabase
                .from('liftsync_app_users')
                .insert([{ google_id: googleId, email, name, avatar }]);
            if (error) {
                console.error('Failed to create liftsync app user:', error);
                return res.status(500).json({ message: 'Failed to create account' });
            }
        }
        else {
            await supabase
                .from('liftsync_app_users')
                .update({ email, name, avatar })
                .eq('id', existing.id);
        }
        // Short-lived "pending" token: proves this Google account was just
        // verified, not yet a license. Exchanged for a license in /activate.
        const pendingToken = (0, jwt_1.signToken)({ type: 'liftsync_pending', googleId, email, name, avatar }, '10m');
        res.json({ pendingToken, email, name, avatar });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
// --- Desktop app: activation code (step 2) --------------------------------
// Shared by both /activate (fresh Google sign-in, pendingToken proves
// identity) and /renew (already-licensed install, googleId from the cached
// license proves identity instead) - same redemption rules either way.
async function redeemCodeForAppUser(appUserId, rawCode) {
    const supabase = (0, db_1.getSupabaseClient)();
    const normalizedCode = String(rawCode).trim().toUpperCase();
    const { data: activationCode } = await supabase
        .from('liftsync_activation_codes')
        .select('*')
        .eq('code', normalizedCode)
        .single();
    if (!activationCode)
        return { error: { status: 404, message: 'Invalid activation code' } };
    if (activationCode.status !== 'active')
        return { error: { status: 403, message: 'This code has been revoked' } };
    if (new Date(activationCode.expires_at) <= new Date()) {
        return { error: { status: 403, message: 'This code has expired' } };
    }
    if (activationCode.assigned_app_user_id && activationCode.assigned_app_user_id !== appUserId) {
        return { error: { status: 409, message: 'This code is already in use by another account' } };
    }
    if (!activationCode.assigned_app_user_id) {
        await supabase
            .from('liftsync_activation_codes')
            .update({ assigned_app_user_id: appUserId })
            .eq('id', activationCode.id);
    }
    await supabase.from('liftsync_app_users').update({ last_seen_at: new Date().toISOString() }).eq('id', appUserId);
    return { activationCode };
}
async function activate(req, res) {
    try {
        const { pendingToken, code } = req.body;
        if (!pendingToken || !code) {
            return res.status(400).json({ message: 'Missing pendingToken or code' });
        }
        const pending = (0, jwt_1.verifyToken)(pendingToken);
        if (!pending || pending.type !== 'liftsync_pending') {
            return res.status(401).json({ message: 'Your Google sign-in has expired. Please sign in again.' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: appUser } = await supabase
            .from('liftsync_app_users')
            .select('*')
            .eq('google_id', pending.googleId)
            .single();
        if (!appUser)
            return res.status(401).json({ message: 'Account not found. Please sign in again.' });
        const { activationCode, error } = await redeemCodeForAppUser(appUser.id, code);
        if (error)
            return res.status(error.status).json({ message: error.message });
        const payload = {
            email: appUser.email,
            name: appUser.name,
            googleId: appUser.google_id,
            expiresAt: activationCode.expires_at,
            status: 'active',
            issuedAt: new Date().toISOString(),
        };
        res.json((0, license_1.signLicensePayload)(payload));
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
// --- Desktop app: renew with a new code on an already-licensed install -----
// No pendingToken needed - the googleId from the install's own cached
// license is what proves identity here, same trust level as /verify.
async function renew(req, res) {
    try {
        const { googleId, code } = req.body;
        if (!googleId || !code)
            return res.status(400).json({ message: 'Missing googleId or code' });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: appUser } = await supabase
            .from('liftsync_app_users')
            .select('*')
            .eq('google_id', googleId)
            .single();
        if (!appUser)
            return res.status(401).json({ message: 'Account not found' });
        const { activationCode, error } = await redeemCodeForAppUser(appUser.id, code);
        if (error)
            return res.status(error.status).json({ message: error.message });
        const payload = {
            email: appUser.email,
            name: appUser.name,
            googleId: appUser.google_id,
            expiresAt: activationCode.expires_at,
            status: 'active',
            issuedAt: new Date().toISOString(),
        };
        res.json((0, license_1.signLicensePayload)(payload));
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
// --- Desktop app: opportunistic re-verification ---------------------------
async function verifyLicense(req, res) {
    try {
        const { email, googleId } = req.body;
        if (!email || !googleId)
            return res.status(400).json({ message: 'Missing email or googleId' });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: appUser } = await supabase
            .from('liftsync_app_users')
            .select('*')
            .eq('google_id', googleId)
            .single();
        if (!appUser)
            return res.status(404).json({ message: 'Account not found' });
        const { data: activationCode } = await supabase
            .from('liftsync_activation_codes')
            .select('*')
            .eq('assigned_app_user_id', appUser.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
        if (!activationCode)
            return res.status(404).json({ message: 'No license found for this account' });
        await supabase
            .from('liftsync_app_users')
            .update({ last_seen_at: new Date().toISOString() })
            .eq('id', appUser.id);
        const payload = {
            email: appUser.email,
            name: appUser.name,
            googleId: appUser.google_id,
            expiresAt: activationCode.expires_at,
            status: activationCode.status === 'revoked' ? 'revoked' : 'active',
            issuedAt: new Date().toISOString(),
        };
        res.json((0, license_1.signLicensePayload)(payload));
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
// --- Admin: activation codes -----------------------------------------------
async function adminListCodes(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('liftsync_activation_codes')
            .select('*, liftsync_app_users(email, name)')
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        res.json(data || []);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
// --- Self-serve: any signed-in LiftingSocial website user can generate
// their own time-boxed activation code, no admin involvement. Renewable
// with no limit - reuses their existing active self-serve code if they
// already have one that hasn't expired yet, otherwise mints a fresh one,
// so repeated calls don't pile up duplicate rows per account.
const SELF_SERVE_VALIDITY_DAYS = 10;
async function generateSelfServeCode(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: existing } = await supabase
            .from('liftsync_activation_codes')
            .select('*')
            .eq('created_by', req.user.id)
            .eq('source', 'self_serve')
            .eq('status', 'active')
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
        if (existing && new Date(existing.expires_at) > new Date()) {
            return res.json(existing);
        }
        const expiresAt = new Date(Date.now() + SELF_SERVE_VALIDITY_DAYS * 24 * 60 * 60 * 1000).toISOString();
        const { data, error } = await supabase
            .from('liftsync_activation_codes')
            .insert({
            code: (0, license_1.generateActivationCode)(),
            expires_at: expiresAt,
            note: `Self-serve trial - ${req.user.email}`,
            created_by: req.user.id,
            source: 'self_serve',
        })
            .select()
            .single();
        if (error)
            throw error;
        res.status(201).json(data);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
async function adminCreateCodes(req, res) {
    try {
        const { expiresAt, note, count } = req.body;
        if (!expiresAt)
            return res.status(400).json({ message: 'Missing expiresAt' });
        const quantity = Math.min(Math.max(Number(count) || 1, 1), 100);
        const rows = Array.from({ length: quantity }, () => ({
            code: (0, license_1.generateActivationCode)(),
            expires_at: expiresAt,
            note: note || null,
            created_by: req.user.id,
        }));
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase.from('liftsync_activation_codes').insert(rows).select();
        if (error)
            throw error;
        res.status(201).json(data);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
async function adminUpdateCode(req, res) {
    try {
        const { id } = req.params;
        const { expiresAt, status, note } = req.body;
        const update = {};
        if (expiresAt)
            update.expires_at = expiresAt;
        if (status && ['active', 'revoked'].includes(status))
            update.status = status;
        if (note !== undefined)
            update.note = note;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('liftsync_activation_codes')
            .update(update)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
// --- Public: latest desktop app build ---------------------------------------
//
// Reads directly from the public TheAkila2/WL-System GitHub Releases API -
// publishing a new version is just `gh release create vX.Y.Z dist/*.dmg
// dist/*.exe`, no upload path through this backend (which is Vercel-hosted
// and has a ~4.5MB request body limit, far too small for an installer).
// Cached briefly in-memory since GitHub's unauthenticated API is rate
// limited per-IP and this backend's IP is shared across all visitors.
const GITHUB_REPO = 'TheAkila2/WL-System';
let releaseCache = null;
const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000;
async function getLatestRelease(req, res) {
    try {
        if (releaseCache && Date.now() - releaseCache.fetchedAt < RELEASE_CACHE_TTL_MS) {
            return res.json(releaseCache.data);
        }
        const { data } = await axios_1.default.get(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
            headers: { Accept: 'application/vnd.github+json' },
        });
        const findAsset = (ext) => (data.assets || []).find((a) => a.name?.toLowerCase().endsWith(ext));
        const dmg = findAsset('.dmg');
        const exe = findAsset('.exe');
        const result = {
            version: data.tag_name,
            publishedAt: data.published_at,
            notes: data.body || '',
            mac: dmg ? { url: dmg.browser_download_url, size: dmg.size, name: dmg.name } : null,
            windows: exe ? { url: exe.browser_download_url, size: exe.size, name: exe.name } : null,
        };
        releaseCache = { data: result, fetchedAt: Date.now() };
        res.json(result);
    }
    catch (err) {
        // No releases published yet (GitHub 404s "latest" when a repo has none)
        // isn't a server error - treat it as "nothing to download yet".
        if (err?.response?.status === 404) {
            return res.json({ version: null, notes: '', mac: null, windows: null });
        }
        console.error('Failed to fetch latest LiftSync release:', err.message);
        res.status(502).json({ message: 'Could not reach GitHub releases' });
    }
}
// --- Admin: app users -------------------------------------------------------
async function adminListUsers(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('liftsync_app_users')
            .select('*, liftsync_activation_codes(code, status, expires_at)')
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        res.json(data || []);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
