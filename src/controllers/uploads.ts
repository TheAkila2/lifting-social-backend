import { Request, Response } from 'express'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'stream'
import { CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_CLOUD_NAME } from '../config'

// Configure cloudinary if keys present
if (CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET && CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  })
}

// Configure multer for file upload (max 10MB)
const upload = multer({
  storage: multer.memoryStorage(), // Store files in memory as buffer
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'))
    }
  }
})

export const uploadMiddleware = upload.single('file')

export async function uploadHandler(req: Request, res: Response) {
  try {
    const file = (req as any).file
    
    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' })
    }

    // Check if Cloudinary is configured
    if (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET || !CLOUDINARY_CLOUD_NAME) {
      // Fallback: return a placeholder or save locally
      return res.status(501).json({ 
        message: 'Image upload service not configured. Please configure Cloudinary credentials.',
        url: '/placeholder-image.jpg'
      })
    }

    // Upload to Cloudinary
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { 
          folder: 'lifting-social',
          resource_type: 'image',
          transformation: [
            { width: 1920, height: 1080, crop: 'limit' }, // Max dimensions
            { quality: 'auto' }, // Automatic quality optimization
            { fetch_format: 'auto' } // Automatic format optimization
          ]
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error)
            return res.status(500).json({ 
              message: 'Failed to upload image', 
              error: error.message 
            })
          }
          
          return res.json({ 
            url: result?.secure_url, 
            public_id: result?.public_id,
            width: result?.width,
            height: result?.height,
            format: result?.format
          })
        }
      )

      const readStream = new Readable()
      readStream.push(file.buffer)
      readStream.push(null)
      readStream.pipe(uploadStream)
    })
  } catch (error: any) {
    console.error('Upload exception:', error)
    return res.status(500).json({ 
      message: 'Upload failed', 
      error: error.message 
    })
  }
}
