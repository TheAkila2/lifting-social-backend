import mongoose from 'mongoose'
import { MONGODB_URI } from '../config'

type Cached = {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

declare global {
  // allow global cache across module reloads
  // eslint-disable-next-line no-var
  var _mongoCache: Cached | undefined
}

const globalRef = global as any

if (!globalRef._mongoCache) {
  globalRef._mongoCache = { conn: null, promise: null }
}

export async function connectDB() {
  if (globalRef._mongoCache.conn) {
    return globalRef._mongoCache.conn
  }

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not set in environment')
  }

  if (!globalRef._mongoCache.promise) {
    globalRef._mongoCache.promise = mongoose
      .connect(MONGODB_URI)
      .then((m) => m)
  }

  globalRef._mongoCache.conn = await globalRef._mongoCache.promise
  return globalRef._mongoCache.conn
}
