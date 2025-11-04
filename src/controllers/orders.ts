import { Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { Order } from '../models/order'
import { User } from '../models/user'
import { Product } from '../models/product'

// Create new order
export async function createOrder(req: AuthRequest, res: Response) {
  try {
    const { 
      items, 
      shippingAddress, 
      billingAddress, 
      paymentMethod,
      notes 
    } = req.body
    
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item' })
    }
    
    // Calculate totals
    let subtotal = 0
    const orderItems = []
    
    for (const item of items) {
      const product = await Product.findById(item.productId)
      if (!product) {
        return res.status(404).json({ message: `Product ${item.productId} not found` })
      }
      
      if (!product.inStock) {
        return res.status(400).json({ message: `${product.name} is out of stock` })
      }
      
      const itemTotal = product.price * item.quantity
      subtotal += itemTotal
      
      orderItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        image: product.image,
      })
    }
    
    // Calculate tax (8% for Sri Lanka)
    const tax = subtotal * 0.08
    
    // Calculate shipping (flat rate or free over 5000 LKR)
    const shippingFee = subtotal >= 5000 ? 0 : 500
    
    const total = subtotal + tax + shippingFee
    
    // Create order
    const order = await Order.create({
      userId: req.user.id,
      items: orderItems,
      subtotal,
      tax,
      shippingFee,
      total,
      shippingAddress,
      billingAddress,
      paymentMethod,
      notes,
    })
    
    res.status(201).json({ 
      message: 'Order created successfully', 
      order 
    })
  } catch (err) {
    console.error('Error creating order:', err)
    res.status(500).json({ message: 'Failed to create order' })
  }
}

// Get user's orders
export async function getUserOrders(req: AuthRequest, res: Response) {
  try {
    const orders = await Order.find({ userId: req.user.id })
      .populate('items.productId')
      .sort({ createdAt: -1 })
    
    res.json(orders)
  } catch (err) {
    console.error('Error fetching orders:', err)
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
}

// Get single order
export async function getOrder(req: AuthRequest, res: Response) {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      userId: req.user.id
    }).populate('items.productId')
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    res.json(order)
  } catch (err) {
    console.error('Error fetching order:', err)
    res.status(500).json({ message: 'Failed to fetch order' })
  }
}

// Reorder (create new order from existing one)
export async function reorder(req: AuthRequest, res: Response) {
  try {
    const oldOrder = await Order.findOne({
      _id: req.params.id,
      userId: req.user.id
    })
    
    if (!oldOrder) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    // Get user's current addresses
    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    // Use old order items but recalculate prices
    const items = []
    let subtotal = 0
    
    for (const item of oldOrder.items) {
      const product = await Product.findById(item.productId)
      if (!product || !product.inStock) {
        continue // Skip unavailable products
      }
      
      items.push({
        productId: product._id,
        name: product.name,
        price: product.price, // Use current price
        quantity: item.quantity,
        image: product.image,
      })
      
      subtotal += product.price * item.quantity
    }
    
    if (items.length === 0) {
      return res.status(400).json({ message: 'No items available for reorder' })
    }
    
    const tax = subtotal * 0.08
    const shippingFee = subtotal >= 5000 ? 0 : 500
    const total = subtotal + tax + shippingFee
    
    const newOrder = await Order.create({
      userId: req.user.id,
      items,
      subtotal,
      tax,
      shippingFee,
      total,
      shippingAddress: user.shippingAddress || oldOrder.shippingAddress,
      billingAddress: user.billingAddress || oldOrder.billingAddress,
      paymentMethod: oldOrder.paymentMethod,
      notes: `Reorder of ${oldOrder.orderNumber}`,
    })
    
    res.status(201).json({ 
      message: 'Order created successfully', 
      order: newOrder 
    })
  } catch (err) {
    console.error('Error reordering:', err)
    res.status(500).json({ message: 'Failed to reorder' })
  }
}

// Cancel order (only if pending or processing)
export async function cancelOrder(req: AuthRequest, res: Response) {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      userId: req.user.id
    })
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    if (!['pending', 'processing'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Order cannot be cancelled at this stage' })
    }
    
    order.orderStatus = 'cancelled'
    await order.save()
    
    res.json({ message: 'Order cancelled successfully', order })
  } catch (err) {
    console.error('Error cancelling order:', err)
    res.status(500).json({ message: 'Failed to cancel order' })
  }
}

// Admin: Get all orders
export async function getAllOrders(req: AuthRequest, res: Response) {
  try {
    const { status, paymentStatus } = req.query
    const filter: any = {}
    
    if (status) filter.orderStatus = status
    if (paymentStatus) filter.paymentStatus = paymentStatus
    
    const orders = await Order.find(filter)
      .populate('userId', 'name email')
      .populate('items.productId')
      .sort({ createdAt: -1 })
    
    res.json(orders)
  } catch (err) {
    console.error('Error fetching all orders:', err)
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
}

// Admin: Update order status
export async function updateOrderStatus(req: AuthRequest, res: Response) {
  try {
    const { orderStatus, trackingNumber } = req.body
    
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus, trackingNumber },
      { new: true }
    )
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    res.json({ message: 'Order status updated successfully', order })
  } catch (err) {
    console.error('Error updating order status:', err)
    res.status(500).json({ message: 'Failed to update order status' })
  }
}
