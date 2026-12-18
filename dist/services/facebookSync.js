"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncFacebookPosts = syncFacebookPosts;
exports.getFacebookConnectionStatus = getFacebookConnectionStatus;
const cloudinary_1 = require("cloudinary");
const db_1 = require("../utils/db");
const metaGraph_1 = require("../lib/metaGraph");
const config_1 = require("../config");
if (config_1.CLOUDINARY_API_KEY && config_1.CLOUDINARY_API_SECRET && config_1.CLOUDINARY_CLOUD_NAME) {
    cloudinary_1.v2.config({
        cloud_name: config_1.CLOUDINARY_CLOUD_NAME,
        api_key: config_1.CLOUDINARY_API_KEY,
        api_secret: config_1.CLOUDINARY_API_SECRET,
    });
}
let lastSyncAt = null;
let lastSyncError = null;
let lastSyncResult = null;
function generateSlug(title, facebookPostId) {
    const base = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
    // Facebook post ids look like "{page_id}_{post_id}" - the suffix alone is
    // enough entropy to keep slugs unique without being unreadable.
    const suffix = facebookPostId.split('_').pop()?.slice(-8) || Date.now().toString(36);
    return base ? `${base}-${suffix}` : `post-${suffix}`;
}
function deriveTitle(message) {
    if (!message)
        return 'Untitled Facebook Post';
    const firstSentence = message.split(/(?<=[.!?])\s/)[0] || message;
    return firstSentence.length > 120 ? `${firstSentence.slice(0, 117)}...` : firstSentence;
}
function deriveExcerpt(message, maxLength = 200) {
    if (!message)
        return '';
    return message.length > maxLength ? `${message.slice(0, maxLength - 1)}...` : message;
}
/** Re-hosts a Facebook-hosted image on Cloudinary rather than linking the
 * original CDN URL directly, since Facebook does not guarantee those URLs
 * stay valid long-term. No-ops (returns the original URL) if Cloudinary
 * isn't configured, so sync still works in a partially-configured env. */
async function rehostImage(sourceUrl) {
    if (!config_1.CLOUDINARY_API_KEY || !config_1.CLOUDINARY_API_SECRET || !config_1.CLOUDINARY_CLOUD_NAME) {
        return sourceUrl;
    }
    try {
        const result = await cloudinary_1.v2.uploader.upload(sourceUrl, {
            folder: 'lifting-social/facebook-articles',
            resource_type: 'image',
            transformation: [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto' }, { fetch_format: 'auto' }],
        });
        return result.secure_url;
    }
    catch (error) {
        console.error('Failed to re-host Facebook image on Cloudinary, keeping original URL:', error);
        return sourceUrl;
    }
}
async function mapPostToStoryRow(post, mode) {
    const title = deriveTitle(post.message);
    const images = post.media.filter((m) => m.imageUrl).map((m) => m.imageUrl);
    const [coverSource, ...rest] = images;
    const coverImage = coverSource ? await rehostImage(coverSource) : null;
    const mediaGallery = await Promise.all(rest.map((url) => rehostImage(url)));
    return {
        facebook_post_id: post.id,
        source_platform: 'facebook',
        title,
        slug: generateSlug(title, post.id),
        excerpt: deriveExcerpt(post.message),
        content: post.message || '',
        cover_image: coverImage,
        image: coverImage,
        media_gallery: mediaGallery,
        content_type: post.media.some((m) => m.type?.includes('video')) ? 'video' : 'post',
        original_url: post.permalinkUrl || null,
        facebook_published_at: post.createdTime,
        published_at: post.createdTime,
        publication_status: mode === 'automatic' ? 'published' : 'pending',
        published: mode === 'automatic',
        imported_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    };
}
/**
 * Fetches recent Page posts and upserts them into `stories`. Rows that have
 * already left `pending` (approved, edited, or hidden by an admin) are never
 * overwritten - only genuinely new facebook_post_ids get inserted on repeat
 * syncs, so admin edits always stick.
 */
async function syncFacebookPosts(mode = 'manual') {
    const result = { fetched: 0, inserted: 0, skipped: 0, errors: [] };
    if (!config_1.FACEBOOK_PAGE_ID || !config_1.FACEBOOK_PAGE_ACCESS_TOKEN) {
        const message = 'Facebook sync is not configured (missing FACEBOOK_PAGE_ID or FACEBOOK_PAGE_ACCESS_TOKEN)';
        lastSyncError = message;
        result.errors.push(message);
        return result;
    }
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const posts = await (0, metaGraph_1.getPagePosts)(config_1.FACEBOOK_PAGE_ID, config_1.FACEBOOK_PAGE_ACCESS_TOKEN);
        result.fetched = posts.length;
        const { data: existingRows } = await supabase
            .from('stories')
            .select('facebook_post_id')
            .not('facebook_post_id', 'is', null);
        const existingIds = new Set((existingRows || []).map((row) => row.facebook_post_id));
        for (const post of posts) {
            if (existingIds.has(post.id)) {
                result.skipped++;
                continue;
            }
            // Only sync image posts - skip videos and text-only posts entirely.
            const hasVideo = post.media.some((m) => m.type?.includes('video'));
            const hasImage = post.media.some((m) => m.imageUrl);
            if (hasVideo || !hasImage) {
                result.skipped++;
                continue;
            }
            try {
                const row = await mapPostToStoryRow(post, mode);
                const { error } = await supabase.from('stories').insert(row);
                if (error) {
                    result.errors.push(`${post.id}: ${error.message}`);
                }
                else {
                    result.inserted++;
                }
            }
            catch (error) {
                result.errors.push(`${post.id}: ${error.message}`);
            }
        }
        lastSyncAt = new Date();
        lastSyncError = result.errors.length > 0 ? result.errors.join('; ') : null;
        lastSyncResult = result;
        return result;
    }
    catch (error) {
        const message = error instanceof metaGraph_1.MetaGraphError ? error.message : error.message || 'Facebook sync failed';
        lastSyncAt = new Date();
        lastSyncError = message;
        result.errors.push(message);
        return result;
    }
}
async function getFacebookConnectionStatus() {
    const configured = Boolean(config_1.FACEBOOK_PAGE_ID && config_1.FACEBOOK_PAGE_ACCESS_TOKEN);
    let pageName = null;
    let tokenValid = null;
    if (configured) {
        try {
            const info = await (0, metaGraph_1.getPageInfo)(config_1.FACEBOOK_PAGE_ID, config_1.FACEBOOK_PAGE_ACCESS_TOKEN);
            pageName = info.name;
            tokenValid = true;
        }
        catch (error) {
            tokenValid = !(error instanceof metaGraph_1.MetaGraphError && error.isTokenError);
        }
    }
    return {
        configured,
        pageId: configured ? config_1.FACEBOOK_PAGE_ID : null,
        pageName,
        tokenValid,
        lastSyncAt: lastSyncAt ? lastSyncAt.toISOString() : null,
        lastSyncError,
        lastSyncResult,
    };
}
