import { v2 as cloudinary } from 'cloudinary'
import { getSupabaseClient } from '../utils/db'
import { getPagePosts, getPageInfo, MetaGraphError, FacebookPost } from '../lib/metaGraph'
import {
  FACEBOOK_PAGE_ID,
  FACEBOOK_PAGE_ACCESS_TOKEN,
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
} from '../config'

if (CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET && CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  })
}

export type PublishingMode = 'manual' | 'automatic'

interface SyncResult {
  fetched: number
  inserted: number
  skipped: number
  errors: string[]
}

let lastSyncAt: Date | null = null
let lastSyncError: string | null = null
let lastSyncResult: SyncResult | null = null

function generateSlug(title: string, facebookPostId: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
  // Facebook post ids look like "{page_id}_{post_id}" - the suffix alone is
  // enough entropy to keep slugs unique without being unreadable.
  const suffix = facebookPostId.split('_').pop()?.slice(-8) || Date.now().toString(36)
  return base ? `${base}-${suffix}` : `post-${suffix}`
}

function deriveTitle(message: string | undefined): string {
  if (!message) return 'Untitled Facebook Post'
  const firstSentence = message.split(/(?<=[.!?])\s/)[0] || message
  return firstSentence.length > 120 ? `${firstSentence.slice(0, 117)}...` : firstSentence
}

function deriveExcerpt(message: string | undefined, maxLength = 200): string {
  if (!message) return ''
  return message.length > maxLength ? `${message.slice(0, maxLength - 1)}...` : message
}

/** Re-hosts a Facebook-hosted image on Cloudinary rather than linking the
 * original CDN URL directly, since Facebook does not guarantee those URLs
 * stay valid long-term. No-ops (returns the original URL) if Cloudinary
 * isn't configured, so sync still works in a partially-configured env. */
async function rehostImage(sourceUrl: string): Promise<string> {
  if (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET || !CLOUDINARY_CLOUD_NAME) {
    return sourceUrl
  }

  try {
    const result = await cloudinary.uploader.upload(sourceUrl, {
      folder: 'lifting-social/facebook-articles',
      resource_type: 'image',
      transformation: [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto' }, { fetch_format: 'auto' }],
    })
    return result.secure_url
  } catch (error) {
    console.error('Failed to re-host Facebook image on Cloudinary, keeping original URL:', error)
    return sourceUrl
  }
}

async function mapPostToStoryRow(post: FacebookPost, mode: PublishingMode) {
  const title = deriveTitle(post.message)
  const images = post.media.filter((m) => m.imageUrl).map((m) => m.imageUrl as string)
  const [coverSource, ...rest] = images

  const coverImage = coverSource ? await rehostImage(coverSource) : null
  const mediaGallery = await Promise.all(rest.map((url) => rehostImage(url)))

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
  }
}

/**
 * Fetches recent Page posts and upserts them into `stories`. Rows that have
 * already left `pending` (approved, edited, or hidden by an admin) are never
 * overwritten - only genuinely new facebook_post_ids get inserted on repeat
 * syncs, so admin edits always stick.
 */
export async function syncFacebookPosts(mode: PublishingMode = 'manual'): Promise<SyncResult> {
  const result: SyncResult = { fetched: 0, inserted: 0, skipped: 0, errors: [] }

  if (!FACEBOOK_PAGE_ID || !FACEBOOK_PAGE_ACCESS_TOKEN) {
    const message = 'Facebook sync is not configured (missing FACEBOOK_PAGE_ID or FACEBOOK_PAGE_ACCESS_TOKEN)'
    lastSyncError = message
    result.errors.push(message)
    return result
  }

  const supabase = getSupabaseClient()

  try {
    const posts = await getPagePosts(FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN)
    result.fetched = posts.length

    const { data: existingRows } = await supabase
      .from('stories')
      .select('facebook_post_id')
      .not('facebook_post_id', 'is', null)

    const existingIds = new Set((existingRows || []).map((row: any) => row.facebook_post_id))

    for (const post of posts) {
      if (existingIds.has(post.id)) {
        result.skipped++
        continue
      }

      // Only sync image posts - skip videos and text-only posts entirely.
      const hasVideo = post.media.some((m) => m.type?.includes('video'))
      const hasImage = post.media.some((m) => m.imageUrl)
      if (hasVideo || !hasImage) {
        result.skipped++
        continue
      }

      try {
        const row = await mapPostToStoryRow(post, mode)
        const { error } = await supabase.from('stories').insert(row)
        if (error) {
          result.errors.push(`${post.id}: ${error.message}`)
        } else {
          result.inserted++
        }
      } catch (error: any) {
        result.errors.push(`${post.id}: ${error.message}`)
      }
    }

    lastSyncAt = new Date()
    lastSyncError = result.errors.length > 0 ? result.errors.join('; ') : null
    lastSyncResult = result
    return result
  } catch (error: any) {
    const message = error instanceof MetaGraphError ? error.message : error.message || 'Facebook sync failed'
    lastSyncAt = new Date()
    lastSyncError = message
    result.errors.push(message)
    return result
  }
}

export async function getFacebookConnectionStatus() {
  const configured = Boolean(FACEBOOK_PAGE_ID && FACEBOOK_PAGE_ACCESS_TOKEN)
  let pageName: string | null = null
  let tokenValid: boolean | null = null

  if (configured) {
    try {
      const info = await getPageInfo(FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN)
      pageName = info.name
      tokenValid = true
    } catch (error) {
      tokenValid = !(error instanceof MetaGraphError && error.isTokenError)
    }
  }

  return {
    configured,
    pageId: configured ? FACEBOOK_PAGE_ID : null,
    pageName,
    tokenValid,
    lastSyncAt: lastSyncAt ? lastSyncAt.toISOString() : null,
    lastSyncError,
    lastSyncResult,
  }
}
