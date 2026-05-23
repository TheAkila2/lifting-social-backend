import { Request, Response, NextFunction } from 'express'

type Bucket = { count: number; resetAt: number }

interface RateLimitOptions {
  windowMs: number
  max: number
  // Derive the throttle key (defaults to client IP).
  key?: (req: Request) => string
  message?: string
}

// Lightweight in-memory rate limiter. Suitable for a single long-running
// process (e.g. Railway). Not shared across instances — fine for basic abuse
// protection on auth/payment endpoints.
export function rateLimit(opts: RateLimitOptions) {
  const hits = new Map<string, Bucket>()

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now()
    const key = opts.key ? opts.key(req) : (req.ip || 'unknown')

    // Opportunistic cleanup so the map can't grow unbounded.
    if (hits.size > 10000) {
      for (const [k, b] of hits) if (now > b.resetAt) hits.delete(k)
    }

    const bucket = hits.get(key)
    if (!bucket || now > bucket.resetAt) {
      hits.set(key, { count: 1, resetAt: now + opts.windowMs })
      return next()
    }

    bucket.count++
    if (bucket.count > opts.max) {
      return res.status(429).json({ message: opts.message || 'Too many requests, please try again later.' })
    }

    next()
  }
}
