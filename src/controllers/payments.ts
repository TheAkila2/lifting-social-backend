import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { getSupabaseClient } from '../utils/db'
import { getPaymentsLkClient } from '../lib/paymentsLk'
import { PAYMENTS_LK_WEBHOOK_SECRET } from '../config'
import { sendEmail, getOrderStatusUpdateEmail } from '../services/email'
import {
  sendOrderConfirmationSMS,
  sendAdminOrderNotificationSMS,
  sendOrderCancelledSMS,
} from '../lib/sms'

// Create a Payments.lk hosted checkout for an order and return its url.
export async function createCheckout(req: AuthRequest, res: Response) {
  try {
    const { orderId } = req.body

    if (!orderId) {
      return res.status(400).json({ message: 'Order ID is required' })
    }

    const supabase = getSupabaseClient()

    const { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .eq('user_id', req.user.id)
      .single()

    if (error || !order) {
      return res.status(404).json({ message: 'Order not found' })
    }

    if (order.payment_status === 'completed') {
      return res.status(400).json({ message: 'Order already paid' })
    }

    const { data: user } = await supabase
      .from('website_users')
      .select('name, email, phone')
      .eq('id', req.user.id)
      .single()

    const fullName = order.shipping_address?.fullName || user?.name || 'Customer'
    const amountCents = Math.round(Number(order.total) * 100)
    const reference = order.order_number || order.id

    const lk = getPaymentsLkClient()
    const checkout = await lk.checkouts.create(
      {
        amountCents,
        description: `Order #${order.order_number}`,
        reference,
        customer: {
          name: fullName,
          email: user?.email || order.email || undefined,
          phone: order.shipping_address?.phone || user?.phone || undefined,
        },
        successUrl: `${process.env.FRONTEND_URL}/payment-callback?order_id=${order.id}`,
        cancelUrl: `${process.env.FRONTEND_URL}/checkout`,
      },
      { idempotencyKey: `order-${order.id}` }
    )

    res.json({ success: true, checkoutUrl: checkout.url })
  } catch (error: any) {
    console.error('Create checkout error:', error)
    res.status(500).json({ message: error?.message || 'Failed to initiate payment' })
  }
}

// Payments.lk webhook handler. Mounted with a raw-body parser (see index.ts)
// so the signature can be verified against the exact bytes received.
export async function paymentWebhook(req: Request, res: Response) {
  const lk = getPaymentsLkClient()

  let event
  try {
    event = lk.webhooks.constructEvent(
      req.body,
      req.headers['payments-signature'] as string,
      PAYMENTS_LK_WEBHOOK_SECRET
    )
  } catch (err) {
    console.error('Payments.lk webhook signature verification failed:', err)
    return res.sendStatus(400)
  }

  try {
    if (event.type !== 'payment.succeeded' && event.type !== 'payment.failed') {
      return res.sendStatus(200)
    }

    const payment = event.data
    const reference = payment.reference

    const supabase = getSupabaseClient()
    const { data: matchedOrder, error: matchedOrderError } = await supabase
      .from('orders')
      .select('*')
      .or(`id.eq.${reference},order_number.eq.${reference}`)
      .single()

    if (matchedOrderError || !matchedOrder) {
      console.error('Order not found for payment webhook, reference:', reference)
      return res.sendStatus(200)
    }

    // The same event can be delivered more than once; make this safe to repeat.
    if (matchedOrder.payment_status === 'completed' || matchedOrder.payment_status === 'failed') {
      console.log(`Order ${reference} already ${matchedOrder.payment_status}; ignoring duplicate webhook`)
      return res.sendStatus(200)
    }

    const payment_status = event.type === 'payment.succeeded' ? 'completed' : 'failed'
    const order_status = event.type === 'payment.succeeded' ? 'processing' : 'cancelled'

    const { error: updateError } = await supabase
      .from('orders')
      .update({
        payment_status,
        order_status,
        payment_id: payment.id,
        payment_method: 'card',
        updated_at: new Date().toISOString(),
      })
      .eq('id', matchedOrder.id)

    if (updateError) {
      console.error('Failed to update order from webhook:', updateError)
      return res.sendStatus(500)
    }

    console.log(`Order ${reference} updated: payment=${payment_status}, order=${order_status}`)

    const { data: user } = await supabase
      .from('website_users')
      .select('email, name, phone')
      .eq('id', matchedOrder.user_id)
      .single()

    const customerPhone = matchedOrder.shipping_address?.phone || user?.phone
    const customerName = user?.name || matchedOrder.shipping_address?.fullName || 'Customer'

    if (event.type === 'payment.succeeded') {
      try {
        if (user?.email) {
          const emailHtml = getOrderStatusUpdateEmail({
            orderNumber: matchedOrder.order_number,
            customerName,
            status: 'processing',
          })
          await sendEmail({
            to: user.email,
            subject: `Payment Successful - Order ${matchedOrder.order_number}`,
            html: emailHtml,
          })
        }

        if (customerPhone) {
          await sendOrderConfirmationSMS(customerPhone, matchedOrder.order_number, customerName)
        }

        await sendAdminOrderNotificationSMS(
          matchedOrder.order_number,
          customerName,
          customerPhone || 'N/A',
          matchedOrder.total
        )
      } catch (notificationError) {
        console.error('Failed to send payment success notifications:', notificationError)
      }
    } else {
      try {
        if (customerPhone) {
          await sendOrderCancelledSMS(customerPhone, matchedOrder.order_number, customerName)
        }
      } catch (notificationError) {
        console.error('Failed to send payment failure notification:', notificationError)
      }
    }

    res.sendStatus(200)
  } catch (error) {
    console.error('Payments.lk webhook error:', error)
    res.sendStatus(500)
  }
}
