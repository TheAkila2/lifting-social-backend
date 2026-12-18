"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyWebhook = verifyWebhook;
exports.handleWebhook = handleWebhook;
exports.getStatus = getStatus;
exports.triggerSync = triggerSync;
exports.listAdminArticles = listAdminArticles;
exports.updateAdminArticle = updateAdminArticle;
exports.deleteAdminArticle = deleteAdminArticle;
exports.listPublicArticles = listPublicArticles;
exports.getPublicArticleBySlug = getPublicArticleBySlug;
exports.getRelatedArticles = getRelatedArticles;
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("../utils/db");
const facebookSync_1 = require("../services/facebookSync");
const config_1 = require("../config");
// In-memory de-dupe for webhook notification ids. Single-process only, same
// stated tradeoff as middleware/rateLimit.ts - fine for this deployment shape.
const processedNotifications = new Map();
const NOTIFICATION_TTL_MS = 5 * 60 * 1000;
function seenRecently(id) {
    const now = Date.now();
    for (const [key, expiresAt] of processedNotifications) {
        if (now > expiresAt)
            processedNotifications.delete(key);
    }
    if (processedNotifications.has(id))
        return true;
    processedNotifications.set(id, now + NOTIFICATION_TTL_MS);
    return false;
}
// --- Webhook ---------------------------------------------------------------
function verifyWebhook(req, res) {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (!config_1.FACEBOOK_WEBHOOK_VERIFY_TOKEN) {
        console.error('Facebook webhook verification requested but FACEBOOK_WEBHOOK_VERIFY_TOKEN is not configured');
        return res.sendStatus(503);
    }
    if (mode === 'subscribe' && token === config_1.FACEBOOK_WEBHOOK_VERIFY_TOKEN) {
        return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
}
// Mounted with express.raw() in index.ts so req.body is the exact Buffer Meta
// signed - verifying against anything else (e.g. a re-serialized JSON object)
// would fail even for legitimate requests.
async function handleWebhook(req, res) {
    if (!config_1.META_APP_SECRET) {
        console.error('Facebook webhook received but META_APP_SECRET is not configured');
        return res.sendStatus(503);
    }
    const signatureHeader = req.headers['x-hub-signature-256'];
    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
        return res.sendStatus(401);
    }
    const expectedSignature = crypto_1.default
        .createHmac('sha256', config_1.META_APP_SECRET)
        .update(req.body)
        .digest('hex');
    const providedSignature = signatureHeader.slice('sha256='.length);
    const expected = Buffer.from(expectedSignature);
    const provided = Buffer.from(providedSignature);
    if (expected.length !== provided.length || !crypto_1.default.timingSafeEqual(expected, provided)) {
        console.error('Facebook webhook signature verification failed');
        return res.sendStatus(401);
    }
    let payload;
    try {
        payload = JSON.parse(req.body.toString('utf8'));
    }
    catch {
        return res.sendStatus(400);
    }
    // Acknowledge immediately; Meta retries on non-2xx. Actual sync work happens
    // after responding since we always re-fetch from Graph API, not from the
    // (possibly incomplete) webhook payload itself.
    res.sendStatus(200);
    const notificationId = `${payload.object}:${JSON.stringify(payload.entry?.map((e) => e.id) || [])}:${payload.entry?.[0]?.time || ''}`;
    if (seenRecently(notificationId)) {
        return;
    }
    const hasFeedChange = payload.entry?.some((entry) => entry.changes?.some((change) => change.field === 'feed'));
    if (payload.object !== 'page' || !hasFeedChange) {
        return;
    }
    try {
        const result = await (0, facebookSync_1.syncFacebookPosts)('manual');
        console.log('Facebook webhook-triggered sync complete:', result);
    }
    catch (error) {
        console.error('Facebook webhook-triggered sync failed:', error);
    }
}
// --- Admin -------------------------------------------------------------
async function getStatus(_req, res) {
    const status = await (0, facebookSync_1.getFacebookConnectionStatus)();
    res.json(status);
}
async function triggerSync(req, res) {
    const mode = req.body?.mode === 'automatic' ? 'automatic' : 'manual';
    try {
        const result = await (0, facebookSync_1.syncFacebookPosts)(mode);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Sync failed' });
    }
}
async function listAdminArticles(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const status = req.query.status;
        let query = supabase
            .from('stories')
            .select('*')
            .eq('source_platform', 'facebook')
            .order('facebook_published_at', { ascending: false });
        if (status) {
            query = query.eq('publication_status', status);
        }
        const { data, error } = await query;
        if (error)
            throw error;
        res.json(data || []);
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Failed to list articles' });
    }
}
async function updateAdminArticle(req, res) {
    try {
        const { id } = req.params;
        const allowedFields = ['title', 'content', 'excerpt', 'category', 'cover_image', 'image', 'publication_status', 'published', 'featured', 'seo_title', 'seo_description'];
        const updates = { updated_at: new Date().toISOString() };
        for (const field of allowedFields) {
            if (field in req.body)
                updates[field] = req.body[field];
        }
        // Keep the legacy `published` boolean (used elsewhere for manual stories)
        // in sync with the new publication_status field.
        if (updates.publication_status) {
            updates.published = updates.publication_status === 'published';
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('stories')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Failed to update article' });
    }
}
async function deleteAdminArticle(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { error } = await supabase.from('stories').delete().eq('id', id);
        if (error)
            throw error;
        res.json({ message: 'Article deleted' });
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Failed to delete article' });
    }
}
// --- Public --------------------------------------------------------------
async function listPublicArticles(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { category, search, page = '1', limit = '12' } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
        const from = (pageNum - 1) * limitNum;
        const to = from + limitNum - 1;
        let query = supabase
            .from('stories')
            .select('id, title, slug, excerpt, cover_image, image, category, published_at, featured, source_platform', { count: 'exact' })
            .eq('publication_status', 'published')
            .eq('source_platform', 'facebook')
            .order('published_at', { ascending: false })
            .range(from, to);
        if (category)
            query = query.eq('category', category);
        if (search)
            query = query.ilike('title', `%${search}%`);
        const { data, error, count } = await query;
        if (error)
            throw error;
        res.json({ data: data || [], total: count || 0, page: pageNum, limit: limitNum });
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Failed to list articles' });
    }
}
async function getPublicArticleBySlug(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { slug } = req.params;
        const { data, error } = await supabase
            .from('stories')
            .select('*')
            .eq('slug', slug)
            .eq('publication_status', 'published')
            .eq('source_platform', 'facebook')
            .single();
        if (error || !data) {
            return res.status(404).json({ message: 'Article not found' });
        }
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Failed to fetch article' });
    }
}
async function getRelatedArticles(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { slug } = req.params;
        const limit = Math.min(12, Math.max(1, parseInt(req.query.limit || '4', 10)));
        const { data: current } = await supabase
            .from('stories')
            .select('id, category')
            .eq('slug', slug)
            .single();
        let query = supabase
            .from('stories')
            .select('id, title, slug, excerpt, cover_image, image, category, published_at')
            .eq('publication_status', 'published')
            .eq('source_platform', 'facebook')
            .neq('slug', slug)
            .order('published_at', { ascending: false })
            .limit(limit);
        if (current?.category) {
            query = query.eq('category', current.category);
        }
        const { data, error } = await query;
        if (error)
            throw error;
        res.json(data || []);
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Failed to fetch related articles' });
    }
}
