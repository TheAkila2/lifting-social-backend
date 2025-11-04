"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCoach = exports.updateCoach = exports.createCoach = exports.getCoach = exports.listCoaches = void 0;
const coach_1 = __importDefault(require("../models/coach"));
// List all coaches
const listCoaches = async (req, res) => {
    try {
        const coaches = await coach_1.default.find().sort({ featured: -1, createdAt: -1 });
        res.json(coaches);
    }
    catch (error) {
        console.error('Error fetching coaches:', error);
        res.status(500).json({ message: 'Failed to fetch coaches' });
    }
};
exports.listCoaches = listCoaches;
// Get a single coach by ID
const getCoach = async (req, res) => {
    try {
        const coach = await coach_1.default.findById(req.params.id);
        if (!coach) {
            return res.status(404).json({ message: 'Coach not found' });
        }
        res.json(coach);
    }
    catch (error) {
        console.error('Error fetching coach:', error);
        res.status(500).json({ message: 'Failed to fetch coach' });
    }
};
exports.getCoach = getCoach;
// Create a new coach (admin only)
const createCoach = async (req, res) => {
    try {
        const { name, title, bio, specializations, certifications, experience, availability, email, phone, image, featured, championsCount } = req.body;
        // Validation
        if (!name || !title || !bio || !email || !phone || !availability || experience === undefined) {
            return res.status(400).json({ message: 'Missing required fields' });
        }
        const coach = new coach_1.default({
            name,
            title,
            bio,
            specializations: specializations || [],
            certifications: certifications || [],
            experience,
            availability,
            email,
            phone,
            image: image || '',
            featured: featured || false,
            championsCount: championsCount || 0
        });
        await coach.save();
        res.status(201).json(coach);
    }
    catch (error) {
        console.error('Error creating coach:', error);
        res.status(500).json({ message: 'Failed to create coach' });
    }
};
exports.createCoach = createCoach;
// Update a coach (admin only)
const updateCoach = async (req, res) => {
    try {
        const { name, title, bio, specializations, certifications, experience, availability, email, phone, image, featured, championsCount } = req.body;
        const coach = await coach_1.default.findById(req.params.id);
        if (!coach) {
            return res.status(404).json({ message: 'Coach not found' });
        }
        // Update fields
        if (name !== undefined)
            coach.name = name;
        if (title !== undefined)
            coach.title = title;
        if (bio !== undefined)
            coach.bio = bio;
        if (specializations !== undefined)
            coach.specializations = specializations;
        if (certifications !== undefined)
            coach.certifications = certifications;
        if (experience !== undefined)
            coach.experience = experience;
        if (availability !== undefined)
            coach.availability = availability;
        if (email !== undefined)
            coach.email = email;
        if (phone !== undefined)
            coach.phone = phone;
        if (image !== undefined)
            coach.image = image;
        if (featured !== undefined)
            coach.featured = featured;
        if (championsCount !== undefined)
            coach.championsCount = championsCount;
        await coach.save();
        res.json(coach);
    }
    catch (error) {
        console.error('Error updating coach:', error);
        res.status(500).json({ message: 'Failed to update coach' });
    }
};
exports.updateCoach = updateCoach;
// Delete a coach (admin only)
const deleteCoach = async (req, res) => {
    try {
        const coach = await coach_1.default.findById(req.params.id);
        if (!coach) {
            return res.status(404).json({ message: 'Coach not found' });
        }
        await coach_1.default.findByIdAndDelete(req.params.id);
        res.json({ message: 'Coach deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting coach:', error);
        res.status(500).json({ message: 'Failed to delete coach' });
    }
};
exports.deleteCoach = deleteCoach;
