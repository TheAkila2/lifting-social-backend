import { Request, Response } from 'express'
import { getSupabaseClient } from '../utils/db'

export async function listAthletes(req: Request, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const { data: athletes, error } = await supabase
      .from('athletes')
      .select('*')
      .order('featured', { ascending: false })
      .limit(100)
    
    if (error) throw error
    return res.json(athletes || [])
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function getAthlete(req: Request, res: Response) {
  try {
    const { slug } = req.params
    const supabase = getSupabaseClient()
    const { data: athlete, error } = await supabase
      .from('athletes')
      .select('*')
      .eq('slug', slug)
      .single()
    
    if (error || !athlete) return res.status(404).json({ message: 'Not found' })
    return res.json(athlete)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function createAthlete(req: Request, res: Response) {
  try {
    const { name, slug, bio, image, category, gender, snatch, cleanAndJerk, total, achievements, medals, featured, socialMedia } = req.body

    if (!name || !slug || !category) {
      return res.status(400).json({ message: 'Name, slug, and category are required' })
    }

    const supabase = getSupabaseClient()
    
    // Check if slug already exists
    const { data: existing } = await supabase
      .from('athletes')
      .select('id')
      .eq('slug', slug)
      .single()
    
    if (existing) {
      return res.status(400).json({ message: 'Athlete with this slug already exists' })
    }

    const { data: athlete, error } = await supabase
      .from('athletes')
      .insert([{
        name,
        slug,
        bio,
        image,
        category,
        gender,
        snatch,
        clean_and_jerk: cleanAndJerk,
        total,
        achievements,
        gold_medals: medals?.gold || 0,
        silver_medals: medals?.silver || 0,
        bronze_medals: medals?.bronze || 0,
        featured: featured || false,
        instagram: socialMedia?.instagram,
        facebook: socialMedia?.facebook,
      }])
      .select()
      .single()

    if (error) {
      console.error('Create athlete error:', error)
      return res.status(500).json({ message: 'Failed to create athlete' })
    }

    return res.status(201).json(athlete)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function updateAthlete(req: Request, res: Response) {
  try {
    const { id } = req.params
    const updates = req.body
    
    // Convert camelCase to snake_case for database columns
    const dbUpdates: any = {}
    if (updates.cleanAndJerk) dbUpdates.clean_and_jerk = updates.cleanAndJerk
    if (updates.goldMedals) dbUpdates.gold_medals = updates.goldMedals
    if (updates.silverMedals) dbUpdates.silver_medals = updates.silverMedals
    if (updates.bronzeMedals) dbUpdates.bronze_medals = updates.bronzeMedals
    
    // Copy over other fields
    Object.keys(updates).forEach(key => {
      if (!['cleanAndJerk', 'goldMedals', 'silverMedals', 'bronzeMedals'].includes(key)) {
        dbUpdates[key] = updates[key]
      }
    })

    const supabase = getSupabaseClient()
    const { data: athlete, error } = await supabase
      .from('athletes')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single()

    if (error || !athlete) {
      return res.status(404).json({ message: 'Athlete not found' })
    }

    return res.json(athlete)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function deleteAthlete(req: Request, res: Response) {
  try {
    const { id } = req.params
    const supabase = getSupabaseClient()
    
    const { data: athlete, error } = await supabase
      .from('athletes')
      .delete()
      .eq('id', id)
      .select()
      .single()

    if (error || !athlete) {
      return res.status(404).json({ message: 'Athlete not found' })
    }

    return res.json({ message: 'Athlete deleted successfully' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
