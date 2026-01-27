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
      .from('users')
      .select('id')
      .eq('email', email)
      .single()
    
    if (existing) return res.status(409).json({ message: 'Email already registered' })

    const hash = await bcrypt.hash(password, 10)
    
    // Create user
    const { data: user, error } = await supabase
      .from('users')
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

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' })

    const supabase = getSupabaseClient()
    
    // Find user by email
    const { data: user, error } = await supabase
      .from('users')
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
