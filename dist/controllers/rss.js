"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listRSSFeeds = listRSSFeeds;
exports.getRSSFeed = getRSSFeed;
exports.createRSSFeed = createRSSFeed;
exports.updateRSSFeed = updateRSSFeed;
exports.deleteRSSFeed = deleteRSSFeed;
exports.refreshAllFeeds = refreshAllFeeds;
exports.refreshSingleFeed = refreshSingleFeed;
exports.getCronStatus = getCronStatus;
const db_1 = require("../utils/db");
const rss_1 = require("../services/rss");
// import { triggerRSSUpdate, getRSSCronStatus } from '../services/cron'
/**
 * Get all RSS feeds
 */
async function listRSSFeeds(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('rss_feeds')
            .select('*')
            .order('name');
        if (error)
            throw error;
        return res.json(data || []);
    }
    catch (error) {
        return res.status(500).json({ message: 'Failed to fetch RSS feeds', error: error.message });
    }
}
/**
 * Get a single RSS feed
 */
async function getRSSFeed(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('rss_feeds')
            .select('*')
            .eq('id', id)
            .single();
        if (error)
            throw error;
        if (!data)
            return res.status(404).json({ message: 'RSS feed not found' });
        return res.json(data);
    }
    catch (error) {
        return res.status(500).json({ message: 'Failed to fetch RSS feed', error: error.message });
    }
}
/**
 * Create a new RSS feed
 */
async function createRSSFeed(req, res) {
    try {
        const { name, url, description, category, active, fetch_interval_hours } = req.body;
        if (!name || !url) {
            return res.status(400).json({ message: 'Name and URL are required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('rss_feeds')
            .insert({
            name,
            url,
            description,
            category: category || 'Weightlifting',
            active: active !== false,
            fetch_interval_hours: fetch_interval_hours || 6,
        })
            .select()
            .single();
        if (error)
            throw error;
        return res.status(201).json(data);
    }
    catch (error) {
        return res.status(500).json({ message: 'Failed to create RSS feed', error: error.message });
    }
}
/**
 * Update an RSS feed
 */
async function updateRSSFeed(req, res) {
    try {
        const { id } = req.params;
        const { name, url, description, category, active, fetch_interval_hours } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('rss_feeds')
            .update({
            name,
            url,
            description,
            category,
            active,
            fetch_interval_hours,
            updated_at: new Date(),
        })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        if (!data)
            return res.status(404).json({ message: 'RSS feed not found' });
        return res.json(data);
    }
    catch (error) {
        return res.status(500).json({ message: 'Failed to update RSS feed', error: error.message });
    }
}
/**
 * Delete an RSS feed
 */
async function deleteRSSFeed(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { error } = await supabase
            .from('rss_feeds')
            .delete()
            .eq('id', id);
        if (error)
            throw error;
        return res.json({ message: 'RSS feed deleted successfully' });
    }
    catch (error) {
        return res.status(500).json({ message: 'Failed to delete RSS feed', error: error.message });
    }
}
/**
 * Manually trigger RSS feed update for all feeds
 */
async function refreshAllFeeds(req, res) {
    // Temporarily disabled - cron service moved
    return res.status(503).json({ message: 'RSS refresh temporarily unavailable' });
    /*
    try {
      const result = await triggerRSSUpdate()
  
      return res.json({
        message: 'RSS feeds updated successfully',
        feedsProcessed: result.totalFeeds,
        newPosts: result.totalPosts,
        errors: result.errors
      })
    } catch (error: any) {
      return res.status(500).json({ message: 'Failed to refresh RSS feeds', error: error.message })
    }
    */
}
/**
 * Manually trigger RSS feed update for a single feed
 */
async function refreshSingleFeed(req, res) {
    try {
        const { id } = req.params;
        const savedCount = await (0, rss_1.updateSingleRSSFeed)(id);
        return res.json({
            message: 'RSS feed updated successfully',
            newPosts: savedCount
        });
    }
    catch (error) {
        return res.status(500).json({ message: 'Failed to refresh RSS feed', error: error.message });
    }
}
/**
 * Get cron job status
 */
async function getCronStatus(req, res) {
    // Temporarily disabled - cron service moved
    return res.status(503).json({ message: 'Cron status temporarily unavailable' });
    /*
    try {
      const status = getRSSCronStatus()
      return res.json(status)
    } catch (error: any) {
      return res.status(500).json({ message: 'Failed to get cron status', error: error.message })
    }
    */
}
