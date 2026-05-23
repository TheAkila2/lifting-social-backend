import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { getSupabaseClient } from '../utils/db'
import { signToken } from '../utils/jwt'

export async function signup(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' })

    const supabase = getSupabaseClient()
    
    // Check if user exists
    const { data: existing } = await supabase
      .from('website_users')
      .select('id')
      .eq('email', email)
      .single()
    
    if (existing) return res.status(409).json({ message: 'Email already registered' })

    const hash = await bcrypt.hash(password, 10)
    
    // Create user
    const { data: user, error } = await supabase
      .from('website_users')
      .insert([{ 
        name, 
        email, 
        password: hash,
        role: 'user'
      }])
      .select()
      .single()

    if (error) {
      console.error('Signup error:', error)
      return res.status(500).json({ message: 'Failed to create user' })
    }

    const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role })
    return res.status(201).json({ 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      }, 
      token 
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function googleCallback(req: Request, res: Response) {
  try {
    const { id, email, name, avatar, googleId } = req.body
    if (!email) return res.status(400).json({ message: 'Missing email' })

    const supabase = getSupabaseClient()
    
    // Check if user exists by email
    const { data: existing } = await supabase
      .from('website_users')
      .select('*')
      .eq('email', email)
      .single()

    let user = existing

    if (!user) {
      // Create new user from Google OAuth
      console.log('Creating new Google OAuth user:', email)
      
      // Try with OAuth columns first, fallback to basic insert if columns don't exist
      let insertResult = await supabase
        .from('website_users')
        .insert([{
          ...(id ? { id } : {}),
          name: name || email.split('@')[0],
          email,
          avatar,
          google_id: googleId,
          auth_provider: 'google',
          role: 'user',
          is_active: true
        }])
        .select()
        .single()

      // If failed due to missing columns, try with minimal fields only
      if (insertResult.error && insertResult.error.code === 'PGRST204') {
        console.log('OAuth columns not found, creating user with minimal fields...')
        
        // Try with password field (some schemas require it)
        insertResult = await supabase
          .from('website_users')
          .insert([{
            ...(id ? { id } : {}),
            name: name || email.split('@')[0],
            email,
            avatar,
            password: '', // Empty password for OAuth users
            role: 'user'
          }])
          .select()
          .single()

        // If still failing, try without password field
        if (insertResult.error && insertResult.error.code === 'PGRST204') {
          console.log('Password column issue, trying without it...')
          insertResult = await supabase
            .from('website_users')
            .insert([{
              ...(id ? { id } : {}),
              name: name || email.split('@')[0],
              email,
              avatar,
              role: 'user'
            }])
            .select()
            .single()
        }
      }

      if (insertResult.error && insertResult.error.code === '23505') {
        // Race: a concurrent request already created this user (unique
        // violation on email/id) — just re-fetch the existing row.
        console.log('User already exists (concurrent create), re-fetching:', email)
        const { data: raced } = await supabase
          .from('website_users')
          .select('*')
          .eq('email', email)
          .single()
        if (!raced) {
          console.error('Google signup error:', insertResult.error)
          return res.status(500).json({ message: 'Failed to create user' })
        }
        user = raced
      } else if (insertResult.error) {
        console.error('Google signup error:', insertResult.error)
        return res.status(500).json({ message: 'Failed to create user' })
      } else {
        user = insertResult.data
      }
    } else {
      // User exists - try to update with Google ID if OAuth columns exist
      console.log('Existing user found:', email)
      try {
        const { data: updatedUser, error } = await supabase
          .from('website_users')
          .update({
            google_id: googleId,
            auth_provider: 'google',
            avatar: avatar || user.avatar
          })
          .eq('id', user.id)
          .select()
          .single()

        if (!error && updatedUser) {
          user = updatedUser
        } else if (error) {
          console.log('Could not update OAuth fields (columns may not exist):', error.message)
          // Continue with existing user data - this is fine
        }
      } catch (err) {
        console.log('OAuth column update skipped')
      }
    }

    const token = signToken({ 
      id: user.id, 
      email: user.email, 
      name: user.name, 
      role: user.role 
    })

    console.log('✅ Generated JWT token for:', email)
    console.log('Token preview:', token.substring(0, 50) + '...')

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar
        },
        token
      }
    })
  } catch (err) {
    console.error('Google callback error:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' })

    const supabase = getSupabaseClient()
    
    // Find user by email
    const { data: user, error } = await supabase
      .from('website_users')
      .select('*')
      .eq('email', email)
      .single()

    if (error || !user) return res.status(401).json({ message: 'Invalid credentials' })

    const ok = await bcrypt.compare(password, user.password)
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' })

    const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role })
    return res.json({ 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      }, 
      token 
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
