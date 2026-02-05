"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
exports.getUserOrders = getUserOrders;
exports.getOrder = getOrder;
exports.reorder = reorder;
exports.cancelOrder = cancelOrder;
exports.getAllOrders = getAllOrders;
exports.updateOrderStatus = updateOrderStatus;
const db_1 = require("../utils/db");
// Create new order
async function createOrder(req, res) {
    try {
        const { items, shippingAddress, billingAddress, paymentMethod, shippingMethod, shippingCost, notes } = req.body;
        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Order must contain at least one item' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Calculate totals
        let subtotal = 0;
        const orderItems = [];
        for (const item of items) {
            const { data: product, error } = await supabase
                .from('products')
                .select('*')
                .eq('id', item.productId)
                .single();
            if (error || !product) {
                return res.status(404).json({ message: `Product ${item.productId} not found` });
            }
            if (!product.in_stock) {
                return res.status(400).json({ message: `${product.name} is out of stock` });
            }
            const itemTotal = product.price * item.quantity;
            subtotal += itemTotal;
            orderItems.push({
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                image: product.image,
                size: item.size,
                color: item.color,
            });
        }
        // Use provided shipping cost (400 LKR fixed)
        const shippingFee = shippingCost || 400;
        const total = subtotal + shippingFee;
        // Create order
        const { data: order, error } = await supabase
            .from('orders')
            .insert([{
                user_id: req.user.id,
                items: orderItems,
                subtotal,
                shipping_fee: shippingFee,
                total,
                shipping_address: shippingAddress,
                billing_address: billingAddress,
                shipping_method: shippingMethod,
                payment_method: paymentMethod,
                notes,
                status: 'pending',
            }])
            .select()
            .single();
        if (error) {
            console.error('Create order error:', error);
            return res.status(500).json({ message: 'Failed to create order' });
        }
        res.status(201).json({
            message: 'Order created successfully',
            order
        });
    }
    catch (err) {
        console.error('Error creating order:', err);
        res.status(500).json({ message: 'Failed to create order' });
    }
}
// Get user's orders
async function getUserOrders(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: orders, error } = await supabase
            .from('orders')
            .select('*')
            .eq('user_id', req.user.id)
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        res.json(orders || []);
    }
    catch (err) {
        console.error('Error fetching orders:', err);
        res.status(500).json({ message: 'Failed to fetch orders' });
    }
}
// Get single order
async function getOrder(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order, error } = await supabase
            .from('orders')
            .select('*')
            .eq('id', req.params.id)
            .eq('user_id', req.user.id)
            .single();
        if (error || !order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.json(order);
    }
    catch (err) {
        console.error('Error fetching order:', err);
        res.status(500).json({ message: 'Failed to fetch order' });
    }
}
// Reorder (create new order from existing one)
async function reorder(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: oldOrder, error: orderError } = await supabase
            .from('orders')
            .select('*')
            .eq('id', req.params.id)
            .eq('user_id', req.user.id)
            .single();
        if (orderError || !oldOrder) {
            return res.status(404).json({ message: 'Order not found' });
        }
        // Get user's current addresses
        const { data: user } = await supabase
            .from('website_users')
            .select('shipping_address, billing_address')
            .eq('id', req.user.id)
            .single();
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Use old order items but recalculate prices
        const items = [];
        let subtotal = 0;
        for (const item of oldOrder.items) {
            const { data: product } = await supabase
                .from('products')
                .select('*')
                .eq('id', item.productId)
                .single();
            if (!product || !product.in_stock) {
                continue; // Skip unavailable products
            }
            items.push({
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                image: product.image,
            });
            subtotal += product.price * item.quantity;
        }
        if (items.length === 0) {
            return res.status(400).json({ message: 'No items available for reorder' });
        }
        const tax = subtotal * 0.08;
        const shippingFee = subtotal >= 5000 ? 0 : 500;
        const total = subtotal + tax + shippingFee;
        const { data: newOrder, error: createError } = await supabase
            .from('orders')
            .insert([{
                user_id: req.user.id,
                items,
                subtotal,
                tax,
                shipping_fee: shippingFee,
                total,
                shipping_address: user.shipping_address || oldOrder.shipping_address,
                billing_address: user.billing_address || oldOrder.billing_address,
                payment_method: oldOrder.payment_method,
                notes: `Reorder of ${oldOrder.order_number}`,
            }])
            .select()
            .single();
        if (createError) {
            console.error('Reorder error:', createError);
            return res.status(500).json({ message: 'Failed to reorder' });
        }
        res.status(201).json({
            message: 'Order created successfully',
            order: newOrder
        });
    }
    catch (err) {
        console.error('Error reordering:', err);
        res.status(500).json({ message: 'Failed to reorder' });
    }
}
// Cancel order
async function cancelOrder(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order, error } = await supabase
            .from('orders')
            .select('*')
            .eq('id', req.params.id)
            .eq('user_id', req.user.id)
            .single();
        if (error || !order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        if (!['pending', 'processing'].includes(order.order_status)) {
            return res.status(400).json({ message: 'Order cannot be cancelled at this stage' });
        }
        const { data: updatedOrder, error: updateError } = await supabase
            .from('orders')
            .update({ order_status: 'cancelled' })
            .eq('id', req.params.id)
            .select()
            .single();
        if (updateError)
            throw updateError;
        res.json({ message: 'Order cancelled successfully', order: updatedOrder });
    }
    catch (err) {
        console.error('Error cancelling order:', err);
        res.status(500).json({ message: 'Failed to cancel order' });
    }
}
// Admin: Get all orders
async function getAllOrders(req, res) {
    try {
        const { status, paymentStatus } = req.query;
        const supabase = (0, db_1.getSupabaseClient)();
        let query = supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });
        if (status)
            query = query.eq('order_status', status);
        if (paymentStatus)
            query = query.eq('payment_status', paymentStatus);
        const { data: orders, error } = await query;
        if (error)
            throw error;
        res.json(orders || []);
    }
    catch (err) {
        console.error('Error fetching all orders:', err);
        res.status(500).json({ message: 'Failed to fetch orders' });
    }
}
// Admin: Update order status
async function updateOrderStatus(req, res) {
    try {
        const { orderStatus, trackingNumber } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order, error } = await supabase
            .from('orders')
            .update({
            order_status: orderStatus,
            tracking_number: trackingNumber
        })
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.json({ message: 'Order status updated successfully', order });
    }
    catch (err) {
        console.error('Error updating order status:', err);
        res.status(500).json({ message: 'Failed to update order status' });
    }
}
