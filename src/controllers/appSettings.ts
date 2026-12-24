import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { getSupabaseClient } from '../utils/db'

// Public - checkout needs to know which gateway to show before the
// customer is necessarily signed in to anything admin-gated.
export async function getPaymentGateway(req: Request, res: Response) {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('app_settings')
      .select('active_payment_gateway')
      .eq('id', 1)
      .single()
    if (error) throw error
    res.json({ activeGateway: data?.active_payment_gateway || 'stripe' })
  } catch (err) {
    console.error('Get payment gateway error:', err)
    // Fail safe to Stripe rather than breaking checkout entirely.
    res.json({ activeGateway: 'stripe' })
  }
}

export async function updatePaymentGateway(req: AuthRequest, res: Response) {
  try {
    const { activeGateway } = req.body
    if (!['stripe', 'payhere'].includes(activeGateway)) {
      return res.status(400).json({ message: "activeGateway must be 'stripe' or 'payhere'" })
    }
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('app_settings')
      .update({ active_payment_gateway: activeGateway, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('active_payment_gateway')
      .single()
    if (error) throw error
    res.json({ activeGateway: data.active_payment_gateway })
  } catch (err) {
    console.error('Update payment gateway error:', err)
    res.status(500).json({ message: 'Server error' })
  }
}
