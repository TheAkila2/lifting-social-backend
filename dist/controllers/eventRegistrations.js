"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEIGHT_CATEGORIES = void 0;
exports.getMyRegistrations = getMyRegistrations;
exports.getRegistration = getRegistration;
exports.registerForEvent = registerForEvent;
exports.checkEventRegistration = checkEventRegistration;
exports.submitPreliminaryEntry = submitPreliminaryEntry;
exports.submitFinalEntry = submitFinalEntry;
exports.payEntryFee = payEntryFee;
exports.withdrawFromEvent = withdrawFromEvent;
exports.getEventRegistrations = getEventRegistrations;
exports.updateRegistrationStatus = updateRegistrationStatus;
exports.bulkApprovePreliminary = bulkApprovePreliminary;
exports.bulkApproveFinal = bulkApproveFinal;
exports.assignLotNumbers = assignLotNumbers;
exports.getEventRegistrationStats = getEventRegistrationStats;
exports.getFinalEntries = getFinalEntries;
exports.getPreliminaryEntries = getPreliminaryEntries;
const db_1 = require("../utils/db");
// Weight categories for IWF standards (2024)
exports.WEIGHT_CATEGORIES = {
    male: ['55', '61', '67', '73', '81', '89', '96', '102', '109', '+109'],
    female: ['45', '49', '55', '59', '64', '71', '76', '81', '87', '+87']
};
// Get user's event registrations
async function getMyRegistrations(req, res) {
    try {
        const userId = req.user.id;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: registrations, error } = await supabase
            .from('event_registrations')
            .select(`
        *,
        competition:competitions (
          id, name, slug, date, end_date, location, venue, cover_image,
          status, entry_fee, registration_start, registration_end,
          preliminary_entry_open, preliminary_entry_start, preliminary_entry_end,
          final_entry_open, final_entry_start, final_entry_end,
          is_published
        ),
        session:sessions (id, name, session_number, start_time)
      `)
            .eq('user_id', userId)
            .order('registered_at', { ascending: false });
        if (error)
            throw error;
        return res.json(registrations || []);
    }
    catch (err) {
        console.error('Error fetching registrations:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get single registration
async function getRegistration(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: registration, error } = await supabase
            .from('event_registrations')
            .select(`
        *,
        competition:competitions (*),
        session:sessions (*)
      `)
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        if (error || !registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        return res.json(registration);
    }
    catch (err) {
        console.error('Error fetching registration:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Register for a competition
async function registerForEvent(req, res) {
    try {
        const userId = req.user.id;
        const { competitionId, weightCategory, gender, clubName, federationId, coachName, coachPhone, coachEmail, athleteNotes, dateOfBirth, nationality } = req.body;
        // Support both eventId (legacy) and competitionId
        const compId = competitionId || req.body.eventId;
        if (!compId) {
            return res.status(400).json({ message: 'Competition ID is required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if competition exists and registration is open
        const { data: competition, error: compError } = await supabase
            .from('competitions')
            .select('*')
            .eq('id', compId)
            .single();
        if (compError || !competition) {
            return res.status(404).json({ message: 'Competition not found' });
        }
        // Check if registration is open
        if (!competition.registration_open) {
            return res.status(400).json({ message: 'Registration is not open for this competition' });
        }
        // Check registration dates
        const now = new Date();
        if (competition.registration_start && new Date(competition.registration_start) > now) {
            return res.status(400).json({ message: 'Registration has not started yet' });
        }
        if (competition.registration_end && new Date(competition.registration_end) < now) {
            return res.status(400).json({ message: 'Registration deadline has passed' });
        }
        // Check if already registered
        const { data: existing } = await supabase
            .from('event_registrations')
            .select('id')
            .eq('user_id', userId)
            .eq('competition_id', compId)
            .single();
        if (existing) {
            return res.status(400).json({ message: 'You are already registered for this competition' });
        }
        // Check max participants
        if (competition.max_participants) {
            const { count } = await supabase
                .from('event_registrations')
                .select('*', { count: 'exact', head: true })
                .eq('competition_id', compId)
                .not('status', 'in', '("withdrawn","disqualified")');
            if (count && count >= competition.max_participants) {
                return res.status(400).json({ message: 'Competition is at full capacity' });
            }
        }
        // Create registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .insert([{
                user_id: userId,
                competition_id: compId,
                status: 'registered',
                weight_category: weightCategory,
                gender,
                date_of_birth: dateOfBirth,
                nationality,
                club_name: clubName,
                federation_id: federationId,
                coach_name: coachName,
                coach_phone: coachPhone,
                coach_email: coachEmail,
                athlete_notes: athleteNotes,
                registered_at: new Date().toISOString()
            }])
            .select()
            .single();
        if (regError) {
            console.error('Registration error:', regError);
            return res.status(500).json({ message: 'Failed to register' });
        }
        // Update competition participant count
        await supabase
            .from('competitions')
            .update({ current_participants: (competition.current_participants || 0) + 1 })
            .eq('id', compId);
        return res.status(201).json(registration);
    }
    catch (err) {
        console.error('Error registering:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Check if user is registered for a competition
async function checkEventRegistration(req, res) {
    try {
        const userId = req.user.id;
        const { eventId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        // Check both competition_id and event_id for compatibility
        const { data: registration, error } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('user_id', userId)
            .eq('competition_id', eventId)
            .single();
        if (error || !registration) {
            return res.json({ registered: false });
        }
        return res.json({
            registered: true,
            registration
        });
    }
    catch (err) {
        console.error('Error checking registration:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Submit preliminary entry
async function submitPreliminaryEntry(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { weightCategory, entryTotal, bestSnatch, bestCleanJerk, clubName, federationId, coachName, coachPhone, coachEmail } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Get registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('*, competition:competitions(*)')
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        if (regError || !registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        // Check if preliminary entries are open
        const competition = registration.competition;
        const now = new Date();
        if (!competition.preliminary_entry_open) {
            return res.status(400).json({ message: 'Preliminary entries are not open' });
        }
        if (competition.preliminary_entry_start && new Date(competition.preliminary_entry_start) > now) {
            return res.status(400).json({ message: 'Preliminary entries have not opened yet' });
        }
        if (competition.preliminary_entry_end && new Date(competition.preliminary_entry_end) < now) {
            return res.status(400).json({ message: 'Preliminary entry deadline has passed' });
        }
        // Validate status
        if (!['registered', 'preliminary_pending'].includes(registration.status)) {
            return res.status(400).json({ message: 'Cannot submit preliminary entry at this stage' });
        }
        // Update registration
        const { data: updated, error: updateError } = await supabase
            .from('event_registrations')
            .update({
            status: 'preliminary_pending',
            weight_category: weightCategory,
            entry_total: entryTotal,
            best_snatch: bestSnatch,
            best_clean_jerk: bestCleanJerk,
            club_name: clubName,
            federation_id: federationId,
            coach_name: coachName,
            coach_phone: coachPhone,
            coach_email: coachEmail,
            preliminary_submitted_at: new Date().toISOString()
        })
            .eq('id', id)
            .select()
            .single();
        if (updateError) {
            return res.status(500).json({ message: 'Failed to submit preliminary entry' });
        }
        return res.json(updated);
    }
    catch (err) {
        console.error('Error submitting preliminary:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Submit final entry
async function submitFinalEntry(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { confirmedWeightCategory, snatchOpener, cnjOpener, medicalClearance } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Get registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('*, competition:competitions(*)')
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        if (regError || !registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        // Check if final entries are open
        const competition = registration.competition;
        const now = new Date();
        if (!competition.final_entry_open) {
            return res.status(400).json({ message: 'Final entries are not open' });
        }
        if (competition.final_entry_start && new Date(competition.final_entry_start) > now) {
            return res.status(400).json({ message: 'Final entries have not opened yet' });
        }
        if (competition.final_entry_end && new Date(competition.final_entry_end) < now) {
            return res.status(400).json({ message: 'Final entry deadline has passed' });
        }
        // Validate status - must have approved preliminary
        if (!['preliminary_approved', 'final_pending'].includes(registration.status)) {
            return res.status(400).json({ message: 'Preliminary entry must be approved first' });
        }
        // Check medical clearance if required
        if (competition.require_medical_clearance && !medicalClearance) {
            return res.status(400).json({ message: 'Medical clearance is required' });
        }
        // Update registration
        const { data: updated, error: updateError } = await supabase
            .from('event_registrations')
            .update({
            status: 'final_pending',
            confirmed_weight_category: confirmedWeightCategory || registration.weight_category,
            snatch_opener: snatchOpener,
            cnj_opener: cnjOpener,
            medical_clearance: medicalClearance,
            final_submitted_at: new Date().toISOString()
        })
            .eq('id', id)
            .select()
            .single();
        if (updateError) {
            return res.status(500).json({ message: 'Failed to submit final entry' });
        }
        return res.json(updated);
    }
    catch (err) {
        console.error('Error submitting final entry:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Pay entry fee
async function payEntryFee(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { paymentId, paymentAmount } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Get registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('*, competition:competitions(*)')
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        if (regError || !registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        // Validate status
        if (!['final_approved', 'payment_pending'].includes(registration.status)) {
            return res.status(400).json({ message: 'Final entry must be approved before payment' });
        }
        // Update payment status
        const { data: updated, error: updateError } = await supabase
            .from('event_registrations')
            .update({
            status: 'confirmed',
            payment_status: 'paid',
            payment_id: paymentId,
            payment_amount: paymentAmount || registration.competition.entry_fee,
            payment_date: new Date().toISOString(),
            confirmed_at: new Date().toISOString()
        })
            .eq('id', id)
            .select()
            .single();
        if (updateError) {
            return res.status(500).json({ message: 'Failed to process payment' });
        }
        return res.json(updated);
    }
    catch (err) {
        console.error('Error processing payment:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Withdraw from competition
async function withdrawFromEvent(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { reason } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Get registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('*, competition:competitions(*)')
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        if (regError || !registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        // Can't withdraw if already withdrawn or completed
        if (['withdrawn', 'disqualified'].includes(registration.status)) {
            return res.status(400).json({ message: 'Already withdrawn from competition' });
        }
        // Update status
        const { data: updated, error: updateError } = await supabase
            .from('event_registrations')
            .update({
            status: 'withdrawn',
            athlete_notes: reason ? `Withdrawal reason: ${reason}` : registration.athlete_notes
        })
            .eq('id', id)
            .select()
            .single();
        if (updateError) {
            return res.status(500).json({ message: 'Failed to withdraw' });
        }
        // Update competition participant count
        await supabase
            .from('competitions')
            .update({ current_participants: Math.max(0, (registration.competition.current_participants || 1) - 1) })
            .eq('id', registration.competition_id);
        return res.json({ message: 'Successfully withdrawn from competition', registration: updated });
    }
    catch (err) {
        console.error('Error withdrawing:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// ===== ADMIN FUNCTIONS =====
// Get all registrations for a competition (admin)
async function getEventRegistrations(req, res) {
    try {
        const { eventId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: registrations, error } = await supabase
            .from('event_registrations')
            .select(`
        *,
        user:website_users (id, full_name, email)
      `)
            .eq('competition_id', eventId)
            .order('registered_at', { ascending: true });
        if (error)
            throw error;
        return res.json(registrations || []);
    }
    catch (err) {
        console.error('Error fetching event registrations:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Update registration status (admin)
async function updateRegistrationStatus(req, res) {
    try {
        const { id } = req.params;
        const { status, adminNotes, lotNumber, sessionNumber, groupNumber } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        const updates = { status };
        if (adminNotes)
            updates.admin_notes = adminNotes;
        if (lotNumber)
            updates.lot_number = lotNumber;
        if (sessionNumber)
            updates.session_number = sessionNumber;
        if (groupNumber)
            updates.group_number = groupNumber;
        // Set confirmed_at when confirming
        if (status === 'confirmed') {
            updates.confirmed_at = new Date().toISOString();
        }
        const { data: updated, error } = await supabase
            .from('event_registrations')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error || !updated) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        return res.json(updated);
    }
    catch (err) {
        console.error('Error updating registration:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Bulk approve preliminary entries (admin)
async function bulkApprovePreliminary(req, res) {
    try {
        const { registrationIds } = req.body;
        if (!registrationIds || !Array.isArray(registrationIds)) {
            return res.status(400).json({ message: 'Registration IDs required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('event_registrations')
            .update({ status: 'preliminary_approved' })
            .in('id', registrationIds)
            .eq('status', 'preliminary_pending')
            .select();
        if (error)
            throw error;
        return res.json({ message: `Approved ${data?.length || 0} entries`, registrations: data });
    }
    catch (err) {
        console.error('Error bulk approving:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Bulk approve final entries (admin)
async function bulkApproveFinal(req, res) {
    try {
        const { registrationIds } = req.body;
        if (!registrationIds || !Array.isArray(registrationIds)) {
            return res.status(400).json({ message: 'Registration IDs required' });
        }
        const supabase = (0, db_1.getSupabaseClient)();
        const { data, error } = await supabase
            .from('event_registrations')
            .update({ status: 'final_approved' })
            .in('id', registrationIds)
            .eq('status', 'final_pending')
            .select();
        if (error)
            throw error;
        return res.json({ message: `Approved ${data?.length || 0} entries`, registrations: data });
    }
    catch (err) {
        console.error('Error bulk approving:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Assign lot numbers (admin)
async function assignLotNumbers(req, res) {
    try {
        const { eventId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        // Get all confirmed registrations
        const { data: registrations, error: fetchError } = await supabase
            .from('event_registrations')
            .select('id')
            .eq('competition_id', eventId)
            .in('status', ['final_approved', 'confirmed']);
        if (fetchError)
            throw fetchError;
        if (!registrations || registrations.length === 0) {
            return res.status(400).json({ message: 'No eligible registrations found' });
        }
        // Shuffle and assign lot numbers
        const shuffled = registrations.sort(() => Math.random() - 0.5);
        for (let i = 0; i < shuffled.length; i++) {
            await supabase
                .from('event_registrations')
                .update({ lot_number: i + 1 })
                .eq('id', shuffled[i].id);
        }
        return res.json({ message: `Assigned lot numbers to ${shuffled.length} athletes` });
    }
    catch (err) {
        console.error('Error assigning lot numbers:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get registration stats for competition (admin)
async function getEventRegistrationStats(req, res) {
    try {
        const { eventId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: registrations, error } = await supabase
            .from('event_registrations')
            .select('status, weight_category, gender, payment_status')
            .eq('competition_id', eventId);
        if (error)
            throw error;
        const stats = {
            total: registrations?.length || 0,
            byStatus: {},
            byCategory: {},
            byGender: { male: 0, female: 0 },
            byPayment: {}
        };
        registrations?.forEach(reg => {
            // By status
            stats.byStatus[reg.status] = (stats.byStatus[reg.status] || 0) + 1;
            // By category
            if (reg.weight_category) {
                stats.byCategory[reg.weight_category] = (stats.byCategory[reg.weight_category] || 0) + 1;
            }
            // By gender
            if (reg.gender === 'male')
                stats.byGender.male++;
            if (reg.gender === 'female')
                stats.byGender.female++;
            // By payment
            stats.byPayment[reg.payment_status] = (stats.byPayment[reg.payment_status] || 0) + 1;
        });
        return res.json(stats);
    }
    catch (err) {
        console.error('Error fetching stats:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get final entries for an event (public - for final entry form display)
async function getFinalEntries(req, res) {
    try {
        const { eventId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        console.log('getFinalEntries called with eventId:', eventId);
        // Try to find the competition by ID first, then by slug
        const { data: competition, error: competitionError } = await supabase
            .from('competitions')
            .select('id')
            .or(`id.eq.${eventId},slug.eq.${eventId}`)
            .single();
        if (competitionError || !competition) {
            console.log('Competition not found:', eventId, competitionError);
            return res.status(404).json({ message: 'Event not found' });
        }
        const competitionId = competition.id;
        console.log('Found competition:', competitionId);
        // Get all confirmed final entries for this event
        const { data: registrations, error } = await supabase
            .from('event_registrations')
            .select(`
        id,
        user_id,
        gender,
        weight_category,
        entry_total,
        best_snatch,
        best_clean_jerk,
        snatch_opener,
        cnj_opener,
        confirmed_weight_category,
        status,
        registered_at,
        website_users(full_name),
        wl_users(full_name)
      `)
            .eq('competition_id', competitionId)
            .in('status', ['final_approved', 'final_submitted'])
            .order('confirmed_weight_category', { ascending: true })
            .order('entry_total', { ascending: false });
        if (error) {
            console.error('Error fetching final entries:', error);
            throw error;
        }
        console.log('Found registrations:', registrations?.length);
        // Transform data to match frontend expectations
        const entries = (registrations || []).map((reg, index) => ({
            id: reg.id,
            athleteName: reg.website_users?.full_name || reg.wl_users?.full_name || `Athlete ${index + 1}`,
            registrationNumber: reg.id,
            weightCategory: reg.confirmed_weight_category || reg.weight_category || 'Unknown',
            bestTotal: reg.entry_total,
            snatchOpener: reg.snatch_opener || 0,
            cnjOpener: reg.cnj_opener || 0,
            signature: undefined // For manual signature field in print
        }));
        console.log('Returning entries:', entries.length);
        return res.json(entries);
    }
    catch (err) {
        console.error('Error fetching final entries:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get preliminary entries for an event (public - for preliminary entry form display)
async function getPreliminaryEntries(req, res) {
    try {
        const { eventId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        console.log('getPreliminaryEntries called with eventId:', eventId);
        // Try to find the competition by ID first, then by slug
        const { data: competition, error: competitionError } = await supabase
            .from('competitions')
            .select('id')
            .or(`id.eq.${eventId},slug.eq.${eventId}`)
            .single();
        if (competitionError || !competition) {
            console.log('Competition not found:', eventId, competitionError);
            return res.status(404).json({ message: 'Event not found' });
        }
        const competitionId = competition.id;
        console.log('Found competition:', competitionId);
        // Get all confirmed preliminary entries for this event
        const { data: registrations, error } = await supabase
            .from('event_registrations')
            .select(`
        id,
        user_id,
        gender,
        weight_category,
        entry_total,
        best_snatch,
        best_clean_jerk,
        club_name,
        coach_name,
        coach_phone,
        coach_email,
        status,
        registered_at,
        website_users(full_name, date_of_birth),
        wl_users(full_name, date_of_birth)
      `)
            .eq('competition_id', competitionId)
            .in('status', ['preliminary_approved', 'preliminary_submitted', 'registered'])
            .order('weight_category', { ascending: true })
            .order('entry_total', { ascending: false });
        if (error) {
            console.error('Error fetching preliminary entries:', error);
            throw error;
        }
        console.log('Found registrations:', registrations?.length);
        // Transform data to match frontend expectations
        const entries = (registrations || []).map((reg, index) => {
            const userProfile = reg.website_users || reg.wl_users;
            return {
                id: reg.id,
                athleteName: userProfile?.full_name || `Athlete ${index + 1}`,
                dateOfBirth: userProfile?.date_of_birth ? new Date(userProfile.date_of_birth).toLocaleDateString() : undefined,
                registrationNumber: reg.id,
                weightCategory: reg.weight_category || 'Unknown',
                bestTotal: reg.entry_total,
                coachName: reg.coach_name || undefined,
                clubName: reg.club_name,
                gender: reg.gender,
                phone: reg.coach_phone
            };
        });
        console.log('Returning entries:', entries.length);
        return res.json(entries);
    }
    catch (err) {
        console.error('Error fetching preliminary entries:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
