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

export async function createStory(req: Request, res: Response) {
  try {
    const { 
      title, slug, excerpt, content, author, coverImage, image, 
      category, categoryColor, tags, readTime, videoId, featured 
    } = req.body

    if (!title || !slug || !excerpt) {
      return res.status(400).json({ message: 'Title, slug, and excerpt are required' })
    }

    // Check if slug already exists
    const existing = await Story.findOne({ slug })
    if (existing) {
      return res.status(400).json({ message: 'Story with this slug already exists' })
    }

    const story = await Story.create({
      title,
      slug,
      excerpt,
      content,
      author,
      coverImage,
      image,
      category,
      categoryColor,
      tags,
      readTime,
      videoId,
      featured: featured || false,
      views: 0,
    })

    return res.status(201).json(story)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function updateStory(req: Request, res: Response) {
  try {
    const { id } = req.params
    const updates = req.body

    const story = await Story.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )

    if (!story) {
      return res.status(404).json({ message: 'Story not found' })
    }

    return res.json(story)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function deleteStory(req: Request, res: Response) {
  try {
    const { id } = req.params
    const story = await Story.findByIdAndDelete(id)

    if (!story) {
      return res.status(404).json({ message: 'Story not found' })
    }

    return res.json({ message: 'Story deleted successfully' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
