import { Request, Response, NextFunction } from 'express'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import { JWT_SECRET, SYNC_API_KEY } from '../config'

export interface AuthRequest extends Request {
  user?: any
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  
  // Debug logging
  console.log('🔐 Auth middleware - checking request...')
  console.log('Authorization header present:', !!authHeader)
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('❌ No Bearer token in Authorization header')
    return res.status(401).json({ message: 'Unauthorized' })
  }
  
  const token = authHeader.split(' ')[1]
  console.log('Token length:', token.length)
  console.log('Token preview:', token.substring(0, 50) + '...')
  
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    console.log('✅ Token verified successfully. User:', (payload as any).email)
    req.user = payload
    next()
  } catch (err: any) {
    console.log('❌ Token verification failed:', err.message)
    console.log('JWT_SECRET length:', JWT_SECRET.length)
    return res.status(401).json({ message: 'Invalid token' })
  }
}

// Authenticates inbound WL-System sync webhooks via a shared secret sent as
// `Authorization: Bearer <SYNC_API_KEY>`. Without this, anyone could POST fake
// competition state / live results to the public-facing sync endpoints.
export function requireSyncKey(req: AuthRequest, res: Response, next: NextFunction) {
  if (!SYNC_API_KEY) {
    console.error('SYNC_API_KEY is not configured; rejecting WL-System sync request')
    return res.status(503).json({ message: 'Sync not configured' })
  }

  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''

  const provided = Buffer.from(token)
  const expected = Buffer.from(SYNC_API_KEY)
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  next()
}

// Admin-only middleware
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' })
  }
  const token = authHeader.split(' ')[1]
  try {
    const payload: any = jwt.verify(token, JWT_SECRET)
    req.user = payload
    
    // Check if user is admin
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: Admin access required' })
    }
    
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' })
  }
}
