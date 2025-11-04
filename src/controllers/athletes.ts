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
