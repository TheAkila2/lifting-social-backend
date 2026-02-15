import { Request, Response } from 'express'
import { supabase } from '../lib/supabase'

export const listGalleryImages = async (req: Request, res: Response) => {
  try {
    const { category, featured, limit = 100, offset = 0 } = req.query

    let query = supabase.from('gallery_images').select('*')

    if (category && category !== 'All') {
      query = query.eq('category', category)
    }

    if (featured === 'true') {
      query = query.eq('is_featured', true)
    }

    const { data, error, count } = await query
      .order('order_number', { ascending: true })
      .order('created_at', { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1)

    if (error) throw error

    res.json({
      data,
      total: count,
      limit: Number(limit),
      offset: Number(offset),
    })
  } catch (error: any) {
    console.error('Error fetching gallery images:', error)
    res.status(500).json({ error: error.message })
  }
}

export const getGalleryImage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const { data, error } = await supabase
      .from('gallery_images')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    if (!data) return res.status(404).json({ error: 'Gallery image not found' })

    res.json(data)
  } catch (error: any) {
    console.error('Error fetching gallery image:', error)
    res.status(500).json({ error: error.message })
  }
}

export const createGalleryImage = async (req: Request, res: Response) => {
  try {
    const { title, description, image_url, thumbnail_url, category, alt_text, is_featured } = req.body
    const userId = (req as any).user?.id

    if (!image_url) {
      return res.status(400).json({ error: 'Image URL is required' })
    }

    // Get the highest order number
    const { data: lastImage } = await supabase
      .from('gallery_images')
      .select('order_number')
      .order('order_number', { ascending: false })
      .limit(1)

    const nextOrderNumber = (lastImage?.[0]?.order_number ?? -1) + 1

    const { data, error } = await supabase
      .from('gallery_images')
      .insert({
        title: title || 'Untitled',
        description,
        image_url,
        thumbnail_url: thumbnail_url || image_url,
        category: category || 'Competition',
        alt_text: alt_text || title || 'Gallery image',
        uploaded_by: userId,
        is_featured: is_featured || false,
        order_number: nextOrderNumber,
      })
      .select()
      .single()

    if (error) throw error

    res.status(201).json(data)
  } catch (error: any) {
    console.error('Error creating gallery image:', error)
    res.status(500).json({ error: error.message })
  }
}

export const updateGalleryImage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { title, description, category, alt_text, is_featured, order_number } = req.body

    const updateData: any = {}
    if (title !== undefined) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (category !== undefined) updateData.category = category
    if (alt_text !== undefined) updateData.alt_text = alt_text
    if (is_featured !== undefined) updateData.is_featured = is_featured
    if (order_number !== undefined) updateData.order_number = order_number

    const { data, error } = await supabase
      .from('gallery_images')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    res.json(data)
  } catch (error: any) {
    console.error('Error updating gallery image:', error)
    res.status(500).json({ error: error.message })
  }
}

export const deleteGalleryImage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const { error } = await supabase.from('gallery_images').delete().eq('id', id)

    if (error) throw error

    res.json({ message: 'Gallery image deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting gallery image:', error)
    res.status(500).json({ error: error.message })
  }
}

export const reorderGalleryImages = async (req: Request, res: Response) => {
  try {
    const { images } = req.body // Array of { id, order_number }

    if (!Array.isArray(images)) {
      return res.status(400).json({ error: 'Images array is required' })
    }

    // Update each image's order number
    for (const image of images) {
      await supabase
        .from('gallery_images')
        .update({ order_number: image.order_number })
        .eq('id', image.id)
    }

    res.json({ message: 'Gallery images reordered successfully' })
  } catch (error: any) {
    console.error('Error reordering gallery images:', error)
    res.status(500).json({ error: error.message })
  }
}
