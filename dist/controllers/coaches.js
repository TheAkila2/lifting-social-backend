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
        const key = req.params.id;
        // UUIDs are 36 chars with dashes — treat anything else as a slug.
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
        const column = isUuid ? 'id' : 'slug';
        const { data: coach, error } = await supabase
            .from('coaches')
            .select('*')
            .eq(column, key)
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
        const { name, title, bio, specializations, certifications, competitiveAchievements, coachingAchievements, experience, availability, email, phone, image, featured, championsCount } = req.body;
        // Validation — name, title and phone are required; email is optional.
        if (!name || !title || !phone) {
            return res.status(400).json({ message: 'Name, title and phone are required' });
        }
        const insertData = {
            name,
            title,
            bio: bio || '',
            specializations: specializations || [],
            certifications: certifications || [],
            experience: experience ?? 0,
            availability: availability || '',
            email: email || '',
            phone,
            image: image || '',
            featured: featured || false,
            champions_count: championsCount || 0
        };
        // Only include the new achievement columns if they have items, so that
        // creating coaches still works on databases where the migration that adds
        // these columns hasn't been run yet.
        if (Array.isArray(competitiveAchievements) && competitiveAchievements.length > 0) {
            insertData.competitive_achievements = competitiveAchievements;
        }
        if (Array.isArray(coachingAchievements) && coachingAchievements.length > 0) {
            insertData.coaching_achievements = coachingAchievements;
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: coach, error } = await supabase
            .from('coaches')
            .insert([insertData])
            .select()
            .single();
        if (error) {
            console.error('Create coach error:', error);
            return res.status(500).json({ message: error.message || 'Failed to create coach' });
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
        const { name, title, bio, specializations, certifications, competitiveAchievements, coachingAchievements, experience, availability, email, phone, image, featured, championsCount } = req.body;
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
        if (competitiveAchievements !== undefined)
            updateData.competitive_achievements = competitiveAchievements;
        if (coachingAchievements !== undefined)
            updateData.coaching_achievements = coachingAchievements;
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
