"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWishlist = getWishlist;
exports.addToWishlist = addToWishlist;
exports.removeFromWishlist = removeFromWishlist;
exports.checkWishlistStatus = checkWishlistStatus;
const db_1 = require("../utils/db");
async function getWishlist(req, res) {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Get wishlist items with product details
        const { data: wishlistItems, error } = await supabase
            .from('wishlist')
            .select(`
        id,
        product_id,
        created_at,
        products (
          id,
          name,
          slug,
          price,
          compare_price,
          image,
          category,
          in_stock
        )
      `)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (error) {
            console.error('Wishlist fetch error:', error);
            throw error;
        }
        return res.json(wishlistItems || []);
    }
    catch (err) {
        console.error('Get wishlist error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function addToWishlist(req, res) {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const { productId } = req.body;
        if (!productId) {
            return res.status(400).json({ message: 'Product ID is required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if already in wishlist
        const { data: existing } = await supabase
            .from('wishlist')
            .select('id')
            .eq('user_id', userId)
            .eq('product_id', productId)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'Product already in wishlist' });
        }
        // Add to wishlist
        const { data: wishlistItem, error } = await supabase
            .from('wishlist')
            .insert([{
                user_id: userId,
                product_id: productId
            }])
            .select()
            .single();
        if (error) {
            console.error('Add to wishlist error:', error);
            throw error;
        }
        return res.status(201).json(wishlistItem);
    }
    catch (err) {
        console.error('Add to wishlist error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function removeFromWishlist(req, res) {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const { productId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('wishlist')
            .delete()
            .eq('user_id', userId)
            .eq('product_id', productId)
            .select();
        if (error) {
            console.error('Remove from wishlist error:', error);
            throw error;
        }
        if (!data || data.length === 0) {
            return res.status(404).json({ message: 'Item not in wishlist' });
        }
        return res.json({ message: 'Removed from wishlist' });
    }
    catch (err) {
        console.error('Remove from wishlist error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function checkWishlistStatus(req, res) {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.json({ inWishlist: false });
        }
        const { productId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data } = await supabase
            .from('wishlist')
            .select('id')
            .eq('user_id', userId)
            .eq('product_id', productId)
            .single();
        return res.json({ inWishlist: !!data });
    }
    catch (err) {
        console.error('Check wishlist error:', err);
        return res.json({ inWishlist: false });
    }
}
