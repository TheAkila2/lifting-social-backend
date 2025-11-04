import { Request, Response } from 'express';
import Coach from '../models/coach';

// List all coaches
export const listCoaches = async (req: Request, res: Response) => {
  try {
    const coaches = await Coach.find().sort({ featured: -1, createdAt: -1 });
    res.json(coaches);
  } catch (error) {
    console.error('Error fetching coaches:', error);
    res.status(500).json({ message: 'Failed to fetch coaches' });
  }
};

// Get a single coach by ID
export const getCoach = async (req: Request, res: Response) => {
  try {
    const coach = await Coach.findById(req.params.id);
    
    if (!coach) {
      return res.status(404).json({ message: 'Coach not found' });
    }
    
    res.json(coach);
  } catch (error) {
    console.error('Error fetching coach:', error);
    res.status(500).json({ message: 'Failed to fetch coach' });
  }
};

// Create a new coach (admin only)
export const createCoach = async (req: Request, res: Response) => {
  try {
    const {
      name,
      title,
      bio,
      specializations,
      certifications,
      experience,
      availability,
      email,
      phone,
      image,
      featured,
      championsCount
    } = req.body;

    // Validation
    if (!name || !title || !bio || !email || !phone || !availability || experience === undefined) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const coach = new Coach({
      name,
      title,
      bio,
      specializations: specializations || [],
      certifications: certifications || [],
      experience,
      availability,
      email,
      phone,
      image: image || '',
      featured: featured || false,
      championsCount: championsCount || 0
    });

    await coach.save();
    res.status(201).json(coach);
  } catch (error) {
    console.error('Error creating coach:', error);
    res.status(500).json({ message: 'Failed to create coach' });
  }
};

// Update a coach (admin only)
export const updateCoach = async (req: Request, res: Response) => {
  try {
    const {
      name,
      title,
      bio,
      specializations,
      certifications,
      experience,
      availability,
      email,
      phone,
      image,
      featured,
      championsCount
    } = req.body;

    const coach = await Coach.findById(req.params.id);
    
    if (!coach) {
      return res.status(404).json({ message: 'Coach not found' });
    }

    // Update fields
    if (name !== undefined) coach.name = name;
    if (title !== undefined) coach.title = title;
    if (bio !== undefined) coach.bio = bio;
    if (specializations !== undefined) coach.specializations = specializations;
    if (certifications !== undefined) coach.certifications = certifications;
    if (experience !== undefined) coach.experience = experience;
    if (availability !== undefined) coach.availability = availability;
    if (email !== undefined) coach.email = email;
    if (phone !== undefined) coach.phone = phone;
    if (image !== undefined) coach.image = image;
    if (featured !== undefined) coach.featured = featured;
    if (championsCount !== undefined) coach.championsCount = championsCount;

    await coach.save();
    res.json(coach);
  } catch (error) {
    console.error('Error updating coach:', error);
    res.status(500).json({ message: 'Failed to update coach' });
  }
};

// Delete a coach (admin only)
export const deleteCoach = async (req: Request, res: Response) => {
  try {
    const coach = await Coach.findById(req.params.id);
    
    if (!coach) {
      return res.status(404).json({ message: 'Coach not found' });
    }

    await Coach.findByIdAndDelete(req.params.id);
    res.json({ message: 'Coach deleted successfully' });
  } catch (error) {
    console.error('Error deleting coach:', error);
    res.status(500).json({ message: 'Failed to delete coach' });
  }
};
