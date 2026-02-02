"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfile = getProfile;
exports.updateProfile = updateProfile;
exports.updateShippingAddress = updateShippingAddress;
exports.updateBillingAddress = updateBillingAddress;
exports.updateNotifications = updateNotifications;
exports.changePassword = changePassword;
exports.toggleWishlist = toggleWishlist;
exports.getWishlist = getWishlist;
const db_1 = require("../utils/db");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
// Get current user profile
async function getProfile(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('*, wishlist')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Remove password from response
        const { password, ...userWithoutPassword } = user;
        // If wishlist has product IDs, fetch the products
        if (user.wishlist && user.wishlist.length > 0) {
            const { data: products } = await supabase
                .from('products')
                .select('*')
                .in('id', user.wishlist);
            userWithoutPassword.wishlist = products || [];
        }
        res.json(userWithoutPassword);
    }
    catch (err) {
        console.error('Error fetching profile:', err);
        res.status(500).json({ message: 'Failed to fetch profile' });
    }
}
// Update profile information
async function updateProfile(req, res) {
    try {
        const { name, phone, bio, dateOfBirth, gender, avatar } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .update({
            name,
            phone,
            bio,
            date_of_birth: dateOfBirth,
            gender,
            avatar
        })
            .eq('id', req.user.id)
            .select('*')
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const { password, ...userWithoutPassword } = user;
        res.json({ message: 'Profile updated successfully', user: userWithoutPassword });
    }
    catch (err) {
        console.error('Error updating profile:', err);
        res.status(500).json({ message: 'Failed to update profile' });
    }
}
// Update shipping address
async function updateShippingAddress(req, res) {
    try {
        const { street, city, state, zipCode, country } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .update({
            shipping_address: { street, city, state, zipCode, country }
        })
            .eq('id', req.user.id)
            .select('*')
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const { password, ...userWithoutPassword } = user;
        res.json({ message: 'Shipping address updated successfully', user: userWithoutPassword });
    }
    catch (err) {
        console.error('Error updating shipping address:', err);
        res.status(500).json({ message: 'Failed to update shipping address' });
    }
}
// Update billing address
async function updateBillingAddress(req, res) {
    try {
        const { street, city, state, zipCode, country } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .update({
            billing_address: { street, city, state, zipCode, country }
        })
            .eq('id', req.user.id)
            .select('*')
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const { password, ...userWithoutPassword } = user;
        res.json({ message: 'Billing address updated successfully', user: userWithoutPassword });
    }
    catch (err) {
        console.error('Error updating billing address:', err);
        res.status(500).json({ message: 'Failed to update billing address' });
    }
}
// Update notification preferences
async function updateNotifications(req, res) {
    try {
        const { email, orderUpdates, programAlerts, announcements } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .update({
            notifications: { email, orderUpdates, programAlerts, announcements }
        })
            .eq('id', req.user.id)
            .select('*')
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const { password, ...userWithoutPassword } = user;
        res.json({ message: 'Notification preferences updated successfully', user: userWithoutPassword });
    }
    catch (err) {
        console.error('Error updating notifications:', err);
        res.status(500).json({ message: 'Failed to update notifications' });
    }
}
// Change password
async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current and new password are required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('*')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Verify current password
        const isMatch = await bcryptjs_1.default.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }
        // Hash new password
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, 10);
        await supabase
            .from('website_users')
            .update({ password: hashedPassword })
            .eq('id', req.user.id);
        res.json({ message: 'Password changed successfully' });
    }
    catch (err) {
        console.error('Error changing password:', err);
        res.status(500).json({ message: 'Failed to change password' });
    }
}
// Manage wishlist
async function toggleWishlist(req, res) {
    try {
        const { productId } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('wishlist')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        let wishlist = user.wishlist || [];
        const index = wishlist.indexOf(productId);
        if (index > -1) {
            // Remove from wishlist
            wishlist.splice(index, 1);
        }
        else {
            // Add to wishlist
            wishlist.push(productId);
        }
        await supabase
            .from('website_users')
            .update({ wishlist })
            .eq('id', req.user.id);
        // Fetch populated wishlist
        const { data: products } = await supabase
            .from('products')
            .select('*')
            .in('id', wishlist);
        res.json({
            message: index > -1 ? 'Removed from wishlist' : 'Added to wishlist',
            wishlist: products || []
        });
    }
    catch (err) {
        console.error('Error toggling wishlist:', err);
        res.status(500).json({ message: 'Failed to update wishlist' });
    }
}
// Get wishlist
async function getWishlist(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('wishlist')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (!user.wishlist || user.wishlist.length === 0) {
            return res.json([]);
        }
        const { data: products } = await supabase
            .from('products')
            .select('*')
            .in('id', user.wishlist);
        res.json(products || []);
    }
    catch (err) {
        console.error('Error fetching wishlist:', err);
        res.status(500).json({ message: 'Failed to fetch wishlist' });
    }
}
