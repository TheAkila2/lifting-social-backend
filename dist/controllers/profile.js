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
const user_1 = require("../models/user");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
// Get current user profile
async function getProfile(req, res) {
    try {
        const user = await user_1.User.findById(req.user.id)
            .select('-password')
            .populate('wishlist');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user);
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
        const user = await user_1.User.findByIdAndUpdate(req.user.id, { name, phone, bio, dateOfBirth, gender, avatar }, { new: true }).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ message: 'Profile updated successfully', user });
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
        const user = await user_1.User.findByIdAndUpdate(req.user.id, {
            shippingAddress: { street, city, state, zipCode, country }
        }, { new: true }).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ message: 'Shipping address updated successfully', user });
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
        const user = await user_1.User.findByIdAndUpdate(req.user.id, {
            billingAddress: { street, city, state, zipCode, country }
        }, { new: true }).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ message: 'Billing address updated successfully', user });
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
        const user = await user_1.User.findByIdAndUpdate(req.user.id, {
            notifications: { email, orderUpdates, programAlerts, announcements }
        }, { new: true }).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ message: 'Notification preferences updated successfully', user });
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
        const user = await user_1.User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Verify current password
        const isMatch = await bcryptjs_1.default.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }
        // Hash new password
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();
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
        const user = await user_1.User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const index = user.wishlist.indexOf(productId);
        if (index > -1) {
            // Remove from wishlist
            user.wishlist.splice(index, 1);
        }
        else {
            // Add to wishlist
            user.wishlist.push(productId);
        }
        await user.save();
        await user.populate('wishlist');
        res.json({
            message: index > -1 ? 'Removed from wishlist' : 'Added to wishlist',
            wishlist: user.wishlist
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
        const user = await user_1.User.findById(req.user.id).populate('wishlist');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user.wishlist);
    }
    catch (err) {
        console.error('Error fetching wishlist:', err);
        res.status(500).json({ message: 'Failed to fetch wishlist' });
    }
}
