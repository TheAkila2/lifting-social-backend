"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listStories = listStories;
exports.getStory = getStory;
exports.createStory = createStory;
exports.updateStory = updateStory;
exports.deleteStory = deleteStory;
const db_1 = require("../utils/db");
async function listStories(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: stories, error } = await supabase
            .from('stories')
            .select('*')
            .order('featured', { ascending: false })
            .order('published_at', { ascending: false })
            .limit(50);
        if (error)
            throw error;
        return res.json(stories || []);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getStory(req, res) {
    try {
        const { slug } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: story, error } = await supabase
            .from('stories')
            .select('*')
            .eq('slug', slug)
            .single();
        if (error || !story)
            return res.status(404).json({ message: 'Not found' });
        return res.json(story);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function createStory(req, res) {
    try {
        const { title, slug, excerpt, content, author, coverImage, image, category, categoryColor, tags, readTime, videoId, featured } = req.body;
        if (!title || !slug || !excerpt) {
            return res.status(400).json({ message: 'Title, slug, and excerpt are required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if slug already exists
        const { data: existing } = await supabase
            .from('stories')
            .select('id')
            .eq('slug', slug)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'Story with this slug already exists' });
        }
        const { data: story, error } = await supabase
            .from('stories')
            .insert([{
                title,
                slug,
                excerpt,
                content,
                author,
                cover_image: coverImage,
                image,
                category,
                category_color: categoryColor,
                tags,
                read_time: readTime,
                video_id: videoId,
                featured: featured || false,
                views: 0,
            }])
            .select()
            .single();
        if (error) {
            console.error('Create story error:', error);
            return res.status(500).json({ message: 'Failed to create story' });
        }
        return res.status(201).json(story);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function updateStory(req, res) {
    try {
        const { id } = req.params;
        const updates = req.body;
        // Convert camelCase to snake_case for database columns
        const dbUpdates = {};
        if (updates.coverImage)
            dbUpdates.cover_image = updates.coverImage;
        if (updates.categoryColor)
            dbUpdates.category_color = updates.categoryColor;
        if (updates.readTime)
            dbUpdates.read_time = updates.readTime;
        if (updates.videoId)
            dbUpdates.video_id = updates.videoId;
        if (updates.publishedAt)
            dbUpdates.published_at = updates.publishedAt;
        // Copy over other fields
        Object.keys(updates).forEach(key => {
            if (!['coverImage', 'categoryColor', 'readTime', 'videoId', 'publishedAt'].includes(key)) {
                dbUpdates[key] = updates[key];
            }
        });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: story, error } = await supabase
            .from('stories')
            .update(dbUpdates)
            .eq('id', id)
            .select()
            .single();
        if (error || !story) {
            return res.status(404).json({ message: 'Story not found' });
        }
        return res.json(story);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function deleteStory(req, res) {
    try {
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: story, error } = await supabase
            .from('stories')
            .delete()
            .eq('id', id)
            .select()
            .single();
        if (error || !story) {
            return res.status(404).json({ message: 'Story not found' });
        }
        return res.json({ message: 'Story deleted successfully' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
