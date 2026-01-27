"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listEvents = listEvents;
exports.getEvent = getEvent;
exports.createEvent = createEvent;
exports.updateEvent = updateEvent;
exports.deleteEvent = deleteEvent;
exports.registerForEvent = registerForEvent;
const db_1 = require("../utils/db");
// List all events (with filters)
async function listEvents(req, res) {
    try {
        const { type, featured, upcoming } = req.query;
        const supabase = (0, db_1.getSupabaseClient)();
        let query = supabase
            .from('events')
            .select('*')
            .eq('is_published', true);
        if (type) {
            query = query.eq('event_type', type);
        }
        if (featured === 'true') {
            query = query.eq('is_featured', true);
        }
        if (upcoming === 'true') {
            query = query.gte('start_date', new Date().toISOString());
        }
        const { data: events, error } = await query.order('start_date', { ascending: true });
        if (error)
            throw error;
        return res.json(events || []);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get single event by slug
async function getEvent(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: event, error } = await supabase
            .from('events')
            .select('*')
            .eq('slug', req.params.slug)
            .single();
        if (error || !event)
            return res.status(404).json({ message: 'Event not found' });
        return res.json(event);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Create event (admin only)
async function createEvent(req, res) {
    try {
        const eventData = req.body;
        // Auto-generate slug if not provided
        if (!eventData.slug && eventData.title) {
            eventData.slug = eventData.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
        // Convert camelCase to snake_case
        const dbEventData = {
            title: eventData.title,
            slug: eventData.slug,
            description: eventData.description,
            event_type: eventData.eventType || 'meet',
            location: eventData.location,
            venue: eventData.venue,
            start_date: eventData.startDate,
            end_date: eventData.endDate,
            registration_deadline: eventData.registrationDeadline,
            registration_link: eventData.registrationLink,
            cover_image: eventData.coverImage,
            organizer: eventData.organizer,
            contact_email: eventData.contactEmail,
            contact_phone: eventData.contactPhone,
            is_featured: eventData.isFeatured || false,
            is_published: eventData.isPublished !== undefined ? eventData.isPublished : true,
            max_participants: eventData.maxParticipants,
            current_participants: eventData.currentParticipants || 0,
            entry_fee: eventData.entryFee,
            categories: eventData.categories,
            rules: eventData.rules,
            schedule: eventData.schedule,
        };
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: event, error } = await supabase
            .from('events')
            .insert([dbEventData])
            .select()
            .single();
        if (error) {
            if (error.code === '23505') { // Unique constraint violation
                return res.status(409).json({ message: 'Event with this slug already exists' });
            }
            throw error;
        }
        return res.status(201).json(event);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Update event (admin only)
async function updateEvent(req, res) {
    try {
        const updates = req.body;
        // Convert camelCase to snake_case for database columns
        const dbUpdates = {};
        if (updates.eventType)
            dbUpdates.event_type = updates.eventType;
        if (updates.startDate)
            dbUpdates.start_date = updates.startDate;
        if (updates.endDate)
            dbUpdates.end_date = updates.endDate;
        if (updates.registrationDeadline)
            dbUpdates.registration_deadline = updates.registrationDeadline;
        if (updates.registrationLink)
            dbUpdates.registration_link = updates.registrationLink;
        if (updates.coverImage)
            dbUpdates.cover_image = updates.coverImage;
        if (updates.contactEmail)
            dbUpdates.contact_email = updates.contactEmail;
        if (updates.contactPhone)
            dbUpdates.contact_phone = updates.contactPhone;
        if (updates.isFeatured !== undefined)
            dbUpdates.is_featured = updates.isFeatured;
        if (updates.isPublished !== undefined)
            dbUpdates.is_published = updates.isPublished;
        if (updates.maxParticipants)
            dbUpdates.max_participants = updates.maxParticipants;
        if (updates.currentParticipants !== undefined)
            dbUpdates.current_participants = updates.currentParticipants;
        if (updates.entryFee)
            dbUpdates.entry_fee = updates.entryFee;
        // Copy over other fields
        const otherFields = ['title', 'slug', 'description', 'location', 'venue', 'organizer', 'categories', 'rules', 'schedule'];
        otherFields.forEach(field => {
            if (updates[field] !== undefined) {
                dbUpdates[field] = updates[field];
            }
        });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: event, error } = await supabase
            .from('events')
            .update(dbUpdates)
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !event)
            return res.status(404).json({ message: 'Event not found' });
        return res.json(event);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Delete event (admin only)
async function deleteEvent(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: event, error } = await supabase
            .from('events')
            .delete()
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !event)
            return res.status(404).json({ message: 'Event not found' });
        return res.json({ message: 'Event deleted successfully' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Register for event (authenticated users)
async function registerForEvent(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: event, error } = await supabase
            .from('events')
            .select('*')
            .eq('id', req.params.id)
            .single();
        if (error || !event)
            return res.status(404).json({ message: 'Event not found' });
        // Check if registration is still open
        if (event.registration_deadline && new Date() > new Date(event.registration_deadline)) {
            return res.status(400).json({ message: 'Registration deadline has passed' });
        }
        // Check if event is full
        if (event.max_participants && event.current_participants >= event.max_participants) {
            return res.status(400).json({ message: 'Event is full' });
        }
        // Increment participant count
        const { data: updatedEvent, error: updateError } = await supabase
            .from('events')
            .update({ current_participants: (event.current_participants || 0) + 1 })
            .eq('id', req.params.id)
            .select()
            .single();
        if (updateError)
            throw updateError;
        return res.json({ message: 'Successfully registered for event', event: updatedEvent });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
