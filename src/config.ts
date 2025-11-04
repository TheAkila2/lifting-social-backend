import dotenv from 'dotenv'
import path from 'path'

// Load .env file from the project root
dotenv.config({ path: path.resolve(__dirname, '../.env') })

export const MONGODB_URI = process.env.MONGODB_URI || ''
export const JWT_SECRET = process.env.JWT_SECRET || 'change_me'
export const PORT = process.env.PORT ? Number(process.env.PORT) : 5000
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || ''
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || ''
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || ''
