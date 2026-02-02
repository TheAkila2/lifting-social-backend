import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { JWT_SECRET } from '../config'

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
