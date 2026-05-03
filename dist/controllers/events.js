"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listEvents = listEvents;
exports.getEvent = getEvent;
exports.createEvent = createEvent;
exports.updateEvent = updateEvent;
exports.deleteEvent = deleteEvent;
exports.registerForEvent = registerForEvent;
const db_1 = require("../utils/db");
// List all competitions/events (with filters)
async function listEvents(req, res) {
    try {
        const { type, featured, upcoming } = req.query;
        const supabase = (0, db_1.getSupabaseClient)();
        let query = supabase
            .from('competitions')
            .select('*')
            .eq('is_published', true);
        if (type) {
            query = query.eq('event_type', type);
        }
        if (featured === 'true') {
            query = query.eq('is_featured', true);
        }
        if (upcoming === 'true') {
            query = query.gte('date', new Date().toISOString().split('T')[0]);
        }
        const { data: events, error } = await query.order('date', { ascending: true });
        if (error)
            throw error;
        const competitionIds = (events || []).map((comp) => comp.id);
        let ongoingCompetitionIds = new Set();
        if (competitionIds.length > 0) {
            const { data: sessions } = await supabase
                .from('sessions')
                .select('competition_id, status')
                .in('competition_id', competitionIds);
            const normalizedLiveStatuses = new Set(['in-progress', 'in_progress', 'live', 'ongoing', 'active']);
            ongoingCompetitionIds = new Set((sessions || [])
                .filter((session) => normalizedLiveStatuses.has(String(session?.status || '').toLowerCase().trim()))
                .map((session) => session.competition_id));
        }
        // Transform to match frontend expected structure
        const transformed = (events || []).map(comp => ({
            ...comp,
            // Map competition fields to event-like structure for backwards compatibility
            start_date: comp.date,
            end_date: comp.end_date || comp.date,
            title: comp.name,
            slug: comp.slug || `competition-${comp.id}`,
            cover_image: comp.image_url,
            registration_start_date: comp.registration_start,
            registration_end_date: comp.registration_end,
            is_registration_open: comp.registration_open,
            has_ongoing_sessions: ongoingCompetitionIds.has(comp.id)
        }));
        return res.json(transformed);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get single competition/event by slug
async function getEvent(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        // Try to find by slug first, then by id
        let query = supabase.from('competitions').select('*');
        // Check if param looks like a UUID
        const param = req.params.slug;
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(param);
        if (isUUID) {
            query = query.eq('id', param);
        }
        else {
            query = query.eq('slug', param);
        }
        const { data: event, error } = await query.single();
        if (error || !event)
            return res.status(404).json({ message: 'Event not found' });
        const { data: sessions } = await supabase
            .from('sessions')
            .select('status')
            .eq('competition_id', event.id);
        const normalizedLiveStatuses = new Set(['in-progress', 'in_progress', 'live', 'ongoing', 'active']);
        const hasOngoingSessions = (sessions || []).some((session) => normalizedLiveStatuses.has(String(session?.status || '').toLowerCase().trim()));
        // Transform to match frontend expected structure
        const transformed = {
            ...event,
            start_date: event.date,
            end_date: event.end_date || event.date,
            title: event.name,
            slug: event.slug || `competition-${event.id}`,
            cover_image: event.image_url,
            registration_start_date: event.registration_start,
            registration_end_date: event.registration_end,
            is_registration_open: event.registration_open,
            has_ongoing_sessions: hasOngoingSessions
        };
        return res.json(transformed);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Create competition/event (admin only) - Note: Competitions should be created via WL-System
// This is kept for backwards compatibility but maps to competitions table
async function createEvent(req, res) {
    try {
        const eventData = req.body;
        // Auto-generate slug if not provided
        let slug = eventData.slug;
        if (!slug && (eventData.title || eventData.name)) {
            slug = (eventData.title || eventData.name)
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }
        // Convert to competitions table format
        const dbCompData = {
            name: eventData.title || eventData.name,
            slug: slug,
            description: eventData.description,
            event_type: eventData.eventType || 'meet',
            location: eventData.location,
            venue: eventData.venue,
            date: eventData.startDate || eventData.date,
            end_date: eventData.endDate,
            registration_start: eventData.registrationStartDate,
            registration_end: eventData.registrationEndDate || eventData.registrationDeadline,
            registration_open: eventData.registrationOpen !== undefined ? eventData.registrationOpen : true,
            preliminary_entry_start: eventData.preliminaryEntryStart,
            preliminary_entry_end: eventData.preliminaryEntryDeadline || eventData.preliminaryEntryEnd,
            preliminary_entry_open: false,
            final_entry_start: eventData.finalEntryStart,
            final_entry_end: eventData.finalEntryDeadline || eventData.finalEntryEnd,
            final_entry_open: false,
            status: eventData.eventStatus || 'upcoming',
            weight_categories: eventData.weightCategories,
            require_qualifying_total: eventData.requireQualifyingTotal || false,
            require_medical_clearance: eventData.requireMedicalClearance || false,
            cover_image: eventData.coverImage,
            organizer: eventData.organizer,
            contact_email: eventData.contactEmail,
            contact_phone: eventData.contactPhone,
            is_featured: eventData.isFeatured || false,
            is_published: eventData.isPublished !== undefined ? eventData.isPublished : true,
            max_participants: eventData.maxParticipants,
            current_participants: eventData.currentParticipants || 0,
            entry_fee: eventData.entryFee,
        };
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: competition, error } = await supabase
            .from('competitions')
            .insert([dbCompData])
            .select()
            .single();
        if (error) {
            if (error.code === '23505') { // Unique constraint violation
                return res.status(409).json({ message: 'Competition with this slug already exists' });
            }
            throw error;
        }
        // Transform response for backwards compatibility
        const transformed = {
            ...competition,
            title: competition.name,
            start_date: competition.date,
            registration_start_date: competition.registration_start,
            registration_end_date: competition.registration_end
        };
        return res.status(201).json(transformed);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Update competition/event (admin only)
async function updateEvent(req, res) {
    try {
        const updates = req.body;
        // Convert to competitions table format
        const dbUpdates = {};
        // Map event fields to competition fields
        if (updates.title)
            dbUpdates.name = updates.title;
        if (updates.name)
            dbUpdates.name = updates.name;
        if (updates.eventType)
            dbUpdates.event_type = updates.eventType;
        if (updates.startDate)
            dbUpdates.date = updates.startDate;
        if (updates.date)
            dbUpdates.date = updates.date;
        if (updates.endDate)
            dbUpdates.end_date = updates.endDate;
        if (updates.registrationStartDate)
            dbUpdates.registration_start = updates.registrationStartDate;
        if (updates.registrationEndDate)
            dbUpdates.registration_end = updates.registrationEndDate;
        if (updates.registrationDeadline)
            dbUpdates.registration_end = updates.registrationDeadline;
        if (updates.registrationOpen !== undefined)
            dbUpdates.registration_open = updates.registrationOpen;
        if (updates.preliminaryEntryStart)
            dbUpdates.preliminary_entry_start = updates.preliminaryEntryStart;
        if (updates.preliminaryEntryDeadline)
            dbUpdates.preliminary_entry_end = updates.preliminaryEntryDeadline;
        if (updates.preliminaryEntryEnd)
            dbUpdates.preliminary_entry_end = updates.preliminaryEntryEnd;
        if (updates.preliminaryEntryOpen !== undefined)
            dbUpdates.preliminary_entry_open = updates.preliminaryEntryOpen;
        if (updates.finalEntryStart)
            dbUpdates.final_entry_start = updates.finalEntryStart;
        if (updates.finalEntryDeadline)
            dbUpdates.final_entry_end = updates.finalEntryDeadline;
        if (updates.finalEntryEnd)
            dbUpdates.final_entry_end = updates.finalEntryEnd;
        if (updates.finalEntryOpen !== undefined)
            dbUpdates.final_entry_open = updates.finalEntryOpen;
        if (updates.eventStatus)
            dbUpdates.status = updates.eventStatus;
        if (updates.status)
            dbUpdates.status = updates.status;
        if (updates.weightCategories)
            dbUpdates.weight_categories = updates.weightCategories;
        if (updates.requireQualifyingTotal !== undefined)
            dbUpdates.require_qualifying_total = updates.requireQualifyingTotal;
        if (updates.requireMedicalClearance !== undefined)
            dbUpdates.require_medical_clearance = updates.requireMedicalClearance;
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
        // Copy over other common fields
        const otherFields = ['slug', 'description', 'location', 'venue', 'organizer'];
        otherFields.forEach(field => {
            if (updates[field] !== undefined) {
                dbUpdates[field] = updates[field];
            }
        });
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: competition, error } = await supabase
            .from('competitions')
            .update(dbUpdates)
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !competition)
            return res.status(404).json({ message: 'Competition not found' });
        // Transform response
        const transformed = {
            ...competition,
            title: competition.name,
            start_date: competition.date,
            registration_start_date: competition.registration_start,
            registration_end_date: competition.registration_end
        };
        return res.json(transformed);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Delete competition/event (admin only)
async function deleteEvent(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: competition, error } = await supabase
            .from('competitions')
            .delete()
            .eq('id', req.params.id)
            .select()
            .single();
        if (error || !competition)
            return res.status(404).json({ message: 'Competition not found' });
        return res.json({ message: 'Competition deleted successfully' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Register for competition (authenticated users) - Redirect to event registrations controller
async function registerForEvent(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: competition, error } = await supabase
            .from('competitions')
            .select('*')
            .eq('id', req.params.id)
            .single();
        if (error || !competition)
            return res.status(404).json({ message: 'Competition not found' });
        // Check if registration is open
        if (!competition.registration_open) {
            return res.status(400).json({ message: 'Registration is not open for this competition' });
        }
        // Check registration dates
        const now = new Date();
        if (competition.registration_end && new Date(competition.registration_end) < now) {
            return res.status(400).json({ message: 'Registration deadline has passed' });
        }
        // Check if competition is full
        if (competition.max_participants && competition.current_participants >= competition.max_participants) {
            return res.status(400).json({ message: 'Competition is full' });
        }
        // Increment participant count
        const { data: updated, error: updateError } = await supabase
            .from('competitions')
            .update({ current_participants: (competition.current_participants || 0) + 1 })
            .eq('id', req.params.id)
            .select()
            .single();
        if (updateError)
            throw updateError;
        return res.json({ message: 'Successfully registered for competition', competition: updated });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
