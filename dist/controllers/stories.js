"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listStories = listStories;
exports.getStory = getStory;
exports.createStory = createStory;
exports.updateStory = updateStory;
exports.deleteStory = deleteStory;
const story_1 = require("../models/story");
async function listStories(req, res) {
    try {
        const stories = await story_1.Story.find().sort({ featured: -1, publishedAt: -1 }).limit(50);
        return res.json(stories);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getStory(req, res) {
    try {
        const { slug } = req.params;
        const story = await story_1.Story.findOne({ slug });
        if (!story)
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
        const { title, slug, excerpt, content, author, coverImage, category, readTime, featured, videoId } = req.body;
        if (!title || !slug || !excerpt) {
            return res.status(400).json({ message: 'Title, slug, and excerpt are required' });
        }
        // Check if slug already exists
        const existing = await story_1.Story.findOne({ slug });
        if (existing) {
            return res.status(400).json({ message: 'Story with this slug already exists' });
        }
        const story = await story_1.Story.create({
            title,
            slug,
            excerpt,
            content,
            author,
            coverImage,
            category,
            readTime,
            featured: featured || false,
            videoId,
            views: 0,
        });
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
        const story = await story_1.Story.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
        if (!story) {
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
        const story = await story_1.Story.findByIdAndDelete(id);
        if (!story) {
            return res.status(404).json({ message: 'Story not found' });
        }
        return res.json({ message: 'Story deleted successfully' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
