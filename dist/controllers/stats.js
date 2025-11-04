"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStats = getStats;
const athlete_1 = require("../models/athlete");
const story_1 = require("../models/story");
const event_1 = require("../models/event");
const product_1 = require("../models/product");
const user_1 = require("../models/user");
async function getStats(req, res) {
    try {
        // Get counts from each collection
        const [athleteCount, storyCount, eventCount, productCount, userCount, totalMedals,] = await Promise.all([
            athlete_1.Athlete.countDocuments(),
            story_1.Story.countDocuments(),
            event_1.Event.countDocuments(),
            product_1.Product.countDocuments(),
            user_1.User.countDocuments(),
            // Calculate total medals from athletes
            athlete_1.Athlete.aggregate([
                {
                    $group: {
                        _id: null,
                        gold: { $sum: '$medals.gold' },
                        silver: { $sum: '$medals.silver' },
                        bronze: { $sum: '$medals.bronze' },
                    },
                },
            ]),
        ]);
        const medals = totalMedals[0] || { gold: 0, silver: 0, bronze: 0 };
        const totalMedalCount = medals.gold + medals.silver + medals.bronze;
        // Calculate total views from stories
        const storyViews = await story_1.Story.aggregate([
            {
                $group: {
                    _id: null,
                    totalViews: { $sum: '$views' },
                },
            },
        ]);
        const totalStoryViews = storyViews[0]?.totalViews || 0;
        res.json({
            athletes: athleteCount,
            stories: storyCount,
            events: eventCount,
            products: productCount,
            users: userCount,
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
