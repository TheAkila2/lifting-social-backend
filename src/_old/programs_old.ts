import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/auth'
// import CoachModel from '../models/coach'
// import { User } from '../models/user'

// Get all coaching programs
export async function getPrograms(req: Request, res: Response) {
  try {
    const programs = await CoachModel.find({ verified: true })
    res.json(programs)
  } catch (err) {
    console.error('Error fetching programs:', err)
    res.status(500).json({ message: 'Failed to fetch programs' })
  }
}

// Get single program
export async function getProgram(req: Request, res: Response) {
  try {
    const program = await CoachModel.findById(req.params.id)
    
    if (!program) {
      return res.status(404).json({ message: 'Program not found' })
    }
    
    res.json(program)
  } catch (err) {
    console.error('Error fetching program:', err)
    res.status(500).json({ message: 'Failed to fetch program' })
  }
}

// Enroll in a program
export async function enrollProgram(req: AuthRequest, res: Response) {
  try {
    const { programId } = req.body
    
    if (!programId) {
      return res.status(400).json({ message: 'Program ID is required' })
    }
    
    // Check if program exists
    const program = await CoachModel.findById(programId)
    if (!program) {
      return res.status(404).json({ message: 'Program not found' })
    }
    
    // Get user
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    // Check if already enrolled
    const alreadyEnrolled = user.enrolledPrograms?.some(
      (p: any) => p.programId.toString() === programId && p.status === 'active'
    )
    
    if (alreadyEnrolled) {
      return res.status(400).json({ message: 'Already enrolled in this program' })
    }
    
    // Add to enrolled programs
    if (!user.enrolledPrograms) {
      user.enrolledPrograms = []
    }
    
    user.enrolledPrograms.push({
      programId,
      enrolledAt: new Date(),
      status: 'active',
      progress: 0,
    })
    
    await user.save()
    
    res.json({ 
      message: 'Successfully enrolled in program', 
      program: {
        programId,
        name: program.name,
        title: program.title,
        status: 'active'
      }
    })
  } catch (err) {
    console.error('Error enrolling in program:', err)
    res.status(500).json({ message: 'Failed to enroll in program' })
  }
}

// Get user's enrolled programs
export async function getEnrolledPrograms(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user.id).populate('enrolledPrograms.programId')
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json(user.enrolledPrograms || [])
  } catch (err) {
    console.error('Error fetching enrolled programs:', err)
    res.status(500).json({ message: 'Failed to fetch enrolled programs' })
  }
}

// Update program progress
export async function updateProgress(req: AuthRequest, res: Response) {
  try {
    const { programId, progress } = req.body
    
    if (!programId || progress === undefined) {
      return res.status(400).json({ message: 'Program ID and progress are required' })
    }
    
    if (progress < 0 || progress > 100) {
      return res.status(400).json({ message: 'Progress must be between 0 and 100' })
    }
    
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    // Find enrolled program
    const enrolledProgram = user.enrolledPrograms?.find(
      (p: any) => p.programId.toString() === programId
    )
    
    if (!enrolledProgram) {
      return res.status(404).json({ message: 'Program enrollment not found' })
    }
    
    // Update progress
    enrolledProgram.progress = progress
    
    // If progress is 100, mark as completed
    if (progress >= 100) {
      enrolledProgram.status = 'completed'
    }
    
    await user.save()
    
    res.json({ message: 'Progress updated successfully', enrolledProgram })
  } catch (err) {
    console.error('Error updating progress:', err)
    res.status(500).json({ message: 'Failed to update progress' })
  }
}

// Cancel program enrollment
export async function cancelEnrollment(req: AuthRequest, res: Response) {
  try {
    const { programId } = req.body
    
    if (!programId) {
      return res.status(400).json({ message: 'Program ID is required' })
    }
    
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    // Find enrolled program
    const enrolledProgram = user.enrolledPrograms?.find(
      (p: any) => p.programId.toString() === programId
    )
    
    if (!enrolledProgram) {
      return res.status(404).json({ message: 'Program enrollment not found' })
    }
    
    // Update status to cancelled
    enrolledProgram.status = 'cancelled'
    
    await user.save()
    
    res.json({ message: 'Enrollment cancelled successfully' })
  } catch (err) {
    console.error('Error cancelling enrollment:', err)
    res.status(500).json({ message: 'Failed to cancel enrollment' })
  }
}
