"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStats = getStats;
exports.getShopStats = getShopStats;
const db_1 = require("../utils/db");
async function getStats(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get counts from each table
        const [athleteResult, storyResult, eventResult, productResult, userResult,] = await Promise.all([
            supabase.from('athletes').select('*', { count: 'exact', head: true }),
            supabase.from('stories').select('*', { count: 'exact', head: true }),
            supabase.from('events').select('*', { count: 'exact', head: true }),
            supabase.from('products').select('*', { count: 'exact', head: true }),
            supabase.from('website_users').select('*', { count: 'exact', head: true }),
        ]);
        // Get total medals from athletes
        const { data: athletes } = await supabase
            .from('athletes')
            .select('gold_medals, silver_medals, bronze_medals');
        const medals = athletes?.reduce((acc, athlete) => ({
            gold: acc.gold + (athlete.gold_medals || 0),
            silver: acc.silver + (athlete.silver_medals || 0),
            bronze: acc.bronze + (athlete.bronze_medals || 0),
        }), { gold: 0, silver: 0, bronze: 0 }) || { gold: 0, silver: 0, bronze: 0 };
        const totalMedalCount = medals.gold + medals.silver + medals.bronze;
        // Calculate total views from stories
        const { data: stories } = await supabase
            .from('stories')
            .select('views');
        const totalStoryViews = stories?.reduce((sum, story) => sum + (story.views || 0), 0) || 0;
        res.json({
            athletes: athleteResult.count || 0,
            stories: storyResult.count || 0,
            events: eventResult.count || 0,
            products: productResult.count || 0,
            users: userResult.count || 0,
            medals: {
                total: totalMedalCount,
                gold: medals.gold,
                silver: medals.silver,
                bronze: medals.bronze,
            },
            storyViews: totalStoryViews,
        });
    }
    catch (err) {
        console.error('Error fetching stats:', err);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
}
// Get shop statistics for admin dashboard
async function getShopStats(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Get total orders count
        const { count: totalOrders, error: ordersError } = await supabase
            .from('orders')
            .select('*', { count: 'exact', head: true });
        if (ordersError) {
            console.error('Error counting orders:', ordersError);
        }
        // Get total revenue (paid orders only)
        const { data: paidOrders, error: revenueError } = await supabase
            .from('orders')
            .select('total')
            .eq('payment_status', 'paid');
        let totalRevenue = 0;
        if (!revenueError && paidOrders) {
            totalRevenue = paidOrders.reduce((sum, order) => sum + order.total, 0);
        }
        // Get pending orders count
        const { count: pendingOrders, error: pendingError } = await supabase
            .from('orders')
            .select('*', { count: 'exact', head: true })
            .eq('order_status', 'pending');
        if (pendingError) {
            console.error('Error counting pending orders:', pendingError);
        }
        // Get total reviews count
        const { count: totalReviews, error: reviewsError } = await supabase
            .from('reviews')
            .select('*', { count: 'exact', head: true });
        if (reviewsError) {
            console.error('Error counting reviews:', reviewsError);
        }
        // Get average rating
        const { data: reviewsData, error: avgError } = await supabase
            .from('reviews')
            .select('rating');
        let averageRating = 0;
        if (!avgError && reviewsData && reviewsData.length > 0) {
            const sum = reviewsData.reduce((acc, review) => acc + review.rating, 0);
            averageRating = Math.round((sum / reviewsData.length) * 10) / 10;
        }
        // Get total wishlist items count
        const { count: totalWishlistItems, error: wishlistError } = await supabase
            .from('wishlist')
            .select('*', { count: 'exact', head: true });
        if (wishlistError) {
            console.error('Error counting wishlist items:', wishlistError);
        }
        // Get recent orders (last 5)
        const { data: recentOrders, error: recentError } = await supabase
            .from('orders')
            .select('id, order_number, total, order_status, created_at')
            .order('created_at', { ascending: false })
            .limit(5);
        if (recentError) {
            console.error('Error fetching recent orders:', recentError);
        }
        res.json({
            orders: {
                total: totalOrders || 0,
                pending: pendingOrders || 0,
                revenue: totalRevenue
            },
            reviews: {
                total: totalReviews || 0,
                averageRating
            },
            wishlist: {
                totalItems: totalWishlistItems || 0
            },
            recentOrders: recentOrders || []
        });
    }
    catch (error) {
        console.error('Error in getShopStats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
