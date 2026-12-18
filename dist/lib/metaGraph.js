"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetaGraphError = void 0;
exports.getPagePosts = getPagePosts;
exports.getPageInfo = getPageInfo;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config");
const GRAPH_BASE_URL = 'https://graph.facebook.com';
class MetaGraphError extends Error {
    constructor(message, code, isTokenError = false) {
        super(message);
        this.name = 'MetaGraphError';
        this.code = code;
        this.isTokenError = isTokenError;
    }
}
exports.MetaGraphError = MetaGraphError;
function mapPost(raw) {
    const media = [];
    for (const attachment of raw.attachments?.data || []) {
        const imageUrl = attachment.media?.image?.src;
        const videoUrl = attachment.media?.source;
        if (imageUrl || videoUrl) {
            media.push({ type: attachment.type || 'photo', url: videoUrl, imageUrl });
        }
        for (const sub of attachment.subattachments?.data || []) {
            const subImage = sub.media?.image?.src;
            if (subImage) {
                media.push({ type: sub.type || 'photo', imageUrl: subImage });
            }
        }
    }
    return {
        id: raw.id,
        message: raw.message,
        createdTime: raw.created_time,
        permalinkUrl: raw.permalink_url,
        media,
    };
}
async function graphGet(path, params, attempt = 1) {
    try {
        const response = await axios_1.default.get(`${GRAPH_BASE_URL}/${config_1.META_GRAPH_API_VERSION}${path}`, {
            params,
            timeout: 15000,
        });
        return response.data;
    }
    catch (error) {
        const graphError = error.response?.data?.error;
        const status = error.response?.status;
        if (graphError?.code === 190) {
            // OAuthException: token expired, revoked, or invalid.
            throw new MetaGraphError(graphError.message || 'Facebook access token is invalid or expired', 190, true);
        }
        const isRetryable = status === 429 || (status && status >= 500);
        if (isRetryable && attempt < 3) {
            const delayMs = 500 * 2 ** (attempt - 1);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            return graphGet(path, params, attempt + 1);
        }
        throw new MetaGraphError(graphError?.message || error.message || 'Facebook Graph API request failed', graphError?.code, false);
    }
}
/**
 * Fetches a Page's feed, following pagination cursors until exhausted or
 * maxPosts is reached. Never logs accessToken.
 */
async function getPagePosts(pageId, accessToken, maxPosts = 50) {
    const posts = [];
    let after;
    while (posts.length < maxPosts) {
        // /posts returns only the Page's own posts (not third-party posts on its
        // wall, which /feed would include) - also what Standard Access actually
        // permits without further App Review, confirmed during setup.
        const response = await graphGet(`/${pageId}/posts`, {
            fields: 'id,message,created_time,permalink_url,attachments{type,url,media,subattachments}',
            limit: '25',
            access_token: accessToken,
            ...(after ? { after } : {}),
        });
        posts.push(...response.data.map(mapPost));
        const nextUrl = response.paging?.next;
        if (!nextUrl)
            break;
        const nextAfter = new URL(nextUrl).searchParams.get('after');
        if (!nextAfter)
            break;
        after = nextAfter;
    }
    return posts.slice(0, maxPosts);
}
/** Verifies the token is still valid and returns the connected Page's name. */
async function getPageInfo(pageId, accessToken) {
    return graphGet(`/${pageId}`, {
        fields: 'id,name',
        access_token: accessToken,
    });
}
