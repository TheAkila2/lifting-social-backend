"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStats = getStats;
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
