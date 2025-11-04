"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAthletes = listAthletes;
exports.getAthlete = getAthlete;
exports.createAthlete = createAthlete;
exports.updateAthlete = updateAthlete;
exports.deleteAthlete = deleteAthlete;
const athlete_1 = require("../models/athlete");
async function listAthletes(req, res) {
    try {
        const athletes = await athlete_1.Athlete.find().sort({ featured: -1 }).limit(100);
        return res.json(athletes);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function getAthlete(req, res) {
    try {
        const { slug } = req.params;
        const athlete = await athlete_1.Athlete.findOne({ slug });
        if (!athlete)
            return res.status(404).json({ message: 'Not found' });
        return res.json(athlete);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function createAthlete(req, res) {
    try {
        const { name, slug, bio, image, category, gender, snatch, cleanAndJerk, total, achievements, medals, featured, socialMedia } = req.body;
        if (!name || !slug || !category) {
            return res.status(400).json({ message: 'Name, slug, and category are required' });
        }
        // Check if slug already exists
        const existing = await athlete_1.Athlete.findOne({ slug });
        if (existing) {
            return res.status(400).json({ message: 'Athlete with this slug already exists' });
        }
        const athlete = await athlete_1.Athlete.create({
            name,
            slug,
            bio,
            image,
            category,
            gender,
            snatch,
            cleanAndJerk,
            total,
            achievements,
            medals,
            featured: featured || false,
            socialMedia,
        });
        return res.status(201).json(athlete);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function updateAthlete(req, res) {
    try {
        const { id } = req.params;
        const updates = req.body;
        const athlete = await athlete_1.Athlete.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
        if (!athlete) {
            return res.status(404).json({ message: 'Athlete not found' });
        }
        return res.json(athlete);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function deleteAthlete(req, res) {
    try {
        const { id } = req.params;
        const athlete = await athlete_1.Athlete.findByIdAndDelete(id);
        if (!athlete) {
            return res.status(404).json({ message: 'Athlete not found' });
        }
        return res.json({ message: 'Athlete deleted successfully' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
