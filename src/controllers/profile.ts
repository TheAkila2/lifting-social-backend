import { Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { User } from '../models/user'
import bcrypt from 'bcryptjs'

// Get current user profile
export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('wishlist')
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json(user)
  } catch (err) {
    console.error('Error fetching profile:', err)
    res.status(500).json({ message: 'Failed to fetch profile' })
  }
}

// Update profile information
export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const { name, phone, bio, dateOfBirth, gender, avatar } = req.body
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, bio, dateOfBirth, gender, avatar },
      { new: true }
    ).select('-password')
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json({ message: 'Profile updated successfully', user })
  } catch (err) {
    console.error('Error updating profile:', err)
    res.status(500).json({ message: 'Failed to update profile' })
  }
}

// Update shipping address
export async function updateShippingAddress(req: AuthRequest, res: Response) {
  try {
    const { street, city, state, zipCode, country } = req.body
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { 
        shippingAddress: { street, city, state, zipCode, country } 
      },
      { new: true }
    ).select('-password')
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json({ message: 'Shipping address updated successfully', user })
  } catch (err) {
    console.error('Error updating shipping address:', err)
    res.status(500).json({ message: 'Failed to update shipping address' })
  }
}

// Update billing address
export async function updateBillingAddress(req: AuthRequest, res: Response) {
  try {
    const { street, city, state, zipCode, country } = req.body
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { 
        billingAddress: { street, city, state, zipCode, country } 
      },
      { new: true }
    ).select('-password')
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json({ message: 'Billing address updated successfully', user })
  } catch (err) {
    console.error('Error updating billing address:', err)
    res.status(500).json({ message: 'Failed to update billing address' })
  }
}

// Update notification preferences
export async function updateNotifications(req: AuthRequest, res: Response) {
  try {
    const { email, orderUpdates, programAlerts, announcements } = req.body
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { 
        notifications: { email, orderUpdates, programAlerts, announcements } 
      },
      { new: true }
    ).select('-password')
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json({ message: 'Notification preferences updated successfully', user })
  } catch (err) {
    console.error('Error updating notifications:', err)
    res.status(500).json({ message: 'Failed to update notifications' })
  }
}

// Change password
export async function changePassword(req: AuthRequest, res: Response) {
  try {
    const { currentPassword, newPassword } = req.body
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' })
    }
    
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password)
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' })
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    user.password = hashedPassword
    await user.save()
    
    res.json({ message: 'Password changed successfully' })
  } catch (err) {
    console.error('Error changing password:', err)
    res.status(500).json({ message: 'Failed to change password' })
  }
}

// Manage wishlist
export async function toggleWishlist(req: AuthRequest, res: Response) {
  try {
    const { productId } = req.body
    
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    const index = user.wishlist.indexOf(productId)
    if (index > -1) {
      // Remove from wishlist
      user.wishlist.splice(index, 1)
    } else {
      // Add to wishlist
      user.wishlist.push(productId)
    }
    
    await user.save()
    await user.populate('wishlist')
    
    res.json({ 
      message: index > -1 ? 'Removed from wishlist' : 'Added to wishlist',
      wishlist: user.wishlist 
    })
  } catch (err) {
    console.error('Error toggling wishlist:', err)
    res.status(500).json({ message: 'Failed to update wishlist' })
  }
}

// Get wishlist
export async function getWishlist(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user.id).populate('wishlist')
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json(user.wishlist)
  } catch (err) {
    console.error('Error fetching wishlist:', err)
    res.status(500).json({ message: 'Failed to fetch wishlist' })
  }
}
