import { Request, Response } from 'express'
import { Story } from '../models/story'

export async function listStories(req: Request, res: Response) {
  try {
    const stories = await Story.find().sort({ featured: -1, publishedAt: -1 }).limit(50)
    return res.json(stories)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function getStory(req: Request, res: Response) {
  try {
    const { slug } = req.params
    const story = await Story.findOne({ slug })
    if (!story) return res.status(404).json({ message: 'Not found' })
    return res.json(story)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
