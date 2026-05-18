"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
exports.getUserOrders = getUserOrders;
exports.getOrder = getOrder;
exports.reorder = reorder;
exports.cancelOrder = cancelOrder;
exports.getAllOrders = getAllOrders;
exports.updateOrderStatus = updateOrderStatus;
exports.deleteOrder = deleteOrder;
const db_1 = require("../utils/db");
const email_1 = require("../services/email");
const sms_1 = require("../lib/sms");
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
        let calculatedShipping = 0;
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
        // Use calculated shipping, or provided shipping cost if sent (for backward compatibility)
        // If shippingCost is explicitly 0, respect that
        const shippingFee = shippingCost !== undefined ? shippingCost : calculatedShipping;
        const total = subtotal + shippingFee;
        // Generate unique order number (LS + timestamp + random)
        const orderNumber = `LS${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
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
        // Send an immediate admin alert for the new order.
        // This keeps the admin notified as soon as the order is placed, before payment is completed.
        try {
            const { data: user } = await supabase
                .from('website_users')
                .select('name, phone')
                .eq('id', req.user.id)
                .single();
            const customerName = user?.name || shippingAddress.fullName || 'Customer';
            const customerPhone = shippingAddress.phone || user?.phone || 'N/A';
            const adminSmsResult = await (0, sms_1.sendAdminOrderNotificationSMS)(order.order_number, customerName, customerPhone, total);
            if (adminSmsResult.success) {
                console.log(`✅ Admin order SMS sent for ${order.order_number}`);
            }
            else {
                console.warn(`⚠️ Admin order SMS failed: ${adminSmsResult.message}`);
            }
        }
        catch (smsError) {
            console.error('Failed to send admin order SMS:', smsError);
            // Don't fail the order if the admin SMS fails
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
        const { data: newOrder, error: createError } = await supabase
            .from('orders')
            .insert([{
                user_id: req.user.id,
                items,
                subtotal,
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
