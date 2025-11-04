import { Request, Response } from 'express'
import { Athlete } from '../models/athlete'

export async function listAthletes(req: Request, res: Response) {
  try {
    const athletes = await Athlete.find().sort({ featured: -1 }).limit(100)
    return res.json(athletes)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function getAthlete(req: Request, res: Response) {
  try {
    const { slug } = req.params
    const athlete = await Athlete.findOne({ slug })
    if (!athlete) return res.status(404).json({ message: 'Not found' })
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

    // Check if slug already exists
    const existing = await Athlete.findOne({ slug })
    if (existing) {
      return res.status(400).json({ message: 'Athlete with this slug already exists' })
    }

    const athlete = await Athlete.create({
      name,
      slug,
      bio,
      image,
      category,
      gender,
      snatch,
      cleanAndJerk,
      total,
      achievements,
      medals,
      featured: featured || false,
      socialMedia,
    })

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

    const athlete = await Athlete.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )

    if (!athlete) {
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
    const athlete = await Athlete.findByIdAndDelete(id)

    if (!athlete) {
      return res.status(404).json({ message: 'Athlete not found' })
    }

    return res.json({ message: 'Athlete deleted successfully' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
