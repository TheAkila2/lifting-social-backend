import { Request, Response } from 'express'
import { getSupabaseClient } from '../utils/db'
import { updateAllRSSFeeds, updateSingleRSSFeed } from '../services/rss'
// import { triggerRSSUpdate, getRSSCronStatus } from '../services/cron'

/**
 * Get all RSS feeds
 */
export async function listRSSFeeds(req: Request, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('rss_feeds')
      .select('*')
      .order('name')

    if (error) throw error

    return res.json(data || [])
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to fetch RSS feeds', error: error.message })
  }
}

/**
 * Get a single RSS feed
 */
export async function getRSSFeed(req: Request, res: Response) {
  try {
    const { id } = req.params
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('rss_feeds')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    if (!data) return res.status(404).json({ message: 'RSS feed not found' })

    return res.json(data)
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to fetch RSS feed', error: error.message })
  }
}

/**
 * Create a new RSS feed
 */
export async function createRSSFeed(req: Request, res: Response) {
  try {
    const { name, url, description, category, active, fetch_interval_hours } = req.body

    if (!name || !url) {
      return res.status(400).json({ message: 'Name and URL are required' })
    }

    const supabase = getSupabaseClient()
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
      .single()

    if (error) throw error

    return res.status(201).json(data)
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create RSS feed', error: error.message })
  }
}

/**
 * Update an RSS feed
 */
export async function updateRSSFeed(req: Request, res: Response) {
  try {
    const { id } = req.params
    const { name, url, description, category, active, fetch_interval_hours } = req.body

    const supabase = getSupabaseClient()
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
      .single()

    if (error) throw error
    if (!data) return res.status(404).json({ message: 'RSS feed not found' })

    return res.json(data)
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update RSS feed', error: error.message })
  }
}

/**
 * Delete an RSS feed
 */
export async function deleteRSSFeed(req: Request, res: Response) {
  try {
    const { id } = req.params
    const supabase = getSupabaseClient()
    
    const { error } = await supabase
      .from('rss_feeds')
      .delete()
      .eq('id', id)

    if (error) throw error

    return res.json({ message: 'RSS feed deleted successfully' })
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete RSS feed', error: error.message })
  }
}

/**
 * Manually trigger RSS feed update for all feeds
 */
export async function refreshAllFeeds(req: Request, res: Response) {
  // Temporarily disabled - cron service moved
  return res.status(503).json({ message: 'RSS refresh temporarily unavailable' })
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
export async function refreshSingleFeed(req: Request, res: Response) {
  try {
    const { id } = req.params
    const savedCount = await updateSingleRSSFeed(id)

    return res.json({
      message: 'RSS feed updated successfully',
      newPosts: savedCount
    })
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to refresh RSS feed', error: error.message })
  }
}

/**
 * Get cron job status
 */
export async function getCronStatus(req: Request, res: Response) {
  // Temporarily disabled - cron service moved
  return res.status(503).json({ message: 'Cron status temporarily unavailable' })
  /*
  try {
    const status = getRSSCronStatus()
    return res.json(status)
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get cron status', error: error.message })
  }
  */
}
