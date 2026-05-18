import { Request, Response } from 'express'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'stream'
import { CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_CLOUD_NAME } from '../config'
import { supabase } from '../lib/supabase'

if (CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET && CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  })
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true)
    else cb(new Error('Only image files are allowed'))
  },
})

export const heroUploadMiddleware = upload.single('file')

export const listHeroSlides = async (req: Request, res: Response) => {
  try {
    const { all } = req.query

    let query = supabase.from('hero_carousel_images').select('*')

    if (all !== 'true') {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) throw error
    res.json({ data: data || [] })
  } catch (error: any) {
    console.error('Error fetching hero slides:', error)
    res.status(500).json({ error: error.message })
  }
}

export const createHeroSlide = async (req: Request, res: Response) => {
  try {
    const file = (req as any).file
    if (!file) return res.status(400).json({ error: 'No file uploaded' })

    const cloudinaryConfigured = !!(CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET && CLOUDINARY_CLOUD_NAME)
    if (!cloudinaryConfigured) {
      return res.status(501).json({ error: 'Image upload service not configured' })
    }

    const userId = (req as any).user?.id
    const linkUrl = typeof req.body?.link_url === 'string' ? req.body.link_url.trim() : ''

    const uploadResult: any = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'lifting-social/hero-carousel',
          resource_type: 'image',
          transformation: [
            { width: 1600, height: 2000, crop: 'limit' },
            { quality: 'auto' },
            { fetch_format: 'auto' },
          ],
        },
        (err, result) => {
          if (err) return reject(err)
          resolve(result)
        }
      )
      const readStream = new Readable()
      readStream.push(file.buffer)
      readStream.push(null)
      readStream.pipe(stream)
    })

    const { data: lastSlide } = await supabase
      .from('hero_carousel_images')
      .select('display_order')
      .order('display_order', { ascending: false })
      .limit(1)

    const nextOrder = (lastSlide?.[0]?.display_order ?? -1) + 1

    const { data, error } = await supabase
      .from('hero_carousel_images')
      .insert({
        image_url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        link_url: linkUrl || null,
        display_order: nextOrder,
        is_active: true,
        uploaded_by: userId,
      })
      .select()
      .single()

    if (error) throw error

    res.status(201).json(data)
  } catch (error: any) {
    console.error('Error creating hero slide:', error)
    res.status(500).json({ error: error.message })
  }
}

export const deleteHeroSlide = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const { data: slide } = await supabase
      .from('hero_carousel_images')
      .select('public_id')
      .eq('id', id)
      .single()

    if (slide?.public_id) {
      try {
        await cloudinary.uploader.destroy(slide.public_id)
      } catch (cloudErr) {
        console.warn('Cloudinary destroy failed (continuing):', cloudErr)
      }
    }

    const { error } = await supabase.from('hero_carousel_images').delete().eq('id', id)
    if (error) throw error

    res.json({ message: 'Hero slide deleted' })
  } catch (error: any) {
    console.error('Error deleting hero slide:', error)
    res.status(500).json({ error: error.message })
  }
}

export const reorderHeroSlides = async (req: Request, res: Response) => {
  try {
    const { slides } = req.body
    if (!Array.isArray(slides)) {
      return res.status(400).json({ error: 'slides array is required' })
    }

    for (const s of slides) {
      await supabase
        .from('hero_carousel_images')
        .update({ display_order: s.display_order })
        .eq('id', s.id)
    }

    res.json({ message: 'Hero slides reordered' })
  } catch (error: any) {
    console.error('Error reordering hero slides:', error)
    res.status(500).json({ error: error.message })
  }
}

export const updateHeroSlide = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const updates: any = {}

    if (req.body?.link_url !== undefined) {
      const link = typeof req.body.link_url === 'string' ? req.body.link_url.trim() : ''
      updates.link_url = link || null
    }
    if (req.body?.is_active !== undefined) {
      updates.is_active = !!req.body.is_active
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No updatable fields provided' })
    }

    const { data, error } = await supabase
      .from('hero_carousel_images')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    res.json(data)
  } catch (error: any) {
    console.error('Error updating hero slide:', error)
    res.status(500).json({ error: error.message })
  }
}

export const toggleHeroSlide = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { is_active } = req.body

    const { data, error } = await supabase
      .from('hero_carousel_images')
      .update({ is_active: !!is_active })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    res.json(data)
  } catch (error: any) {
    console.error('Error toggling hero slide:', error)
    res.status(500).json({ error: error.message })
  }
}
