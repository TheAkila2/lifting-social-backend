import Stripe from 'stripe'
import { STRIPE_SECRET_KEY } from '../config'

let client: Stripe | null = null

export function getStripeClient(): Stripe {
  if (!client) {
    if (!STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY must be set in environment')
    }
    // Pinned explicitly so a Stripe account-level API version bump never
    // silently changes response shapes/behavior underneath this code.
    client = new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2026-12-16.endive' })
  }
  return client
}
