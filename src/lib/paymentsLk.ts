import { PaymentsLk } from '@payments-lk/node'
import { PAYMENTS_LK_SECRET_KEY } from '../config'

let client: PaymentsLk | null = null

export function getPaymentsLkClient(): PaymentsLk {
  if (!client) {
    if (!PAYMENTS_LK_SECRET_KEY) {
      throw new Error('PAYMENTS_LK_SECRET_KEY must be set in environment')
    }
    client = new PaymentsLk(PAYMENTS_LK_SECRET_KEY)
  }
  return client
}
