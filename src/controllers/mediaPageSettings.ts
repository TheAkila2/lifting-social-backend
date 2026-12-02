import { Request, Response } from 'express'
import { supabase } from '../lib/supabase'

export const getMediaPageSettings = async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('media_page_settings')
      .select('photography_cover_url, events_cover_url')
      .eq('id', 1)
      .single()

    if (error) throw error
    res.json(data || { photography_cover_url: null, events_cover_url: null })
  } catch (error: any) {
    console.error('Error fetching media page settings:', error)
    res.status(500).json({ error: error.message })
  }
}

export const updateMediaPageSettings = async (req: Request, res: Response) => {
  try {
    const { photography_cover_url, events_cover_url } = req.body

    const updateData: any = { updated_at: new Date().toISOString() }
    if (photography_cover_url !== undefined) updateData.photography_cover_url = photography_cover_url
    if (events_cover_url !== undefined) updateData.events_cover_url = events_cover_url

    const { data, error } = await supabase
      .from('media_page_settings')
      .upsert({ id: 1, ...updateData })
      .select()
      .single()

    if (error) throw error
    res.json(data)
  } catch (error: any) {
    console.error('Error updating media page settings:', error)
    res.status(500).json({ error: error.message })
  }
}
