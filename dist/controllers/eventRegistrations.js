"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEIGHT_CATEGORIES = void 0;
exports.getMyRegistrations = getMyRegistrations;
exports.getRegistration = getRegistration;
exports.registerForEvent = registerForEvent;
exports.checkEventRegistration = checkEventRegistration;
exports.submitPreliminaryEntry = submitPreliminaryEntry;
exports.getPreliminaryAthletes = getPreliminaryAthletes;
exports.submitFinalEntry = submitFinalEntry;
exports.payEntryFee = payEntryFee;
exports.getEventRegistrations = getEventRegistrations;
exports.updateRegistrationStatus = updateRegistrationStatus;
exports.bulkApprovePreliminary = bulkApprovePreliminary;
exports.bulkApproveFinal = bulkApproveFinal;
exports.assignLotNumbers = assignLotNumbers;
exports.getEventRegistrationStats = getEventRegistrationStats;
exports.getFinalEntries = getFinalEntries;
exports.getPreliminaryEntries = getPreliminaryEntries;
exports.getTeamMembers = getTeamMembers;
exports.addTeamMember = addTeamMember;
exports.removeTeamMember = removeTeamMember;
exports.updateRegistration = updateRegistration;
exports.deleteRegistration = deleteRegistration;
const db_1 = require("../utils/db");
const competitionEmails_1 = require("../services/competitionEmails");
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
          id, name, slug, date, location, image_url, registration_open, preliminary_entry_open, final_entry_open, preliminary_entry_start, preliminary_entry_end, final_entry_start, final_entry_end
        )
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
        competition:competitions (id, name, slug, date, location, status, registration_open)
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
        console.log('📝 Registration request received');
        console.log('User ID:', req.user.id);
        console.log('Request body:', JSON.stringify(req.body, null, 2));
        const userId = req.user.id;
        const { competitionId, 
        // Team registration fields (NEW)
        isTeamRegistration, teamName, teamCode, teamManagerName, teamManagerPhone, teamManagerEmail, teamSize, 
        // Individual athlete fields (only for non-team registrations)
        weightCategory, gender, ageCategory, dateOfBirth, nationality, 
        // Legacy fields for backwards compatibility
        clubName, federationId, coachName, coachPhone, coachEmail, athleteNotes, notes, phoneNo } = req.body;
        // Support both eventId (legacy) and competitionId
        const compId = competitionId || req.body.eventId;
        if (!compId) {
            console.log('❌ No competition ID provided');
            return res.status(400).json({ message: 'Competition ID is required' });
        }
        console.log('Competition ID:', compId);
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if competition exists and registration is open
        const { data: competition, error: compError } = await supabase
            .from('competitions')
            .select('*')
            .eq('id', compId)
            .single();
        if (compError || !competition) {
            console.log('❌ Competition not found:', compError);
            return res.status(404).json({ message: 'Competition not found' });
        }
        console.log('✅ Competition found:', competition.name);
        // Check if registration is open
        if (!competition.registration_open) {
            console.log('❌ Registration is closed');
            return res.status(400).json({ message: 'Registration is not open for this competition' });
        }
        console.log('✅ Registration is open');
        // Check registration dates
        const now = new Date();
        if (competition.registration_start && new Date(competition.registration_start) > now) {
            return res.status(400).json({ message: 'Registration has not started yet' });
        }
        if (competition.registration_end && new Date(competition.registration_end) < now) {
            return res.status(400).json({ message: 'Registration deadline has passed' });
        }
        // Check if already registered (for team registrations only)
        if (isTeamRegistration) {
            const { data: existing } = await supabase
                .from('event_registrations')
                .select('id')
                .eq('user_id', userId)
                .eq('competition_id', compId)
                .eq('is_team_registration', true)
                .single();
            if (existing) {
                return res.status(400).json({ message: 'You already have a team registered for this competition' });
            }
        }
        // Validate team registration fields
        if (isTeamRegistration) {
            console.log('📋 Validating team registration fields');
            if (!teamName) {
                console.log('❌ Team name missing');
                return res.status(400).json({ message: 'Team name is required' });
            }
            if (!teamManagerName) {
                console.log('❌ Team manager name missing');
                return res.status(400).json({ message: 'Team manager name is required' });
            }
            if (!teamManagerPhone) {
                console.log('❌ Team manager phone missing');
                return res.status(400).json({ message: 'Team manager phone is required' });
            }
            if (!ageCategory) {
                console.log('❌ Age category missing');
                return res.status(400).json({ message: 'Age category is required' });
            }
            console.log('✅ Team registration fields valid');
        }
        else {
            // Validate individual registration fields
            console.log('👤 Validating individual registration fields');
            if (!gender) {
                console.log('❌ Gender missing');
                return res.status(400).json({ message: 'Gender is required' });
            }
            console.log('✅ Individual registration fields valid');
        }
        // Create registration
        const registrationData = {
            user_id: userId,
            competition_id: compId,
            status: 'pending',
            registered_at: new Date().toISOString(),
            is_team_registration: isTeamRegistration || false,
            registered_athletes_count: 0
        };
        // Team registration fields
        if (isTeamRegistration) {
            registrationData.club_name = teamName;
            registrationData.team_code = teamCode || null;
            registrationData.team_manager_name = teamManagerName;
            registrationData.team_manager_phone = teamManagerPhone;
            registrationData.team_manager_email = teamManagerEmail || null;
            registrationData.team_size = teamSize || 0;
            registrationData.age_category = ageCategory;
            registrationData.athlete_notes = notes || athleteNotes || null;
            // Gender not required for team registration
            registrationData.gender = null;
        }
        else {
            // Individual registration fields
            registrationData.weight_category = weightCategory || '';
            registrationData.gender = gender;
            registrationData.age_category = ageCategory || null;
            registrationData.date_of_birth = dateOfBirth || null;
            registrationData.nationality = nationality || null;
            // Legacy fields
            if (teamName || clubName) {
                registrationData.club_name = teamName || clubName;
            }
            if (coachName) {
                registrationData.coach_name = coachName;
            }
            if (phoneNo || coachPhone) {
                registrationData.coach_phone = phoneNo || coachPhone;
            }
            if (notes || athleteNotes) {
                registrationData.athlete_notes = notes || athleteNotes;
            }
            if (federationId)
                registrationData.federation_id = federationId;
            if (coachEmail)
                registrationData.coach_email = coachEmail;
        }
        console.log('💾 Creating registration with data:', JSON.stringify(registrationData, null, 2));
        let { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .insert([registrationData])
            .select()
            .single();
        // Backward compatibility: some older DBs still enforce team_code VARCHAR(3).
        // Retry with legacy-safe payload instead of failing the user registration.
        if (regError &&
            isTeamRegistration &&
            teamCode &&
            teamCode.length > 3 &&
            regError.code === '22001' &&
            /team_code|character varying\(3\)|value too long/i.test(`${String(regError.message || '')} ${String(regError.details || '')}`)) {
            console.warn('⚠️ Legacy team_code length detected, retrying registration with fallback');
            const fallbackData = {
                ...registrationData,
                team_code: teamCode.slice(0, 3),
                athlete_notes: registrationData.athlete_notes
                    ? `${registrationData.athlete_notes}\nOriginal team code: ${teamCode}`
                    : `Original team code: ${teamCode}`
            };
            const retryResult = await supabase
                .from('event_registrations')
                .insert([fallbackData])
                .select()
                .single();
            registration = retryResult.data;
            regError = retryResult.error;
        }
        if (regError) {
            console.error('❌ Registration error:', regError);
            return res.status(500).json({ message: 'Failed to register', error: regError.message });
        }
        console.log('✅ Registration created successfully:', registration.id);
        // Update competition participant count (teams count as 1 until athletes are added)
        await supabase
            .from('competitions')
            .update({ current_participants: (competition.current_participants || 0) + 1 })
            .eq('id', compId);
        // Send confirmation email
        try {
            console.log('📧 Attempting to send registration confirmation email...');
            const { data: user, error: userError } = await supabase
                .from('website_users')
                .select('email, name')
                .eq('id', userId)
                .single();
            if (userError) {
                console.error('❌ Error fetching user for email:', userError);
            }
            else if (user && user.email) {
                console.log('📧 User found:', user.email);
                const emailResult = await (0, competitionEmails_1.sendRegistrationConfirmation)({
                    userEmail: user.email,
                    athleteName: user.name || 'Athlete',
                    competitionName: competition.name,
                    competitionDate: new Date(competition.date).toLocaleDateString('en-US', {
                        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
                    }),
                    competitionLocation: competition.location || 'TBD',
                    registrationType: isTeamRegistration ? 'team' : 'individual',
                    teamName: teamName || clubName,
                    weightCategory,
                    ageCategory
                });
                console.log('📧 Registration confirmation email result:', emailResult);
                console.log('✅ Registration confirmation email sent to:', user.email);
            }
            else {
                console.log('⚠️ User found but no email address');
            }
        }
        catch (emailError) {
            console.error('❌ Failed to send confirmation email:', emailError);
            // Don't fail registration if email fails
        }
        console.log('✅ Registration complete, returning response');
        return res.status(201).json(registration);
    }
    catch (err) {
        console.error('❌ Error registering:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Check if user is registered for a competition
async function checkEventRegistration(req, res) {
    try {
        const userId = req.user.id;
        const { eventId } = req.params;
        console.log('🔍 Checking registration for user:', userId, 'event:', eventId);
        const supabase = (0, db_1.getSupabaseClient)();
        // Check both competition_id and event_id for compatibility
        const { data: registration, error } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('user_id', userId)
            .eq('competition_id', eventId)
            .single();
        console.log('📝 Registration check result:', {
            found: !!registration,
            error: error?.message,
            registration: registration ? {
                id: registration.id,
                status: registration.status,
                registered_at: registration.registered_at
            } : null
        });
        if (error || !registration) {
            console.log('✅ No registration found - user can register');
            return res.json({ registered: false });
        }
        console.log('⚠️ Registration found - user already registered');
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
        const { weightCategory, entryTotal, bestSnatch, bestCleanJerk, clubName, federationId, coachName, coachPhone, coachEmail, athletes, gender, address, telephone } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Get registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('*, competition:competitions(id, name, preliminary_entry_open, preliminary_entry_start, preliminary_entry_end)')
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
        // Validate status - allow resubmission if declined
        const allowedStatuses = ['registered', 'preliminary_pending', 'preliminary_declined'];
        if (!allowedStatuses.includes(registration.status)) {
            return res.status(400).json({ message: 'Cannot submit preliminary entry at this stage' });
        }
        // Delete existing preliminary athletes to replace with new data
        // Only delete if we're replacing, not if we're just updating registration info
        if (athletes && athletes.length > 0) {
            await supabase
                .from('preliminary_entry_athletes')
                .delete()
                .eq('registration_id', id);
        }
        // Update registration - preserve existing fields where not provided
        const updateData = {
            status: 'preliminary_pending',
            preliminary_submitted_at: new Date().toISOString()
        };
        // Only update fields if provided (don't overwrite with null/undefined)
        if (weightCategory)
            updateData.weight_category = weightCategory;
        if (entryTotal)
            updateData.entry_total = entryTotal;
        if (bestSnatch)
            updateData.best_snatch = bestSnatch;
        if (bestCleanJerk)
            updateData.best_clean_jerk = bestCleanJerk;
        if (clubName)
            updateData.club_name = clubName;
        if (federationId)
            updateData.federation_id = federationId;
        if (coachName)
            updateData.coach_name = coachName;
        if (coachPhone)
            updateData.coach_phone = coachPhone;
        if (coachEmail)
            updateData.coach_email = coachEmail;
        if (gender)
            updateData.gender = gender;
        if (telephone)
            updateData.team_manager_phone = telephone;
        if (address)
            updateData.athlete_notes = address;
        const { data: updated, error: updateError } = await supabase
            .from('event_registrations')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();
        if (updateError) {
            return res.status(500).json({ message: 'Failed to submit preliminary entry' });
        }
        // Save athletes to preliminary_entry_athletes table
        console.log('Received athletes data:', athletes);
        if (athletes && Array.isArray(athletes) && athletes.length > 0) {
            console.log(`Saving ${athletes.length} athletes for registration ${id}`);
            const athleteRecords = athletes.map((athlete, index) => ({
                registration_id: id,
                competitor_number: index + 1,
                name: athlete.name,
                weight_category: athlete.weight_category,
                date_of_birth: athlete.date_of_birth || null,
                id_number: athlete.id_number || null,
                best_total: athlete.best_total,
                coach_name: athlete.coach_name || null
            }));
            console.log('Athlete records to insert:', JSON.stringify(athleteRecords, null, 2));
            const { data: insertedAthletes, error: athletesError } = await supabase
                .from('preliminary_entry_athletes')
                .insert(athleteRecords)
                .select();
            if (athletesError) {
                console.error('Error saving athletes:', athletesError);
                console.error('Failed athlete records:', athleteRecords);
                // Don't fail the whole request if athletes save fails
            }
            else {
                console.log(`✅ Successfully saved ${insertedAthletes?.length || 0} athletes`);
            }
        }
        else {
            console.log('No athletes data received or empty array');
        }
        return res.json(updated);
    }
    catch (err) {
        console.error('Error submitting preliminary:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Get preliminary athletes for a registration
async function getPreliminaryAthletes(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        console.log('📖 Fetching preliminary athletes for registration:', id);
        const supabase = (0, db_1.getSupabaseClient)();
        // Verify user owns this registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('id, user_id, club_name, gender, age_category, athlete_notes')
            .eq('id', id)
            .eq('user_id', userId)
            .single();
        if (regError || !registration) {
            return res.status(404).json({ message: 'Registration not found' });
        }
        // Get athletes
        const { data: athletes, error: athletesError } = await supabase
            .from('preliminary_entry_athletes')
            .select('*')
            .eq('registration_id', id)
            .order('competitor_number', { ascending: true });
        if (athletesError) {
            console.error('Error fetching athletes:', athletesError);
            return res.status(500).json({ message: 'Failed to fetch athletes' });
        }
        console.log(`✅ Found ${athletes?.length || 0} athletes`);
        return res.json({
            registration: {
                id: registration.id,
                club_name: registration.club_name,
                gender: registration.gender,
                age_category: registration.age_category,
                athlete_notes: registration.athlete_notes
            },
            athletes: athletes || []
        });
    }
    catch (err) {
        console.error('Error fetching preliminary athletes:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Submit final entry
async function submitFinalEntry(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { athletes } = req.body;
        console.log('📝 Final entry submission for registration:', id);
        console.log('📝 Received athletes:', athletes);
        const supabase = (0, db_1.getSupabaseClient)();
        // Get registration
        const { data: registration, error: regError } = await supabase
            .from('event_registrations')
            .select('*, competition:competitions(id, name, final_entry_open, final_entry_start, final_entry_end, require_medical_clearance)')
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
        // Validate status - must have approved preliminary, allow resubmission if declined
        const allowedStatuses = ['preliminary_approved', 'final_pending', 'final_declined'];
        if (!allowedStatuses.includes(registration.status)) {
            return res.status(400).json({ message: 'Preliminary entry must be approved first' });
        }
        // Update registration status
        const { error: updateError } = await supabase
            .from('event_registrations')
            .update({
            status: 'final_pending',
            final_submitted_at: new Date().toISOString()
        })
            .eq('id', id);
        if (updateError) {
            console.error('Error updating registration:', updateError);
            return res.status(500).json({ message: 'Failed to submit final entry' });
        }
        // Update athletes with weight category and best total
        if (athletes && athletes.length > 0) {
            console.log(`📝 Updating ${athletes.length} athletes with weight category and best total`);
            console.log('📝 Athletes data:', JSON.stringify(athletes, null, 2));
            // Batch update all athletes at once instead of looping
            for (const athlete of athletes) {
                console.log(`📝 Updating athlete ${athlete.competitor_number}:`, {
                    weight_category: athlete.weight_category,
                    best_total: athlete.best_total
                });
                const { error: athleteError } = await supabase
                    .from('preliminary_entry_athletes')
                    .update({
                    weight_category: athlete.weight_category,
                    best_total: athlete.best_total
                })
                    .eq('registration_id', id)
                    .eq('competitor_number', athlete.competitor_number);
                if (athleteError) {
                    console.error('❌ Error updating athlete:', athleteError);
                    return res.status(500).json({ message: `Failed to update athlete ${athlete.competitor_number}` });
                }
                else {
                    console.log(`✅ Updated athlete ${athlete.competitor_number} successfully`);
                }
            }
        }
        console.log('✅ Final entry submitted successfully');
        // Get updated registration
        const { data: updated, error: fetchError } = await supabase
            .from('event_registrations')
            .select()
            .eq('id', id)
            .single();
        if (fetchError) {
            return res.status(500).json({ message: 'Failed to fetch updated registration' });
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
            .select('*, competition:competitions(id, name, entry_fee)')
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
        user:website_users (id, full_name, email),
        preliminary_athletes:preliminary_entry_athletes (*)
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
        // Get current registration before update
        const { data: currentReg } = await supabase
            .from('event_registrations')
            .select(`
        *,
        competition:competitions (id, name, date, location, preliminary_entry_open, final_entry_open, final_entry_start, preliminary_entry_start),
        user:website_users!user_id (id, email, full_name)
      `)
            .eq('id', id)
            .single();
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
        // Send email notifications
        console.log('📧 Checking if should send email notification...');
        console.log('Current status:', currentReg?.status, '→ New status:', status);
        console.log('User email:', currentReg?.user?.email);
        if (currentReg && currentReg.user && currentReg.user.email && currentReg.competition) {
            const userEmail = currentReg.user.email;
            const athleteName = currentReg.user.full_name || 'Athlete';
            const competitionName = currentReg.competition.name;
            const competitionDate = new Date(currentReg.competition.date).toLocaleDateString('en-US', {
                weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
            });
            try {
                // Initial registration approved
                console.log('📧 Checking registration approval condition:', status === 'registered', currentReg.status === 'pending');
                if (status === 'registered' && currentReg.status === 'pending') {
                    const preliminaryStartDate = currentReg.competition.preliminary_entry_start
                        ? new Date(currentReg.competition.preliminary_entry_start).toLocaleDateString('en-US', {
                            month: 'long', day: 'numeric', year: 'numeric'
                        })
                        : undefined;
                    console.log('📧 Sending registration approval email...');
                    const result = await (0, competitionEmails_1.sendRegistrationApproval)({
                        userEmail,
                        athleteName,
                        competitionName,
                        competitionDate,
                        preliminaryEntryOpen: currentReg.competition.preliminary_entry_open || false,
                        preliminaryStartDate
                    });
                    console.log('📧 Registration approval email result:', result);
                    console.log('✅ Registration approval email sent to:', userEmail);
                }
                // Preliminary entry approved
                else if (status === 'preliminary_approved' && currentReg.status === 'preliminary_pending') {
                    const finalStartDate = currentReg.competition.final_entry_start
                        ? new Date(currentReg.competition.final_entry_start).toLocaleDateString('en-US', {
                            month: 'long', day: 'numeric', year: 'numeric'
                        })
                        : undefined;
                    await (0, competitionEmails_1.sendPreliminaryApproval)({
                        userEmail,
                        athleteName,
                        competitionName,
                        entryTotal: updated.entry_total || currentReg.entry_total || 0,
                        finalEntryOpen: currentReg.competition.final_entry_open || false,
                        finalStartDate
                    });
                    console.log('📧 Preliminary approval email sent to:', userEmail);
                }
                // Preliminary entry declined
                else if (status === 'preliminary_declined') {
                    await (0, competitionEmails_1.sendEntryDeclined)({
                        userEmail,
                        athleteName,
                        competitionName,
                        entryType: 'preliminary',
                        reason: adminNotes,
                        canResubmit: true
                    });
                    console.log('📧 Preliminary declined email sent to:', userEmail);
                }
                // Final entry approved
                else if (status === 'final_approved' && currentReg.status === 'final_pending') {
                    await (0, competitionEmails_1.sendFinalEntryApproval)({
                        userEmail,
                        athleteName,
                        competitionName,
                        competitionDate
                    });
                    console.log('📧 Final entry approval email sent to:', userEmail);
                }
                // Final entry declined
                else if (status === 'final_declined') {
                    await (0, competitionEmails_1.sendEntryDeclined)({
                        userEmail,
                        athleteName,
                        competitionName,
                        entryType: 'final',
                        reason: adminNotes,
                        canResubmit: true
                    });
                    console.log('📧 Final entry declined email sent to:', userEmail);
                }
            }
            catch (emailError) {
                console.error('❌ Failed to send notification email:', emailError);
                // Don't fail the status update if email fails
            }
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
        coach_name,
        status,
        registered_at,
        website_users(name, date_of_birth)
      `)
            .eq('competition_id', competitionId)
            .in('status', ['final_approved', 'final_submitted', 'final_pending'])
            .order('confirmed_weight_category', { ascending: true })
            .order('entry_total', { ascending: false });
        if (error) {
            console.error('Error fetching final entries:', error);
            throw error;
        }
        console.log('Found registrations:', registrations?.length);
        // Transform data to match frontend expectations
        const entries = (registrations || []).map((reg, index) => {
            const userProfile = reg.website_users;
            return {
                id: reg.id,
                athleteName: userProfile?.name || `Athlete ${index + 1}`,
                dateOfBirth: userProfile?.date_of_birth ? new Date(userProfile.date_of_birth).toLocaleDateString() : undefined,
                registrationNumber: reg.id,
                weightCategory: reg.confirmed_weight_category || reg.weight_category || 'Unknown',
                bestTotal: reg.entry_total,
                coachName: reg.coach_name || undefined,
                gender: reg.gender
            };
        });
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
        website_users(name, date_of_birth)
      `)
            .eq('competition_id', competitionId)
            .in('status', ['preliminary_approved', 'preliminary_submitted', 'registered', 'preliminary_pending'])
            .order('weight_category', { ascending: true })
            .order('entry_total', { ascending: false });
        if (error) {
            console.error('Error fetching preliminary entries:', error);
            throw error;
        }
        console.log('Found registrations:', registrations?.length);
        // Transform data to match frontend expectations
        const entries = (registrations || []).map((reg, index) => {
            const userProfile = reg.website_users;
            return {
                id: reg.id,
                athleteName: userProfile?.name || `Athlete ${index + 1}`,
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
// =====================================================
// TEAM MANAGEMENT ENDPOINTS
// =====================================================
// Get team members
async function getTeamMembers(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params; // registration ID
        const supabase = (0, db_1.getSupabaseClient)();
        // Verify this is the team owner
        const { data: teamReg, error: teamError } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .eq('is_team_registration', true)
            .single();
        if (teamError || !teamReg) {
            return res.status(404).json({ message: 'Team registration not found' });
        }
        // Get all athletes in this team
        const { data: members, error: membersError } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('parent_registration_id', id)
            .order('created_at', { ascending: true });
        if (membersError) {
            console.error('Error fetching team members:', membersError);
            return res.status(500).json({ message: 'Failed to fetch team members' });
        }
        return res.json({ success: true, data: members || [] });
    }
    catch (err) {
        console.error('Error fetching team members:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Add team member (during preliminary entry phase)
async function addTeamMember(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params; // registration ID (team)
        const { athleteName, gender, dateOfBirth, nationality, weightCategory, entryTotal, bestSnatch, bestCleanJerk } = req.body;
        const supabase = (0, db_1.getSupabaseClient)();
        // Verify this is the team owner and it's a team registration
        const { data: teamReg, error: teamError } = await supabase
            .from('event_registrations')
            .select(`
        *,
        competition:competitions(
          id,
          name,
          preliminary_entry_open,
          preliminary_entry_start,
          preliminary_entry_end
        )
      `)
            .eq('id', id)
            .eq('user_id', userId)
            .eq('is_team_registration', true)
            .single();
        if (teamError || !teamReg) {
            return res.status(404).json({ message: 'Team registration not found' });
        }
        // Check if preliminary entry period is open
        const competition = teamReg.competition;
        if (!competition.preliminary_entry_open) {
            return res.status(400).json({ message: 'Preliminary entry period is not open yet' });
        }
        const now = new Date();
        if (competition.preliminary_entry_start && new Date(competition.preliminary_entry_start) > now) {
            return res.status(400).json({ message: 'Preliminary entry period has not started' });
        }
        if (competition.preliminary_entry_end && new Date(competition.preliminary_entry_end) < now) {
            return res.status(400).json({ message: 'Preliminary entry deadline has passed' });
        }
        // Validate required fields
        if (!athleteName || !gender || !weightCategory) {
            return res.status(400).json({ message: 'Athlete name, gender, and weight category are required' });
        }
        // Check if team size limit reached
        if (teamReg.team_size > 0 && teamReg.registered_athletes_count >= teamReg.team_size) {
            return res.status(400).json({ message: 'Team size limit reached' });
        }
        // Create athlete registration
        const athleteData = {
            user_id: userId, // Same user ID as team manager
            competition_id: teamReg.competition_id,
            parent_registration_id: id,
            is_team_registration: false,
            athlete_name: athleteName,
            gender,
            date_of_birth: dateOfBirth || null,
            nationality: nationality || null,
            weight_category: weightCategory,
            entry_total: entryTotal || null,
            best_snatch: bestSnatch || null,
            best_clean_jerk: bestCleanJerk || null,
            club_name: teamReg.club_name,
            status: 'preliminary_pending',
            registered_at: new Date().toISOString()
        };
        const { data: athlete, error: athleteError } = await supabase
            .from('event_registrations')
            .insert([athleteData])
            .select()
            .single();
        if (athleteError) {
            console.error('Error adding team member:', athleteError);
            return res.status(500).json({ message: 'Failed to add team member', error: athleteError.message });
        }
        // Update team's registered_athletes_count
        await supabase
            .from('event_registrations')
            .update({ registered_athletes_count: teamReg.registered_athletes_count + 1 })
            .eq('id', id);
        return res.status(201).json({ success: true, data: athlete });
    }
    catch (err) {
        console.error('Error adding team member:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Remove team member
async function removeTeamMember(req, res) {
    try {
        const userId = req.user.id;
        const { id, memberId } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        // Verify this is the team owner
        const { data: teamReg, error: teamError } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .eq('is_team_registration', true)
            .single();
        if (teamError || !teamReg) {
            return res.status(404).json({ message: 'Team registration not found' });
        }
        // Verify the member belongs to this team
        const { data: member, error: memberError } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('id', memberId)
            .eq('parent_registration_id', id)
            .single();
        if (memberError || !member) {
            return res.status(404).json({ message: 'Team member not found' });
        }
        // Delete the member
        const { error: deleteError } = await supabase
            .from('event_registrations')
            .delete()
            .eq('id', memberId);
        if (deleteError) {
            console.error('Error removing team member:', deleteError);
            return res.status(500).json({ message: 'Failed to remove team member' });
        }
        // Update team's registered_athletes_count
        await supabase
            .from('event_registrations')
            .update({ registered_athletes_count: Math.max(0, teamReg.registered_athletes_count - 1) })
            .eq('id', id);
        return res.json({ success: true, message: 'Team member removed successfully' });
    }
    catch (err) {
        console.error('Error removing team member:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Update a registration (user can only update their own pending registrations)
async function updateRegistration(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        console.log('📝 Update registration request:', id);
        console.log('User ID:', userId);
        console.log('Update data:', req.body);
        // Check if registration exists and belongs to user
        const { data: registration, error: fetchError } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('id', id)
            .single();
        if (fetchError || !registration) {
            console.log('❌ Registration not found');
            return res.status(404).json({ message: 'Registration not found' });
        }
        // Check ownership
        if (registration.user_id !== userId) {
            console.log('❌ Not authorized - user does not own this registration');
            return res.status(403).json({ message: 'Not authorized to update this registration' });
        }
        // Only allow updates if status is pending
        if (registration.status !== 'pending') {
            console.log('❌ Cannot update - status is not pending:', registration.status);
            return res.status(400).json({ message: 'Can only update pending registrations' });
        }
        console.log('✅ Authorization passed, updating registration');
        const { isTeamRegistration, teamName, teamManagerName, teamManagerPhone, teamManagerEmail, teamSize, gender, weightCategory, clubName, coachName, coachPhone, coachEmail, athleteNotes, notes } = req.body;
        const updateData = {};
        if (isTeamRegistration) {
            // Team registration updates
            if (teamName !== undefined)
                updateData.club_name = teamName;
            if (teamManagerName !== undefined)
                updateData.team_manager_name = teamManagerName;
            if (teamManagerPhone !== undefined)
                updateData.team_manager_phone = teamManagerPhone;
            if (teamManagerEmail !== undefined)
                updateData.team_manager_email = teamManagerEmail;
            if (teamSize !== undefined)
                updateData.team_size = teamSize;
            if (notes !== undefined)
                updateData.athlete_notes = notes;
        }
        else {
            // Individual registration updates
            if (gender !== undefined)
                updateData.gender = gender;
            if (weightCategory !== undefined)
                updateData.weight_category = weightCategory;
            if (clubName !== undefined)
                updateData.club_name = clubName;
            if (coachName !== undefined)
                updateData.coach_name = coachName;
            if (coachPhone !== undefined)
                updateData.coach_phone = coachPhone;
            if (coachEmail !== undefined)
                updateData.coach_email = coachEmail;
            if (athleteNotes !== undefined)
                updateData.athlete_notes = athleteNotes;
        }
        console.log('💾 Updating with data:', updateData);
        const { data: updated, error: updateError } = await supabase
            .from('event_registrations')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();
        if (updateError) {
            console.error('❌ Update error:', updateError);
            return res.status(500).json({ message: 'Failed to update registration' });
        }
        console.log('✅ Registration updated successfully');
        return res.json(updated);
    }
    catch (err) {
        console.error('❌ Error updating registration:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
// Delete a registration
async function deleteRegistration(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const supabase = (0, db_1.getSupabaseClient)();
        console.log('🗑️ Delete request for registration:', id, 'by user:', userId);
        // Check if registration exists and belongs to user (or user is admin)
        const { data: registration, error: fetchError } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('id', id)
            .single();
        if (fetchError || !registration) {
            console.log('❌ Registration not found:', id);
            return res.status(404).json({ message: 'Registration not found' });
        }
        console.log('📋 Found registration:', {
            id: registration.id,
            user_id: registration.user_id,
            status: registration.status,
            team_name: registration.club_name
        });
        // Allow deletion if user owns the registration or is admin
        const isOwner = registration.user_id === userId;
        const isAdmin = req.user.role === 'admin';
        console.log('🔐 Authorization check:', { isOwner, isAdmin, requestorRole: req.user.role });
        if (!isOwner && !isAdmin) {
            console.log('⛔ Unauthorized delete attempt');
            return res.status(403).json({ message: 'Not authorized to delete this registration' });
        }
        // Delete the registration
        const { error: deleteError } = await supabase
            .from('event_registrations')
            .delete()
            .eq('id', id);
        if (deleteError) {
            console.error('❌ Error deleting registration:', deleteError);
            return res.status(500).json({ message: 'Failed to delete registration' });
        }
        console.log('✅ Registration deleted successfully:', id);
        return res.json({ success: true, message: 'Registration deleted successfully' });
    }
    catch (err) {
        console.error('Error deleting registration:', err);
        return res.status(500).json({ message: 'Server error' });
    }
}
