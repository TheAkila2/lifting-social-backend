import crypto from 'crypto'
import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { getSupabaseClient } from '../utils/db'
import { syncFacebookPosts, getFacebookConnectionStatus } from '../services/facebookSync'
import { META_APP_SECRET, FACEBOOK_WEBHOOK_VERIFY_TOKEN } from '../config'

// In-memory de-dupe for webhook notification ids. Single-process only, same
// stated tradeoff as middleware/rateLimit.ts - fine for this deployment shape.
const processedNotifications = new Map<string, number>()
const NOTIFICATION_TTL_MS = 5 * 60 * 1000

function seenRecently(id: string): boolean {
  const now = Date.now()
  for (const [key, expiresAt] of processedNotifications) {
    if (now > expiresAt) processedNotifications.delete(key)
  }
  if (processedNotifications.has(id)) return true
  processedNotifications.set(id, now + NOTIFICATION_TTL_MS)
  return false
}

// --- Webhook ---------------------------------------------------------------

export function verifyWebhook(req: Request, res: Response) {
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  if (!FACEBOOK_WEBHOOK_VERIFY_TOKEN) {
    console.error('Facebook webhook verification requested but FACEBOOK_WEBHOOK_VERIFY_TOKEN is not configured')
    return res.sendStatus(503)
  }

  if (mode === 'subscribe' && token === FACEBOOK_WEBHOOK_VERIFY_TOKEN) {
    return res.status(200).send(challenge)
  }

  return res.sendStatus(403)
}

// Mounted with express.raw() in index.ts so req.body is the exact Buffer Meta
// signed - verifying against anything else (e.g. a re-serialized JSON object)
// would fail even for legitimate requests.
export async function handleWebhook(req: Request, res: Response) {
  if (!META_APP_SECRET) {
    console.error('Facebook webhook received but META_APP_SECRET is not configured')
    return res.sendStatus(503)
  }

  const signatureHeader = req.headers['x-hub-signature-256'] as string | undefined
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return res.sendStatus(401)
  }

  const expectedSignature = crypto
    .createHmac('sha256', META_APP_SECRET)
    .update(req.body)
    .digest('hex')
  const providedSignature = signatureHeader.slice('sha256='.length)

  const expected = Buffer.from(expectedSignature)
  const provided = Buffer.from(providedSignature)
  if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
    console.error('Facebook webhook signature verification failed')
    return res.sendStatus(401)
  }

  let payload: any
  try {
    payload = JSON.parse(req.body.toString('utf8'))
  } catch {
    return res.sendStatus(400)
  }

  // Acknowledge immediately; Meta retries on non-2xx. Actual sync work happens
  // after responding since we always re-fetch from Graph API, not from the
  // (possibly incomplete) webhook payload itself.
  res.sendStatus(200)

  const notificationId = `${payload.object}:${JSON.stringify(payload.entry?.map((e: any) => e.id) || [])}:${payload.entry?.[0]?.time || ''}`
  if (seenRecently(notificationId)) {
    return
  }

  const hasFeedChange = payload.entry?.some((entry: any) =>
    entry.changes?.some((change: any) => change.field === 'feed')
  )
  if (payload.object !== 'page' || !hasFeedChange) {
    return
  }

  try {
    const result = await syncFacebookPosts('manual')
    console.log('Facebook webhook-triggered sync complete:', result)
  } catch (error) {
    console.error('Facebook webhook-triggered sync failed:', error)
  }
}

// --- Admin -------------------------------------------------------------

export async function getStatus(_req: AuthRequest, res: Response) {
  const status = await getFacebookConnectionStatus()
  res.json(status)
}

export async function triggerSync(req: AuthRequest, res: Response) {
  const mode = req.body?.mode === 'automatic' ? 'automatic' : 'manual'
  try {
    const result = await syncFacebookPosts(mode)
    res.json(result)
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Sync failed' })
  }
}

export async function listAdminArticles(req: AuthRequest, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const status = req.query.status as string | undefined

    let query = supabase
      .from('stories')
      .select('*')
      .eq('source_platform', 'facebook')
      .order('facebook_published_at', { ascending: false })

    if (status) {
      query = query.eq('publication_status', status)
    }

    const { data, error } = await query
    if (error) throw error
    res.json(data || [])
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to list articles' })
  }
}

export async function updateAdminArticle(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const allowedFields = ['title', 'content', 'excerpt', 'category', 'cover_image', 'image', 'publication_status', 'published', 'featured', 'seo_title', 'seo_description']
    const updates: Record<string, any> = { updated_at: new Date().toISOString() }

    for (const field of allowedFields) {
      if (field in req.body) updates[field] = req.body[field]
    }

    // Keep the legacy `published` boolean (used elsewhere for manual stories)
    // in sync with the new publication_status field.
    if (updates.publication_status) {
      updates.published = updates.publication_status === 'published'
    }

    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('stories')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    res.json(data)
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to update article' })
  }
}

export async function deleteAdminArticle(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const supabase = getSupabaseClient()
    const { error } = await supabase.from('stories').delete().eq('id', id)
    if (error) throw error
    res.json({ message: 'Article deleted' })
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to delete article' })
  }
}

// --- Public --------------------------------------------------------------

export async function listPublicArticles(req: Request, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const { category, search, page = '1', limit = '12' } = req.query as Record<string, string>

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12))
    const from = (pageNum - 1) * limitNum
    const to = from + limitNum - 1

    let query = supabase
      .from('stories')
      .select('id, title, slug, excerpt, cover_image, image, category, published_at, featured, source_platform', { count: 'exact' })
      .eq('publication_status', 'published')
      .eq('source_platform', 'facebook')
      .order('published_at', { ascending: false })
      .range(from, to)

    if (category) query = query.eq('category', category)
    if (search) query = query.ilike('title', `%${search}%`)

    const { data, error, count } = await query
    if (error) throw error

    res.json({ data: data || [], total: count || 0, page: pageNum, limit: limitNum })
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to list articles' })
  }
}

export async function getPublicArticleBySlug(req: Request, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const { slug } = req.params

    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .eq('slug', slug)
      .eq('publication_status', 'published')
      .eq('source_platform', 'facebook')
      .single()

    if (error || !data) {
      return res.status(404).json({ message: 'Article not found' })
    }

    res.json(data)
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch article' })
  }
}

export async function getRelatedArticles(req: Request, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const { slug } = req.params
    const limit = Math.min(12, Math.max(1, parseInt((req.query.limit as string) || '4', 10)))

    const { data: current } = await supabase
      .from('stories')
      .select('id, category')
      .eq('slug', slug)
      .single()

    let query = supabase
      .from('stories')
      .select('id, title, slug, excerpt, cover_image, image, category, published_at')
      .eq('publication_status', 'published')
      .eq('source_platform', 'facebook')
      .neq('slug', slug)
      .order('published_at', { ascending: false })
      .limit(limit)

    if (current?.category) {
      query = query.eq('category', current.category)
    }

    const { data, error } = await query
    if (error) throw error
    res.json(data || [])
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch related articles' })
  }
}
