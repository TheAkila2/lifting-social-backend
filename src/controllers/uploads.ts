import { Request, Response } from 'express'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'stream'
import { CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_CLOUD_NAME } from '../config'

// configure cloudinary if keys present
if (CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET && CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  })
}

const upload = multer()

export const uploadMiddleware = upload.single('file')

export function uploadHandler(req: Request, res: Response) {
  // This handler accepts a multipart file under 'file' and uploads to Cloudinary
  uploadMiddleware(req as any, res as any, async (err: any) => {
    if (err) return res.status(400).json({ message: 'Upload error', err })
    const file = (req as any).file
    if (!file) return res.status(400).json({ message: 'No file uploaded' })

    try {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: 'lifting-social' },
        (error, result) => {
          if (error) return res.status(500).json({ message: 'Upload failed', error })
          return res.json({ url: result?.secure_url, public_id: result?.public_id })
        }
      )
      const readStream = new Readable()
      readStream.push(file.buffer)
      readStream.push(null)
      readStream.pipe(uploadStream)
    } catch (e) {
      return res.status(500).json({ message: 'Upload exception', e })
    }
  })
}
