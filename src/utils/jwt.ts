import * as jwt from 'jsonwebtoken'
import { JWT_SECRET } from '../config'

export function signToken(payload: object, expiresIn = '7d'): string {
  // Use any to work around type mismatches across jsonwebtoken versions
  return (jwt as any).sign(payload, JWT_SECRET as any, { expiresIn })
}

export function verifyToken(token: string): any | null {
  try {
    return (jwt as any).verify(token, JWT_SECRET as any)
  } catch (err) {
    // invalid or expired token
    return null
  }
}
