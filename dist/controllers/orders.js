"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
exports.getUserOrders = getUserOrders;
exports.getOrder = getOrder;
exports.reorder = reorder;
exports.cancelOrder = cancelOrder;
exports.getAllOrders = getAllOrders;
exports.updateOrderStatus = updateOrderStatus;
exports.deleteOrder = deleteOrder;
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("../utils/db");
const email_1 = require("../services/email");
const sms_1 = require("../lib/sms");
// Unguessable order number: timestamp (base36) + 8 hex chars of CSPRNG entropy.
function generateOrderNumber() {
    return `LS${Date.now().toString(36).toUpperCase()}${crypto_1.default.randomBytes(4).toString('hex').toUpperCase()}`;
}
// Atomically reserve `qty` units using optimistic concurrency: the UPDATE only
// applies if `inventory` is unchanged since we read it, so two concurrent
// orders can't both decrement the same units (prevents overselling). Products
// with a null inventory are treated as untracked and fall back to in_stock.
async function reserveStock(supabase, productId, qty) {
    for (let attempt = 0; attempt < 5; attempt++) {
        const { data: product } = await supabase
            .from('products')
            .select('inventory, in_stock')
            .eq('id', productId)
            .single();
        if (!product || product.in_stock === false)
            return 'insufficient';
        if (product.inventory === null || product.inventory === undefined)
            return 'untracked';
        if (product.inventory < qty)
            return 'insufficient';
        const newInventory = product.inventory - qty;
        const { data: updated } = await supabase
            .from('products')
            .update({ inventory: newInventory, in_stock: newInventory > 0 })
            .eq('id', productId)
            .eq('inventory', product.inventory) // optimistic lock: only if unchanged
            .select('id');
        if (updated && updated.length > 0)
            return 'reserved';
        // Lost the race against a concurrent order; re-read and retry.
    }
    return 'insufficient';
}
// Best-effort restore of reserved units (used when a later step fails).
async function releaseStock(supabase, productId, qty) {
    for (let attempt = 0; attempt < 5; attempt++) {
        const { data: product } = await supabase
            .from('products')
            .select('inventory')
            .eq('id', productId)
            .single();
        if (!product || product.inventory === null || product.inventory === undefined)
            return;
        const { data: updated } = await supabase
            .from('products')
            .update({ inventory: product.inventory + qty, in_stock: true })
            .eq('id', productId)
            .eq('inventory', product.inventory)
            .select('id');
        if (updated && updated.length > 0)
            return;
    }
}
// Create new order
async function createOrder(req, res) {
    try {
        const { items, shippingAddress, billingAddress, paymentMethod, shippingMethod, notes } = req.body;
        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Order must contain at least one item' });
        }
        const sa = shippingAddress || {};
        if (!sa.fullName?.trim() || !sa.address?.trim() || !sa.city?.trim() || !sa.phone?.trim()) {
            return res.status(400).json({ message: 'A complete shipping address (name, address, city, phone) is required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Calculate totals
        let subtotal = 0;
        let calculatedShipping = 0;
        const orderItems = [];
        for (const item of items) {
            if (!item.productId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
                return res.status(400).json({ message: 'Invalid order item' });
            }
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
            // Only add shipping if product has paid shipping
            if (product.shipping_type === 'paid' && product.shipping_amount) {
                calculatedShipping += product.shipping_amount * item.quantity;
            }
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
        // Shipping is always computed server-side from product data; never trust a
        // client-supplied amount (would allow shipping/total tampering).
        const shippingFee = calculatedShipping;
        const total = subtotal + shippingFee;
        const orderNumber = generateOrderNumber();
        // Reserve stock before creating the order so we never oversell.
        const reserved = [];
        for (const item of items) {
            const result = await reserveStock(supabase, item.productId, item.quantity);
            if (result === 'insufficient') {
                for (const r of reserved)
                    await releaseStock(supabase, r.productId, r.quantity);
                return res.status(409).json({ message: 'Insufficient stock for one or more items. Please review your cart.' });
            }
            if (result === 'reserved')
                reserved.push({ productId: item.productId, quantity: item.quantity });
        }
        // Create order
        const { data: order, error } = await supabase
            .from('orders')
            .insert([{
                user_id: req.user.id,
                order_number: orderNumber,
                items: orderItems,
                subtotal,
                shipping_fee: shippingFee,
                total,
                shipping_address: shippingAddress,
                billing_address: billingAddress,
                payment_method: paymentMethod,
                order_status: 'pending',
                payment_status: 'pending',
                notes: notes ? `${notes}\nShipping: ${shippingMethod || 'Standard'}` : `Shipping: ${shippingMethod || 'Standard'}`,
            }])
            .select()
            .single();
        if (error) {
            // Roll back the stock we reserved for this failed order.
            for (const r of reserved)
                await releaseStock(supabase, r.productId, r.quantity);
            console.error('Create order error:', error);
            return res.status(500).json({ message: 'Failed to create order' });
        }
        // Send order confirmation email
        try {
            const { data: user } = await supabase
                .from('website_users')
                .select('email, name')
                .eq('id', req.user.id)
                .single();
            if (user?.email) {
                const emailHtml = (0, email_1.getOrderConfirmationEmail)({
                    orderNumber: order.order_number,
                    customerName: user.name || shippingAddress.fullName,
                    items: orderItems,
                    subtotal,
                    shipping: shippingFee,
                    total,
                    shippingAddress
                });
                await (0, email_1.sendEmail)({
                    to: user.email,
                    subject: `Order Confirmation - ${order.order_number}`,
                    html: emailHtml
                });
                console.log(`📧 Order confirmation email sent to ${user.email}`);
            }
        }
        catch (emailError) {
            console.error('Failed to send order confirmation email:', emailError);
            // Don't fail the order if email fails
        }
        // NOTE: the admin SMS is sent only once payment is confirmed (in the
        // Stripe webhook), so admins aren't alerted for unpaid/abandoned orders.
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
            .or(`id.eq.${req.params.id},order_number.eq.${req.params.id}`)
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
        let calculatedShipping = 0;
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
            // Only add shipping if product has paid shipping
            if (product.shipping_type === 'paid' && product.shipping_amount) {
                calculatedShipping += product.shipping_amount * item.quantity;
            }
        }
        if (items.length === 0) {
            return res.status(400).json({ message: 'No items available for reorder' });
        }
        const shippingFee = calculatedShipping;
        const total = subtotal + shippingFee;
        const orderNumber = generateOrderNumber();
        // Reserve stock before creating the order so we never oversell.
        const reserved = [];
        for (const item of items) {
            const result = await reserveStock(supabase, item.productId, item.quantity);
            if (result === 'insufficient') {
                for (const r of reserved)
                    await releaseStock(supabase, r.productId, r.quantity);
                return res.status(409).json({ message: 'Insufficient stock for one or more items.' });
            }
            if (result === 'reserved')
                reserved.push({ productId: item.productId, quantity: item.quantity });
        }
        const { data: newOrder, error: createError } = await supabase
            .from('orders')
            .insert([{
                user_id: req.user.id,
                order_number: orderNumber,
                items,
                subtotal,
                shipping_fee: shippingFee,
                total,
                shipping_address: user.shipping_address || oldOrder.shipping_address,
                billing_address: user.billing_address || oldOrder.billing_address,
                payment_method: oldOrder.payment_method,
                order_status: 'pending',
                payment_status: 'pending',
                notes: `Reorder of ${oldOrder.order_number}`,
            }])
            .select()
            .single();
        if (createError) {
            for (const r of reserved)
                await releaseStock(supabase, r.productId, r.quantity);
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
        // Send cancellation SMS
        try {
            const { data: user } = await supabase
                .from('website_users')
                .select('phone, name')
                .eq('id', req.user.id)
                .single();
            const customerPhone = order.shipping_address?.phone || user?.phone;
            const customerName = user?.name || order.shipping_address?.fullName;
            if (customerPhone) {
                try {
                    await (0, sms_1.sendOrderCancelledSMS)(customerPhone, order.order_number, customerName);
                    console.log(`✅ Order cancellation SMS sent to ${customerPhone}`);
                }
                catch (smsError) {
                    console.error('Error sending cancellation SMS:', smsError);
                }
            }
        }
        catch (notificationError) {
            console.error('Error sending cancellation notification:', notificationError);
            // Don't fail the cancellation if notification fails
        }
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
        // Cap how many rows we load; supports ?limit= & ?offset= for older orders.
        const limit = Math.min(Math.max(Number(req.query.limit) || 200, 1), 500);
        const offset = Math.max(Number(req.query.offset) || 0, 0);
        const supabase = (0, db_1.getSupabaseClient)();
        let query = supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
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
        // Send email and SMS notifications to customer about status update
        try {
            const { data: user } = await supabase
                .from('website_users')
                .select('email, name, phone')
                .eq('id', order.user_id)
                .single();
            const customerName = user?.name || order.shipping_address.fullName;
            const customerPhone = order.shipping_address?.phone || user?.phone;
            // Send email notification if status is not pending
            if (user?.email && orderStatus !== 'pending') {
                const emailHtml = (0, email_1.getOrderStatusUpdateEmail)({
                    orderNumber: order.order_number,
                    customerName: customerName,
                    status: orderStatus,
                    trackingNumber: trackingNumber || undefined
                });
                const statusTitles = {
                    processing: 'Order Being Processed',
                    shipped: 'Order Shipped',
                    delivered: 'Order Delivered',
                    cancelled: 'Order Cancelled'
                };
                await (0, email_1.sendEmail)({
                    to: user.email,
                    subject: `${statusTitles[orderStatus] || 'Order Update'} - ${order.order_number}`,
                    html: emailHtml
                });
                console.log(`📧 Order status update email sent to ${user.email}`);
            }
            // Send SMS notifications
            if (customerPhone) {
                let smsStatus;
                switch (orderStatus) {
                    case 'shipped':
                        smsStatus = 'shipped';
                        break;
                    case 'delivered':
                        smsStatus = 'delivered';
                        break;
                    case 'processing':
                        smsStatus = 'processing';
                        break;
                }
                // Send delivery update SMS
                if (smsStatus) {
                    try {
                        const smsResult = await (0, sms_1.sendDeliveryUpdateSMS)(customerPhone, order.order_number, smsStatus);
                        if (smsResult.success) {
                            console.log(`✅ Delivery update SMS sent for status: ${smsStatus}`);
                        }
                        else {
                            console.warn(`⚠️ Delivery update SMS failed: ${smsResult.message}`);
                        }
                    }
                    catch (smsError) {
                        console.error('Error sending delivery update SMS:', smsError);
                    }
                }
                // Send cancellation SMS
                if (orderStatus === 'cancelled') {
                    try {
                        await (0, sms_1.sendOrderCancelledSMS)(customerPhone, order.order_number, customerName);
                        console.log(`✅ Order cancellation SMS sent`);
                    }
                    catch (smsError) {
                        console.error('Error sending cancellation SMS:', smsError);
                    }
                }
            }
        }
        catch (notificationError) {
            console.error('Failed to send notifications:', notificationError);
            // Don't fail the update if notifications fail
        }
        res.json({ message: 'Order status updated successfully', order });
    }
    catch (err) {
        console.error('Error updating order status:', err);
        res.status(500).json({ message: 'Failed to update order status' });
    }
}
// Admin: Delete order
async function deleteOrder(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: order, error: fetchError } = await supabase
            .from('orders')
            .select('*')
            .eq('id', req.params.id)
            .single();
        if (fetchError || !order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        const customerPhone = order.shipping_address?.phone;
        const customerName = order.shipping_address?.fullName || 'Customer';
        const { error: deleteError } = await supabase
            .from('orders')
            .delete()
            .eq('id', req.params.id);
        if (deleteError) {
            console.error('Error deleting order:', deleteError);
            return res.status(500).json({ message: 'Failed to delete order' });
        }
        // Treat deletion as a cancellation notice for the customer when we have a phone number.
        if (customerPhone) {
            try {
                await (0, sms_1.sendOrderCancelledSMS)(customerPhone, order.order_number, customerName);
                console.log(`✅ Order deletion cancellation SMS sent to ${customerPhone}`);
            }
            catch (smsError) {
                console.error('Error sending deletion cancellation SMS:', smsError);
            }
        }
        res.json({ message: 'Order deleted successfully' });
    }
    catch (err) {
        console.error('Error deleting order:', err);
        res.status(500).json({ message: 'Failed to delete order' });
    }
}
