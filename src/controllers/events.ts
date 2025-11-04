import { Request, Response } from 'express'
import { Event } from '../models/event'

// List all events (with filters)
export async function listEvents(req: Request, res: Response) {
  try {
    const { type, featured, upcoming } = req.query
    
    let filter: any = { isPublished: true }
    
    if (type) {
      filter.eventType = type
    }
    
    if (featured === 'true') {
      filter.isFeatured = true
    }
    
    if (upcoming === 'true') {
      filter.startDate = { $gte: new Date() }
    }
    
    const events = await Event.find(filter).sort({ startDate: 1 })
    return res.json(events)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Get single event by slug
export async function getEvent(req: Request, res: Response) {
  try {
    const event = await Event.findOne({ slug: req.params.slug })
    if (!event) return res.status(404).json({ message: 'Event not found' })
    return res.json(event)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Create event (admin only)
export async function createEvent(req: Request, res: Response) {
  try {
    const eventData = req.body
    
    // Auto-generate slug if not provided
    if (!eventData.slug && eventData.title) {
      eventData.slug = eventData.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
    }
    
    const event = await Event.create(eventData)
    return res.status(201).json(event)
  } catch (err: any) {
    console.error(err)
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Event with this slug already exists' })
    }
    return res.status(500).json({ message: 'Server error' })
  }
}

// Update event (admin only)
export async function updateEvent(req: Request, res: Response) {
  try {
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
    if (!event) return res.status(404).json({ message: 'Event not found' })
    return res.json(event)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Delete event (admin only)
export async function deleteEvent(req: Request, res: Response) {
  try {
    const event = await Event.findByIdAndDelete(req.params.id)
    if (!event) return res.status(404).json({ message: 'Event not found' })
    return res.json({ message: 'Event deleted successfully' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Register for event (authenticated users)
export async function registerForEvent(req: Request, res: Response) {
  try {
    const event = await Event.findById(req.params.id)
    if (!event) return res.status(404).json({ message: 'Event not found' })
    
    // Check if registration is still open
    if (event.registrationDeadline && new Date() > event.registrationDeadline) {
      return res.status(400).json({ message: 'Registration deadline has passed' })
    }
    
    // Check if event is full
    if (event.maxParticipants && event.currentParticipants >= event.maxParticipants) {
      return res.status(400).json({ message: 'Event is full' })
    }
    
    // Increment participant count
    event.currentParticipants = (event.currentParticipants || 0) + 1
    await event.save()
    
    return res.json({ message: 'Successfully registered for event', event })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
