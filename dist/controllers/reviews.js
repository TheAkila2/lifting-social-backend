"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTopReviews = getTopReviews;
exports.getProductReviews = getProductReviews;
exports.getProductReviewStats = getProductReviewStats;
exports.createReview = createReview;
exports.updateReview = updateReview;
exports.deleteReview = deleteReview;
exports.checkUserReview = checkUserReview;
exports.getAllReviews = getAllReviews;
exports.adminDeleteReview = adminDeleteReview;
exports.getReviewStats = getReviewStats;
const supabase_1 = require("../lib/supabase");
const db_1 = require("../utils/db");
/**
 * Public: get the highest-rated recent reviews across all products, for a
 * homepage testimonials strip. Joins in the product name/image so the strip
 * can show what was actually reviewed.
 */
async function getTopReviews(req, res) {
    try {
        const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 20);
        const { data: reviews, error } = await supabase_1.supabase
            .from('reviews')
            .select('*')
            .gte('rating', 4)
            .order('created_at', { ascending: false })
            .limit(limit * 3); // over-fetch, then trim after joining/dedup below
        if (error) {
            console.error('Error fetching top reviews:', error);
            return res.status(500).json({ error: 'Failed to fetch reviews' });
        }
        if (!reviews || reviews.length === 0) {
            return res.json([]);
        }
        const supabaseClient = (0, db_1.getSupabaseClient)();
        const userIds = [...new Set(reviews.map((r) => r.user_id))];
        const productIds = [...new Set(reviews.map((r) => r.product_id))];
        const [{ data: users }, { data: products }] = await Promise.all([
            supabase_1.supabase.from('website_users').select('id, full_name, email').in('id', userIds),
            supabaseClient.from('products').select('id, name, image').in('id', productIds),
        ]);
        const usersById = Object.fromEntries((users || []).map((u) => [u.id, u]));
        const productsById = Object.fromEntries((products || []).map((p) => [p.id, p]));
        const enriched = reviews
            .filter((r) => r.comment && r.comment.trim().length > 0)
            .slice(0, limit)
            .map((r) => ({
            ...r,
            users: usersById[r.user_id] || { id: r.user_id, full_name: 'Anonymous', email: '' },
            product: productsById[r.product_id] || null,
        }));
        res.json(enriched);
    }
    catch (error) {
        console.error('Error in getTopReviews:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
/**
 * Get all reviews for a specific product with user information
 */
async function getProductReviews(req, res) {
    try {
        const { productId } = req.params;
        const { sortBy = 'recent', rating } = req.query;
        // First, try to get reviews with user join
        let query = supabase_1.supabase
            .from('reviews')
            .select('*')
            .eq('product_id', productId);
        // Filter by rating if specified
        if (rating) {
            query = query.eq('rating', parseInt(rating));
        }
        // Sort reviews
        if (sortBy === 'recent') {
            query = query.order('created_at', { ascending: false });
        }
        else if (sortBy === 'helpful') {
            query = query.order('helpful_count', { ascending: false });
        }
        else if (sortBy === 'rating_high') {
            query = query.order('rating', { ascending: false });
        }
        else if (sortBy === 'rating_low') {
            query = query.order('rating', { ascending: true });
        }
        const { data: reviews, error } = await query;
        if (error) {
            console.error('Error fetching reviews:', error);
            return res.status(500).json({ error: 'Failed to fetch reviews' });
        }
        // Fetch user information separately if reviews exist
        if (reviews && reviews.length > 0) {
            const userIds = [...new Set(reviews.map(r => r.user_id))];
            const { data: users } = await supabase_1.supabase
                .from('website_users')
                .select('id, full_name, email')
                .in('id', userIds);
            // Map users to reviews
            const reviewsWithUsers = reviews.map(review => ({
                ...review,
                users: users?.find(u => u.id === review.user_id) || { id: review.user_id, full_name: 'Anonymous', email: '' }
            }));
            return res.json(reviewsWithUsers);
        }
        res.json(reviews || []);
    }
    catch (error) {
        console.error('Error in getProductReviews:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
/**
 * Get review statistics for a product (average rating, count by stars)
 */
async function getProductReviewStats(req, res) {
    try {
        const { productId } = req.params;
        const { data: reviews, error } = await supabase_1.supabase
            .from('reviews')
            .select('rating')
            .eq('product_id', productId);
        if (error) {
            console.error('Error fetching review stats:', error);
            return res.status(500).json({ error: 'Failed to fetch review stats' });
        }
        const totalReviews = reviews?.length || 0;
        if (totalReviews === 0) {
            return res.json({
                averageRating: 0,
                totalReviews: 0,
                ratingDistribution: {
                    5: 0,
                    4: 0,
                    3: 0,
                    2: 0,
                    1: 0
                }
            });
        }
        // Calculate average rating
        const sumRatings = reviews.reduce((sum, review) => sum + review.rating, 0);
        const averageRating = parseFloat((sumRatings / totalReviews).toFixed(1));
        // Calculate rating distribution
        const ratingDistribution = {
            5: reviews.filter(r => r.rating === 5).length,
            4: reviews.filter(r => r.rating === 4).length,
            3: reviews.filter(r => r.rating === 3).length,
            2: reviews.filter(r => r.rating === 2).length,
            1: reviews.filter(r => r.rating === 1).length
        };
        res.json({
            averageRating,
            totalReviews,
            ratingDistribution
        });
    }
    catch (error) {
        console.error('Error in getProductReviewStats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
/**
 * Create a new review (authenticated users only)
 */
async function createReview(req, res) {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        const { productId, rating, title, comment } = req.body;
        // Validation
        if (!productId || !rating || !title || !comment) {
            return res.status(400).json({ error: 'Product ID, rating, title, and comment are required' });
        }
        if (rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }
        if (title.length < 3 || title.length > 100) {
            return res.status(400).json({ error: 'Title must be between 3 and 100 characters' });
        }
        if (comment.length < 10 || comment.length > 1000) {
            return res.status(400).json({ error: 'Comment must be between 10 and 1000 characters' });
        }
        // Check if user already reviewed this product
        const { data: existingReview } = await supabase_1.supabase
            .from('reviews')
            .select('id')
            .eq('user_id', user.id)
            .eq('product_id', productId)
            .single();
        if (existingReview) {
            return res.status(400).json({ error: 'You have already reviewed this product' });
        }
        // Create review
        const { data, error } = await supabase_1.supabase
            .from('reviews')
            .insert({
            product_id: productId,
            user_id: user.id,
            rating: parseInt(rating),
            title: title.trim(),
            comment: comment.trim(),
            verified_purchase: false // TODO: Check if user actually purchased this product
        })
            .select()
            .single();
        if (error) {
            console.error('Error creating review:', error);
            console.error('Error details:', JSON.stringify(error, null, 2));
            console.error('User ID:', user.id);
            console.error('Product ID:', productId);
            // Check if it's a foreign key constraint error
            if (error.code === '23503') {
                return res.status(400).json({ error: 'Invalid user or product reference' });
            }
            // Check if table doesn't exist
            if (error.code === '42P01') {
                return res.status(500).json({ error: 'Reviews table not found. Please run database migrations.' });
            }
            return res.status(500).json({ error: 'Failed to create review', details: error.message });
        }
        res.status(201).json(data);
    }
    catch (error) {
        console.error('Error in createReview:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
/**
 * Update an existing review (user can only update their own)
 */
async function updateReview(req, res) {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        const { reviewId } = req.params;
        const { rating, title, comment } = req.body;
        // Validation
        if (rating && (rating < 1 || rating > 5)) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }
        if (title && (title.length < 3 || title.length > 100)) {
            return res.status(400).json({ error: 'Title must be between 3 and 100 characters' });
        }
        if (comment && (comment.length < 10 || comment.length > 1000)) {
            return res.status(400).json({ error: 'Comment must be between 10 and 1000 characters' });
        }
        // Update review (RLS policy ensures user can only update their own)
        const updateData = {};
        if (rating)
            updateData.rating = parseInt(rating);
        if (title)
            updateData.title = title.trim();
        if (comment)
            updateData.comment = comment.trim();
        const { data, error } = await supabase_1.supabase
            .from('reviews')
            .update(updateData)
            .eq('id', reviewId)
            .eq('user_id', user.id)
            .select()
            .single();
        if (error) {
            console.error('Error updating review:', error);
            return res.status(500).json({ error: 'Failed to update review' });
        }
        if (!data) {
            return res.status(404).json({ error: 'Review not found or unauthorized' });
        }
        res.json(data);
    }
    catch (error) {
        console.error('Error in updateReview:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
/**
 * Delete a review (user can only delete their own)
 */
async function deleteReview(req, res) {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        const { reviewId } = req.params;
        const { error } = await supabase_1.supabase
            .from('reviews')
            .delete()
            .eq('id', reviewId)
            .eq('user_id', user.id);
        if (error) {
            console.error('Error deleting review:', error);
            return res.status(500).json({ error: 'Failed to delete review' });
        }
        res.json({ success: true, message: 'Review deleted successfully' });
    }
    catch (error) {
        console.error('Error in deleteReview:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
/**
 * Check if user has reviewed a product
 */
async function checkUserReview(req, res) {
    try {
        const user = req.user;
        if (!user) {
            return res.json({ hasReviewed: false });
        }
        const { productId } = req.params;
        const { data, error } = await supabase_1.supabase
            .from('reviews')
            .select('*')
            .eq('user_id', user.id)
            .eq('product_id', productId)
            .single();
        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
            console.error('Error checking user review:', error);
            return res.status(500).json({ error: 'Failed to check review status' });
        }
        res.json({
            hasReviewed: !!data,
            review: data || null
        });
    }
    catch (error) {
        console.error('Error in checkUserReview:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
// Admin: Get all reviews with filters
async function getAllReviews(req, res) {
    try {
        const { rating, productId } = req.query;
        const supabase = (0, db_1.getSupabaseClient)();
        let query = supabase
            .from('reviews')
            .select(`
        *,
        products (
          name,
          slug,
          image
        )
      `)
            .order('created_at', { ascending: false });
        if (rating) {
            query = query.eq('rating', parseInt(rating));
        }
        if (productId) {
            query = query.eq('product_id', productId);
        }
        const { data: reviews, error } = await query;
        if (error) {
            console.error('Error fetching all reviews:', error);
            return res.status(500).json({ error: 'Failed to fetch reviews' });
        }
        res.json(reviews || []);
    }
    catch (error) {
        console.error('Error in getAllReviews:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
// Admin: Delete any review
async function adminDeleteReview(req, res) {
    try {
        const reviewId = req.params.reviewId;
        const supabase = (0, db_1.getSupabaseClient)();
        const { error } = await supabase
            .from('reviews')
            .delete()
            .eq('id', reviewId);
        if (error) {
            console.error('Error deleting review:', error);
            return res.status(500).json({ error: 'Failed to delete review' });
        }
        res.json({ message: 'Review deleted successfully' });
    }
    catch (error) {
        console.error('Error in adminDeleteReview:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
// Admin: Get review statistics
async function getReviewStats(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get total reviews count
        const { count: totalReviews, error: countError } = await supabase
            .from('reviews')
            .select('*', { count: 'exact', head: true });
        if (countError) {
            console.error('Error counting reviews:', countError);
            return res.status(500).json({ error: 'Failed to count reviews' });
        }
        // Get average rating
        const { data: avgData, error: avgError } = await supabase
            .from('reviews')
            .select('rating');
        if (avgError) {
            console.error('Error calculating average:', avgError);
            return res.status(500).json({ error: 'Failed to calculate average' });
        }
        let averageRating = 0;
        if (avgData && avgData.length > 0) {
            const sum = avgData.reduce((acc, review) => acc + review.rating, 0);
            averageRating = sum / avgData.length;
        }
        // Get rating distribution
        const { data: ratingData, error: ratingError } = await supabase
            .from('reviews')
            .select('rating');
        if (ratingError) {
            console.error('Error fetching ratings:', ratingError);
            return res.status(500).json({ error: 'Failed to fetch ratings' });
        }
        const ratingDistribution = {
            5: 0,
            4: 0,
            3: 0,
            2: 0,
            1: 0
        };
        if (ratingData) {
            ratingData.forEach((review) => {
                ratingDistribution[review.rating]++;
            });
        }
        res.json({
            totalReviews: totalReviews || 0,
            averageRating: Math.round(averageRating * 10) / 10,
            ratingDistribution
        });
    }
    catch (error) {
        console.error('Error in getReviewStats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
