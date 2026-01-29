"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchRSSFeed = fetchRSSFeed;
exports.parseRSSItems = parseRSSItems;
exports.saveParsedPosts = saveParsedPosts;
exports.updateAllRSSFeeds = updateAllRSSFeeds;
exports.updateSingleRSSFeed = updateSingleRSSFeed;
const rss_parser_1 = __importDefault(require("rss-parser"));
const db_1 = require("../utils/db");
const parser = new rss_parser_1.default({
    customFields: {
        item: [
            ['media:content', 'mediaContent'],
            ['content:encoded', 'contentEncoded'],
            ['description', 'description'],
        ]
    }
});
/**
 * Fetch and parse a single RSS feed
 */
async function fetchRSSFeed(feedUrl) {
    try {
        const feed = await parser.parseURL(feedUrl);
        return feed;
    }
    catch (error) {
        console.error(`Error fetching RSS feed ${feedUrl}:`, error);
        throw error;
    }
}
/**
 * Extract image from RSS item
 */
function extractImage(item) {
    // Try media:content
    if (item.mediaContent && item.mediaContent.$ && item.mediaContent.$.url) {
        return item.mediaContent.$.url;
    }
    // Try enclosure
    if (item.enclosure && item.enclosure.url) {
        return item.enclosure.url;
    }
    // Try to find image in content
    const content = item.contentEncoded || item.content || item.description || '';
    const imgMatch = content.match(/<img[^>]+src="([^">]+)"/);
    if (imgMatch && imgMatch[1]) {
        return imgMatch[1];
    }
    // Default placeholder
    return '/images/placeholder-story.jpg';
}
/**
 * Extract clean text excerpt from HTML content
 */
function extractExcerpt(content, maxLength = 200) {
    // Remove HTML tags
    const text = content.replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (text.length <= maxLength)
        return text;
    return text.substring(0, maxLength) + '...';
}
/**
 * Generate slug from title
 */
function generateSlug(title) {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}
/**
 * Parse RSS feed items into story format
 */
function parseRSSItems(feed, sourceName, sourceUrl, category) {
    if (!feed.items || feed.items.length === 0) {
        return [];
    }
    return feed.items.map((item) => {
        const content = item.contentEncoded || item.content || item.description || '';
        const title = item.title || 'Untitled';
        const slug = generateSlug(title);
        return {
            title,
            slug,
            excerpt: extractExcerpt(content, 200),
            content,
            image: extractImage(item),
            author: item.creator || item.author || sourceName,
            publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
            originalUrl: item.link || '',
            sourceName,
            sourceUrl,
            category
        };
    });
}
/**
 * Save parsed posts to database
 */
async function saveParsedPosts(posts) {
    const supabase = (0, db_1.getSupabaseClient)();
    let savedCount = 0;
    for (const post of posts) {
        try {
            // Check if post already exists by original URL
            const { data: existing } = await supabase
                .from('stories')
                .select('id')
                .eq('original_url', post.originalUrl)
                .single();
            if (existing) {
                console.log(`Skipping duplicate: ${post.title}`);
                continue;
            }
            // Insert new post
            const { error } = await supabase
                .from('stories')
                .insert({
                title: post.title,
                slug: post.slug,
                excerpt: post.excerpt,
                content: post.content,
                image: post.image,
                author: post.author,
                category: post.category,
                published: true,
                is_external: true,
                original_url: post.originalUrl,
                source_name: post.sourceName,
                source_url: post.sourceUrl,
                external_author: post.author,
                published_at: post.publishedAt,
                created_at: new Date(),
                updated_at: new Date()
            });
            if (error) {
                console.error(`Error saving post ${post.title}:`, error);
            }
            else {
                savedCount++;
                console.log(`✓ Saved: ${post.title}`);
            }
        }
        catch (error) {
            console.error(`Exception saving post ${post.title}:`, error);
        }
    }
    return savedCount;
}
/**
 * Fetch all RSS feeds and update stories
 */
async function updateAllRSSFeeds() {
    const supabase = (0, db_1.getSupabaseClient)();
    const errors = [];
    let totalPosts = 0;
    try {
        // Get all active RSS feeds
        const { data: feeds, error } = await supabase
            .from('rss_feeds')
            .select('*')
            .eq('active', true);
        if (error) {
            throw new Error(`Failed to fetch RSS feeds: ${error.message}`);
        }
        if (!feeds || feeds.length === 0) {
            console.log('No active RSS feeds found');
            return { totalFeeds: 0, totalPosts: 0, errors: [] };
        }
        console.log(`\n📡 Fetching ${feeds.length} RSS feeds...\n`);
        // Process each feed
        for (const feed of feeds) {
            try {
                console.log(`Fetching: ${feed.name} (${feed.url})`);
                const rssFeed = await fetchRSSFeed(feed.url);
                const posts = parseRSSItems(rssFeed, feed.name, feed.url, feed.category);
                console.log(`Found ${posts.length} posts from ${feed.name}`);
                const savedCount = await saveParsedPosts(posts);
                totalPosts += savedCount;
                console.log(`Saved ${savedCount} new posts from ${feed.name}\n`);
                // Update last_fetched_at
                await supabase
                    .from('rss_feeds')
                    .update({ last_fetched_at: new Date() })
                    .eq('id', feed.id);
            }
            catch (error) {
                const errorMsg = `Error processing ${feed.name}: ${error.message}`;
                console.error(errorMsg);
                errors.push(errorMsg);
            }
        }
        return {
            totalFeeds: feeds.length,
            totalPosts,
            errors
        };
    }
    catch (error) {
        console.error('Error in updateAllRSSFeeds:', error);
        throw error;
    }
}
/**
 * Update a single RSS feed by ID
 */
async function updateSingleRSSFeed(feedId) {
    const supabase = (0, db_1.getSupabaseClient)();
    const { data: feed, error } = await supabase
        .from('rss_feeds')
        .select('*')
        .eq('id', feedId)
        .single();
    if (error || !feed) {
        throw new Error(`RSS feed not found: ${feedId}`);
    }
    console.log(`Fetching: ${feed.name} (${feed.url})`);
    const rssFeed = await fetchRSSFeed(feed.url);
    const posts = parseRSSItems(rssFeed, feed.name, feed.url, feed.category);
    const savedCount = await saveParsedPosts(posts);
    // Update last_fetched_at
    await supabase
        .from('rss_feeds')
        .update({ last_fetched_at: new Date() })
        .eq('id', feedId);
    return savedCount;
}
