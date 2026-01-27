"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCoach = exports.updateCoach = exports.createCoach = exports.getCoach = exports.listCoaches = void 0;
const db_1 = require("../utils/db");
// List all coaches
const listCoaches = async (req, res) => {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: coaches, error } = await supabase
            .from('coaches')
            .select('*')
            .order('featured', { ascending: false })
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        res.json(coaches || []);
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
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: coach, error } = await supabase
            .from('coaches')
            .select('*')
            .eq('id', req.params.id)
            .single();
        if (error || !coach) {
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
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: coach, error } = await supabase
            .from('coaches')
            .insert([{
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
                champions_count: championsCount || 0
            }])
            .select()
            .single();
        if (error) {
            console.error('Create coach error:', error);
            return res.status(500).json({ message: 'Failed to create coach' });
        }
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
        const updateData = {};
        if (name !== undefined)
            updateData.name = name;
        if (title !== undefined)
            updateData.title = title;
        if (bio !== undefined)
            updateData.bio = bio;
        if (specializations !== undefined)
            updateData.specializations = specializations;
        if (certifications !== undefined)
            updateData.certifications = certifications;
        if (experience !== undefined)
            updateData.experience = experience;
        if (availability !== undefined)
            updateData.availability = availability;
        if (email !== undefined)
            updateData.email = email;
        if (phone !== undefined)
            updateData.phone = phone;
        if (image !== undefined)
            updateData.image = image;
        if (featured !== undefined)
            updateData.featured = featured;
        if (championsCount !== undefined)
            updateData.champions_count = championsCount;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: coach, error } = await supabase
            .from('coaches')
            .update(updateData)
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !coach) {
            return res.status(404).json({ message: 'Coach not found' });
        }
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
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: coach, error } = await supabase
            .from('coaches')
            .delete()
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !coach) {
            return res.status(404).json({ message: 'Coach not found' });
        }
        res.json({ message: 'Coach deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting coach:', error);
        res.status(500).json({ message: 'Failed to delete coach' });
    }
};
exports.deleteCoach = deleteCoach;
