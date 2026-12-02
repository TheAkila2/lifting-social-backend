import axios from 'axios'
import { META_GRAPH_API_VERSION } from '../config'

const GRAPH_BASE_URL = 'https://graph.facebook.com'

export class MetaGraphError extends Error {
  code?: number
  isTokenError: boolean

  constructor(message: string, code?: number, isTokenError = false) {
    super(message)
    this.name = 'MetaGraphError'
    this.code = code
    this.isTokenError = isTokenError
  }
}

export interface FacebookPostAttachmentMedia {
  type: string
  url?: string
  imageUrl?: string
}

export interface FacebookPost {
  id: string
  message?: string
  createdTime: string
  permalinkUrl?: string
  media: FacebookPostAttachmentMedia[]
}

interface GraphFeedResponse {
  data: Array<{
    id: string
    message?: string
    created_time: string
    permalink_url?: string
    attachments?: {
      data: Array<{
        type?: string
        url?: string
        media?: { image?: { src?: string }; source?: string }
        subattachments?: { data: Array<{ type?: string; media?: { image?: { src?: string } } }> }
      }>
    }
  }>
  paging?: { next?: string }
}

function mapPost(raw: GraphFeedResponse['data'][number]): FacebookPost {
  const media: FacebookPostAttachmentMedia[] = []

  for (const attachment of raw.attachments?.data || []) {
    const imageUrl = attachment.media?.image?.src
    const videoUrl = attachment.media?.source
    if (imageUrl || videoUrl) {
      media.push({ type: attachment.type || 'photo', url: videoUrl, imageUrl })
    }
    for (const sub of attachment.subattachments?.data || []) {
      const subImage = sub.media?.image?.src
      if (subImage) {
        media.push({ type: sub.type || 'photo', imageUrl: subImage })
      }
    }
  }

  return {
    id: raw.id,
    message: raw.message,
    createdTime: raw.created_time,
    permalinkUrl: raw.permalink_url,
    media,
  }
}

async function graphGet<T>(path: string, params: Record<string, string>, attempt = 1): Promise<T> {
  try {
    const response = await axios.get<T>(`${GRAPH_BASE_URL}/${META_GRAPH_API_VERSION}${path}`, {
      params,
      timeout: 15000,
    })
    return response.data
  } catch (error: any) {
    const graphError = error.response?.data?.error
    const status = error.response?.status

    if (graphError?.code === 190) {
      // OAuthException: token expired, revoked, or invalid.
      throw new MetaGraphError(graphError.message || 'Facebook access token is invalid or expired', 190, true)
    }

    const isRetryable = status === 429 || (status && status >= 500)
    if (isRetryable && attempt < 3) {
      const delayMs = 500 * 2 ** (attempt - 1)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
      return graphGet<T>(path, params, attempt + 1)
    }

    throw new MetaGraphError(
      graphError?.message || error.message || 'Facebook Graph API request failed',
      graphError?.code,
      false
    )
  }
}

/**
 * Fetches a Page's feed, following pagination cursors until exhausted or
 * maxPosts is reached. Never logs accessToken.
 */
export async function getPagePosts(
  pageId: string,
  accessToken: string,
  maxPosts = 50
): Promise<FacebookPost[]> {
  const posts: FacebookPost[] = []
  let after: string | undefined

  while (posts.length < maxPosts) {
    // /posts returns only the Page's own posts (not third-party posts on its
    // wall, which /feed would include) - also what Standard Access actually
    // permits without further App Review, confirmed during setup.
    const response = await graphGet<GraphFeedResponse>(`/${pageId}/posts`, {
      fields: 'id,message,created_time,permalink_url,attachments{type,url,media,subattachments}',
      limit: '25',
      access_token: accessToken,
      ...(after ? { after } : {}),
    })

    posts.push(...response.data.map(mapPost))

    const nextUrl = response.paging?.next
    if (!nextUrl) break

    const nextAfter = new URL(nextUrl).searchParams.get('after')
    if (!nextAfter) break
    after = nextAfter
  }

  return posts.slice(0, maxPosts)
}

/** Verifies the token is still valid and returns the connected Page's name. */
export async function getPageInfo(pageId: string, accessToken: string): Promise<{ id: string; name: string }> {
  return graphGet<{ id: string; name: string }>(`/${pageId}`, {
    fields: 'id,name',
    access_token: accessToken,
  })
}
