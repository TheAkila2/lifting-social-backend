"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLiveEventsFeed = exports.getLiveScoreboard = exports.getSyncStatus = exports.syncCompetitionSessions = exports.updateLiveCompetitionState = exports.receiveFinalResults = exports.receiveLiveResults = exports.syncRegistrationsToWLSystem = exports.updateCompetitionStatus = exports.syncCompetitionFromWLSystem = void 0;
const db_1 = require("../utils/db");
const resolveOrCreateEventFromWLCompetition = async (supabase, wlCompetitionId) => {
    if (!wlCompetitionId)
        return null;
    // 1) Standard path: event already linked by wl_system_competition_id
    const { data: linkedEvent } = await supabase
        .from('events')
        .select('id')
        .eq('wl_system_competition_id', wlCompetitionId)
        .single();
    if (linkedEvent?.id)
        return linkedEvent;
    // 2) Backward-compat path: event id is same as competition id
    const { data: sameIdEvent } = await supabase
        .from('events')
        .select('id, wl_system_competition_id')
        .eq('id', wlCompetitionId)
        .single();
    if (sameIdEvent?.id) {
        if (!sameIdEvent.wl_system_competition_id) {
            await supabase
                .from('events')
                .update({
                wl_system_competition_id: wlCompetitionId,
                last_sync_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            })
                .eq('id', sameIdEvent.id);
        }
        return { id: sameIdEvent.id };
    }
    // 3) Bootstrap path: create a minimal website event from competitions row
    const { data: competition } = await supabase
        .from('competitions')
        .select('id, name, location, date, end_date, status, image_url')
        .eq('id', wlCompetitionId)
        .single();
    if (!competition)
        return null;
    const { data: createdEvent } = await supabase
        .from('events')
        .insert({
        wl_system_competition_id: wlCompetitionId,
        title: competition.name || `Competition ${wlCompetitionId.slice(0, 8)}`,
        location: competition.location || null,
        start_date: competition.date || new Date().toISOString(),
        end_date: competition.end_date || competition.date || null,
        event_status: competition.status || 'upcoming',
        competition_status: 'scheduled',
        sync_status: 'synced',
        cover_image: competition.image_url || null,
        last_sync_at: new Date().toISOString(),
    })
        .select('id')
        .single();
    return createdEvent || null;
};
// ==================== COMPETITION SYNC ====================
/**
 * Webhook endpoint: WL-System creates competition → syncs to website
 * POST /api/wl-system/sync/competition
 */
const syncCompetitionFromWLSystem = async (req, res) => {
    const startTime = Date.now();
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wl_competition_id, title, description, details, competition_details, location, venue, start_date, end_date, registration_deadline, preliminary_entry_start, preliminary_entry_end, final_entry_start, final_entry_end, weight_categories, age_categories, sanctioning_body, competition_level, max_participants, entry_fee, require_medical_clearance, competition_rules, cover_image, image_url, config } = req.body;
        // Support both legacy and explicit details fields from WL-System.
        const websiteDescription = description || details || competition_details || '';
        // Validate required fields
        if (!wl_competition_id || !title || !start_date) {
            return res.status(400).json({
                error: 'Missing required fields: wl_competition_id, title, start_date'
            });
        }
        // Use cover_image if provided, otherwise fallback to image_url
        const imageUrl = cover_image || image_url;
        // Check if competition already exists
        const { data: existingEvent } = await supabase
            .from('events')
            .select('id')
            .eq('wl_system_competition_id', wl_competition_id)
            .single();
        let eventData;
        if (existingEvent) {
            // Update existing competition
            const updatePayload = {
                title,
                description: websiteDescription,
                location,
                venue,
                start_date,
                end_date,
                registration_deadline,
                preliminary_entry_start,
                preliminary_entry_end,
                final_entry_start,
                final_entry_end,
                weight_categories,
                age_categories,
                sanctioning_body,
                competition_level,
                max_participants,
                entry_fee,
                require_medical_clearance,
                competition_rules,
                wl_system_config: config || {},
                sync_status: 'synced',
                last_sync_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            // Include cover_image if provided
            if (imageUrl) {
                updatePayload.cover_image = imageUrl;
            }
            const { data, error } = await supabase
                .from('events')
                .update(updatePayload)
                .eq('id', existingEvent.id)
                .select()
                .single();
            if (error)
                throw error;
            eventData = data;
        }
        else {
            // Create new competition
            const insertPayload = {
                wl_system_competition_id: wl_competition_id,
                title,
                description: websiteDescription,
                location,
                venue,
                start_date,
                end_date,
                registration_deadline,
                preliminary_entry_start,
                preliminary_entry_end,
                final_entry_start,
                final_entry_end,
                weight_categories,
                age_categories,
                sanctioning_body,
                competition_level,
                max_participants,
                entry_fee: entry_fee || 0,
                require_medical_clearance: require_medical_clearance || false,
                competition_rules,
                wl_system_config: config || {},
                event_status: 'upcoming',
                competition_status: 'registration_open',
                sync_status: 'synced',
                last_sync_at: new Date().toISOString()
            };
            // Include cover_image if provided
            if (imageUrl) {
                insertPayload.cover_image = imageUrl;
            }
            const { data, error } = await supabase
                .from('events')
                .insert(insertPayload)
                .select()
                .single();
            if (error)
                throw error;
            eventData = data;
        }
        // Log sync operation
        await supabase.from('sync_log').insert({
            event_id: eventData.id,
            sync_type: 'competition_create',
            direction: 'wl_to_website',
            status: 'success',
            request_data: req.body,
            response_data: { event_id: eventData.id },
            sync_duration: Date.now() - startTime
        });
        res.json({
            success: true,
            message: existingEvent ? 'Competition updated successfully' : 'Competition created successfully',
            event: eventData
        });
    }
    catch (error) {
        console.error('Error syncing competition from WL-System:', error);
        // Log failed sync
        await supabase.from('sync_log').insert({
            sync_type: 'competition_create',
            direction: 'wl_to_website',
            status: 'failed',
            request_data: req.body,
            error_message: error.message,
            sync_duration: Date.now() - startTime
        });
        res.status(500).json({
            error: 'Failed to sync competition',
            details: error.message
        });
    }
};
exports.syncCompetitionFromWLSystem = syncCompetitionFromWLSystem;
/**
 * Sync competition status update from WL-System
 * PATCH /api/wl-system/sync/competition/:wlCompetitionId/status
 */
const updateCompetitionStatus = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wlCompetitionId } = req.params;
        const { competition_status } = req.body;
        const validStatuses = ['scheduled', 'registration_open', 'entries_closed', 'in_progress', 'completed', 'cancelled'];
        if (!validStatuses.includes(competition_status)) {
            return res.status(400).json({ error: 'Invalid competition status' });
        }
        const { data, error } = await supabase
            .from('events')
            .update({
            competition_status,
            last_sync_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
            .eq('wl_system_competition_id', wlCompetitionId)
            .select()
            .single();
        if (error)
            throw error;
        res.json({
            success: true,
            message: 'Competition status updated',
            event: data
        });
    }
    catch (error) {
        console.error('Error updating competition status:', error);
        res.status(500).json({ error: 'Failed to update status', details: error.message });
    }
};
exports.updateCompetitionStatus = updateCompetitionStatus;
// ==================== ATHLETE REGISTRATION SYNC ====================
/**
 * Send registrations to WL-System after admin approval
 * POST /api/wl-system/sync/registrations
 */
const syncRegistrationsToWLSystem = async (req, res) => {
    const startTime = Date.now();
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { event_id, registration_ids } = req.body;
        if (!event_id || !registration_ids || !Array.isArray(registration_ids)) {
            return res.status(400).json({ error: 'event_id and registration_ids array required' });
        }
        // Get event details
        const { data: event, error: eventError } = await supabase
            .from('events')
            .select('*, wl_system_competition_id')
            .eq('id', event_id)
            .single();
        if (eventError || !event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        if (!event.wl_system_competition_id) {
            return res.status(400).json({ error: 'Event not linked to WL-System competition' });
        }
        // Get registrations with user details
        const { data: registrations, error: regError } = await supabase
            .from('event_registrations')
            .select(`
        *,
        users:user_id (
          id,
          email,
          name,
          date_of_birth,
          phone_number
        )
      `)
            .in('id', registration_ids)
            .eq('event_id', event_id);
        if (regError || !registrations) {
            return res.status(404).json({ error: 'Registrations not found' });
        }
        // Prepare data for WL-System
        const athletesData = registrations.map(reg => ({
            registration_id: reg.id,
            athlete: {
                email: reg.users.email,
                name: reg.users.name,
                date_of_birth: reg.date_of_birth || reg.users.date_of_birth,
                gender: reg.gender,
                nationality: reg.nationality,
                phone_number: reg.users.phone_number
            },
            competition_data: {
                weight_category: reg.weight_category,
                bodyweight: reg.bodyweight,
                club_name: reg.club_name,
                coach_name: reg.coach_name,
                snatch_opener: reg.snatch_opener,
                cnj_opener: reg.cnj_opener,
                personal_bests: {
                    snatch: reg.pb_snatch,
                    clean_jerk: reg.pb_cnj,
                    total: reg.pb_total
                },
                seeding_total: reg.seeding_total,
                qualification_total: reg.qualification_total,
                entry_total: reg.entry_total
            },
            documents: {
                medical_certificate: reg.medical_certificate_url,
                membership_card: reg.membership_card_url,
                insurance_proof: reg.insurance_proof_url
            }
        }));
        // TODO: Make actual HTTP request to WL-System API
        // For now, simulate successful sync
        const wlSystemResponse = {
            success: true,
            synced_athletes: athletesData.map((a, i) => ({
                registration_id: a.registration_id,
                wl_athlete_id: `WL-ATH-${Date.now()}-${i}`,
                lot_number: i + 1,
                session_number: 1
            }))
        };
        // Update registrations with WL-System data
        for (const athlete of wlSystemResponse.synced_athletes) {
            await supabase
                .from('event_registrations')
                .update({
                wl_athlete_id: athlete.wl_athlete_id,
                lot_number: athlete.lot_number,
                session_number: athlete.session_number,
                sync_to_wl_system: true,
                synced_at: new Date().toISOString()
            })
                .eq('id', athlete.registration_id);
        }
        // Log sync
        await supabase.from('sync_log').insert({
            event_id,
            sync_type: 'athlete_sync',
            direction: 'website_to_wl',
            status: 'success',
            request_data: { registration_ids, athletes_count: registrations.length },
            response_data: wlSystemResponse,
            sync_duration: Date.now() - startTime
        });
        res.json({
            success: true,
            message: `${registrations.length} athletes synced to WL-System`,
            synced_athletes: wlSystemResponse.synced_athletes
        });
    }
    catch (error) {
        console.error('Error syncing athletes to WL-System:', error);
        await supabase.from('sync_log').insert({
            event_id: req.body.event_id,
            sync_type: 'athlete_sync',
            direction: 'website_to_wl',
            status: 'failed',
            request_data: req.body,
            error_message: error.message,
            sync_duration: Date.now() - startTime
        });
        res.status(500).json({ error: 'Failed to sync athletes', details: error.message });
    }
};
exports.syncRegistrationsToWLSystem = syncRegistrationsToWLSystem;
// ==================== RESULTS SYNC ====================
/**
 * Webhook: Receive live results from WL-System during competition
 * POST /api/wl-system/sync/results/live
 */
const receiveLiveResults = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wl_competition_id, wl_athlete_id, attempt_type, // 'snatch' or 'clean_jerk'
        attempt_number, // 1, 2, or 3
        weight, result, // 'good_lift', 'no_lift', 'withdrew', 'dns'
        referee_decision, // e.g., 'WWW', 'RRR', 'WWR'
        timestamp } = req.body;
        // Validate
        if (!wl_competition_id || !wl_athlete_id || !attempt_type || !attempt_number || !weight || !result) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        // Find event
        const event = await resolveOrCreateEventFromWLCompetition(supabase, wl_competition_id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        // Find registration
        const { data: registration } = await supabase
            .from('event_registrations')
            .select('id')
            .eq('event_id', event.id)
            .or(`wl_athlete_id.eq.${wl_athlete_id},id.eq.${wl_athlete_id}`)
            .single();
        if (!registration) {
            return res.status(404).json({ error: 'Registration not found' });
        }
        // Get or create result record
        let { data: resultRecord } = await supabase
            .from('competition_results')
            .select('*')
            .eq('registration_id', registration.id)
            .eq('event_id', event.id)
            .single();
        const fieldBase = attempt_type === 'snatch' ? 'snatch' : 'clean_jerk';
        const updateData = {
            [`${fieldBase}_${attempt_number}_weight`]: weight,
            [`${fieldBase}_${attempt_number}_result`]: result,
            [`${fieldBase}_${attempt_number}_referee_decision`]: referee_decision,
            [`${fieldBase}_${attempt_number}_timestamp`]: timestamp || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        // Calculate best lift if this was a good lift
        if (result === 'good_lift') {
            const attempts = [];
            for (let i = 1; i <= 3; i++) {
                const attemptResult = i === attempt_number ? result : resultRecord?.[`${fieldBase}_${i}_result`];
                const attemptWeight = i === attempt_number ? weight : resultRecord?.[`${fieldBase}_${i}_weight`];
                if (attemptResult === 'good_lift' && attemptWeight) {
                    attempts.push(attemptWeight);
                }
            }
            if (attempts.length > 0) {
                updateData[`best_${fieldBase}`] = Math.max(...attempts);
            }
        }
        // Calculate total if both lifts are complete
        if (resultRecord || updateData.best_snatch || updateData.best_clean_jerk) {
            const bestSnatch = updateData.best_snatch || resultRecord?.best_snatch || 0;
            const bestCJ = updateData.best_clean_jerk || resultRecord?.best_clean_jerk || 0;
            if (bestSnatch > 0 && bestCJ > 0) {
                updateData.total = bestSnatch + bestCJ;
            }
        }
        if (resultRecord) {
            // Update existing record
            const { data, error } = await supabase
                .from('competition_results')
                .update(updateData)
                .eq('id', resultRecord.id)
                .select()
                .single();
            if (error)
                throw error;
            resultRecord = data;
        }
        else {
            // Create new record
            const { data, error } = await supabase
                .from('competition_results')
                .insert({
                registration_id: registration.id,
                event_id: event.id,
                ...updateData
            })
                .select()
                .single();
            if (error)
                throw error;
            resultRecord = data;
        }
        res.json({
            success: true,
            message: 'Live result recorded',
            result: resultRecord
        });
    }
    catch (error) {
        console.error('Error receiving live results:', error);
        res.status(500).json({ error: 'Failed to record result', details: error.message });
    }
};
exports.receiveLiveResults = receiveLiveResults;
/**
 * Webhook: Receive final results with rankings from WL-System
 * POST /api/wl-system/sync/results/final
 */
const receiveFinalResults = async (req, res) => {
    const startTime = Date.now();
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wl_competition_id, results } = req.body;
        if (!wl_competition_id || !Array.isArray(results)) {
            return res.status(400).json({ error: 'wl_competition_id and results array required' });
        }
        // Find event
        const event = await resolveOrCreateEventFromWLCompetition(supabase, wl_competition_id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        const processedResults = [];
        for (const result of results) {
            // Find registration
            const { data: registration } = await supabase
                .from('event_registrations')
                .select('id')
                .eq('event_id', event.id)
                .or(`wl_athlete_id.eq.${result.wl_athlete_id},id.eq.${result.wl_athlete_id}`)
                .single();
            if (!registration)
                continue;
            // Update result with final rankings and awards
            const { data: updatedResult, error } = await supabase
                .from('competition_results')
                .upsert({
                registration_id: registration.id,
                event_id: event.id,
                best_snatch: result.best_snatch,
                best_clean_jerk: result.best_clean_jerk,
                total: result.total,
                sinclair_score: result.sinclair_score,
                category_rank: result.category_rank,
                overall_rank: result.overall_rank,
                session_rank: result.session_rank,
                medals: result.medals || { gold: false, silver: false, bronze: false },
                awards: result.awards || [],
                records_broken: result.records_broken || [],
                updated_at: new Date().toISOString()
            }, {
                onConflict: 'registration_id,event_id'
            })
                .select()
                .single();
            if (!error) {
                processedResults.push(updatedResult);
            }
        }
        // Update event status
        await supabase
            .from('events')
            .update({
            competition_status: 'completed',
            event_status: 'completed',
            last_sync_at: new Date().toISOString()
        })
            .eq('id', event.id);
        // Log sync
        await supabase.from('sync_log').insert({
            event_id: event.id,
            sync_type: 'results_sync',
            direction: 'wl_to_website',
            status: 'success',
            request_data: { results_count: results.length },
            response_data: { processed_count: processedResults.length },
            sync_duration: Date.now() - startTime
        });
        res.json({
            success: true,
            message: `Final results recorded for ${processedResults.length} athletes`,
            processed_results: processedResults
        });
    }
    catch (error) {
        console.error('Error receiving final results:', error);
        await supabase.from('sync_log').insert({
            sync_type: 'results_sync',
            direction: 'wl_to_website',
            status: 'failed',
            request_data: req.body,
            error_message: error.message,
            sync_duration: Date.now() - startTime
        });
        res.status(500).json({ error: 'Failed to process final results', details: error.message });
    }
};
exports.receiveFinalResults = receiveFinalResults;
// ==================== LIVE COMPETITION STATE ====================
/**
 * Update live competition state (current athlete, timer, etc.)
 * POST /api/wl-system/sync/live-state
 */
const updateLiveCompetitionState = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wl_competition_id, current_session, current_group, current_lift_type, current_athlete_wl_id, current_athlete_name, current_attempt_number, current_weight, timer_running, timer_remaining, referee_decisions, next_athlete_wl_id, next_athlete_name, next_weight, lifting_order } = req.body;
        // Find event
        const event = await resolveOrCreateEventFromWLCompetition(supabase, wl_competition_id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        // Get current and next athlete registration IDs
        let current_athlete_id = null;
        let next_athlete_id = null;
        if (current_athlete_wl_id) {
            const { data: currentReg } = await supabase
                .from('event_registrations')
                .select('id')
                .eq('event_id', event.id)
                .or(`wl_athlete_id.eq.${current_athlete_wl_id},id.eq.${current_athlete_wl_id}`)
                .single();
            current_athlete_id = currentReg?.id;
        }
        if (next_athlete_wl_id) {
            const { data: nextReg } = await supabase
                .from('event_registrations')
                .select('id')
                .eq('event_id', event.id)
                .or(`wl_athlete_id.eq.${next_athlete_wl_id},id.eq.${next_athlete_wl_id}`)
                .single();
            next_athlete_id = nextReg?.id;
        }
        // Upsert live state
        const { data, error } = await supabase
            .from('live_competition_state')
            .upsert({
            event_id: event.id,
            current_session,
            current_group,
            current_lift_type,
            current_athlete_id,
            current_athlete_name,
            current_attempt_number,
            current_weight,
            timer_running: timer_running || false,
            timer_started_at: timer_running ? new Date().toISOString() : null,
            timer_remaining,
            referee_decisions,
            next_athlete_id,
            next_athlete_name,
            next_weight,
            lifting_order,
            is_active: true,
            last_update: new Date().toISOString(),
            updated_at: new Date().toISOString()
        }, {
            onConflict: 'event_id'
        })
            .select()
            .single();
        if (error)
            throw error;
        res.json({
            success: true,
            message: 'Live state updated',
            state: data
        });
    }
    catch (error) {
        console.error('Error updating live state:', error);
        res.status(500).json({ error: 'Failed to update live state', details: error.message });
    }
};
exports.updateLiveCompetitionState = updateLiveCompetitionState;
/**
 * Sync available sessions/groups from WL-System for live scoreboard selectors
 * POST /api/wl-system/sync/sessions
 */
const syncCompetitionSessions = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wl_competition_id, sessions } = req.body;
        if (!wl_competition_id || !Array.isArray(sessions)) {
            return res.status(400).json({ error: 'wl_competition_id and sessions array are required' });
        }
        const resolvedEvent = await resolveOrCreateEventFromWLCompetition(supabase, wl_competition_id);
        if (!resolvedEvent?.id) {
            return res.status(404).json({ error: 'Event not found for wl_competition_id' });
        }
        const { data: event, error: eventError } = await supabase
            .from('events')
            .select('id, wl_system_config')
            .eq('id', resolvedEvent.id)
            .single();
        if (eventError || !event) {
            return res.status(404).json({ error: 'Event not found for wl_competition_id' });
        }
        const sanitizedSessions = sessions
            .filter((s) => s && (typeof s.session_number === 'number' || typeof s.session_number === 'string'))
            .map((s) => ({
            id: s.id || null,
            name: s.name || null,
            status: s.status || null,
            session_number: typeof s.session_number === 'number' ? s.session_number : parseInt(s.session_number, 10),
            group_number: s.group_number ? String(s.group_number) : null,
        }))
            .filter((s) => Number.isFinite(s.session_number));
        const existingConfig = event.wl_system_config || {};
        const nextConfig = {
            ...existingConfig,
            live_sessions: sanitizedSessions,
            live_sessions_last_sync: new Date().toISOString(),
        };
        const { error: updateError } = await supabase
            .from('events')
            .update({
            wl_system_config: nextConfig,
            last_sync_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        })
            .eq('id', event.id);
        if (updateError)
            throw updateError;
        return res.json({
            success: true,
            event_id: event.id,
            synced_sessions: sanitizedSessions.length,
        });
    }
    catch (error) {
        console.error('Error syncing competition sessions:', error);
        return res.status(500).json({ error: 'Failed to sync sessions', details: error.message });
    }
};
exports.syncCompetitionSessions = syncCompetitionSessions;
// ==================== QUERY ENDPOINTS ====================
/**
 * Get sync status for an event
 * GET /api/wl-system/sync/status/:eventId
 */
const getSyncStatus = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { eventId } = req.params;
        const { data: event, error } = await supabase
            .from('events')
            .select('id, title, wl_system_competition_id, sync_status, last_sync_at, competition_status')
            .eq('id', eventId)
            .single();
        if (error || !event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        // Get sync logs
        const { data: logs } = await supabase
            .from('sync_log')
            .select('*')
            .eq('event_id', eventId)
            .order('created_at', { ascending: false })
            .limit(10);
        // Get registration sync status
        const { data: syncedRegs } = await supabase
            .from('event_registrations')
            .select('id, sync_to_wl_system, synced_at, wl_athlete_id')
            .eq('event_id', eventId)
            .eq('sync_to_wl_system', true);
        res.json({
            event,
            sync_logs: logs || [],
            synced_registrations: syncedRegs?.length || 0,
            is_linked: !!event.wl_system_competition_id
        });
    }
    catch (error) {
        console.error('Error getting sync status:', error);
        res.status(500).json({ error: 'Failed to get sync status', details: error.message });
    }
};
exports.getSyncStatus = getSyncStatus;
/**
 * Get live scoreboard data
 * GET /api/wl-system/scoreboard/:eventId
 */
const getLiveScoreboard = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { eventId } = req.params;
        const { session, group, category } = req.query;
        let resolvedEventId = eventId;
        const { data: resolvedEvent } = await supabase
            .from('events')
            .select('id')
            .or(`id.eq.${eventId},wl_system_competition_id.eq.${eventId}`)
            .single();
        if (resolvedEvent?.id) {
            resolvedEventId = resolvedEvent.id;
        }
        else {
            const autoResolved = await resolveOrCreateEventFromWLCompetition(supabase, eventId);
            if (autoResolved?.id) {
                resolvedEventId = autoResolved.id;
            }
        }
        const isMissingTableError = (err, tableName) => {
            const msg = (err?.message || '').toLowerCase();
            return msg.includes('schema cache') && msg.includes(`public.${tableName}`.toLowerCase());
        };
        let query = supabase
            .from('live_scoreboard')
            .select('*')
            .eq('event_id', resolvedEventId);
        if (session)
            query = query.eq('session_number', parseInt(session));
        if (group)
            query = query.eq('group_number', group);
        if (category)
            query = query.eq('weight_category', category);
        const { data, error } = await query.order('lot_number', { ascending: true });
        let scoreboardRows = data || [];
        if (error) {
            if (!isMissingTableError(error, 'live_scoreboard')) {
                throw error;
            }
            // Fallback for deployments without live_scoreboard table.
            const { data: registrations } = await supabase
                .from('event_registrations')
                .select('id, lot_number, session_number, group_number, weight_category, club_name, users:user_id(name)')
                .eq('event_id', resolvedEventId);
            const regList = registrations || [];
            const filteredRegs = regList.filter((reg) => {
                if (session && reg.session_number !== parseInt(session, 10))
                    return false;
                if (group && String(reg.group_number || '') !== String(group))
                    return false;
                if (category && String(reg.weight_category || '') !== String(category))
                    return false;
                return true;
            });
            const registrationIds = filteredRegs.map((reg) => reg.id);
            if (registrationIds.length > 0) {
                const { data: results, error: resultsError } = await supabase
                    .from('competition_results')
                    .select('*')
                    .eq('event_id', resolvedEventId)
                    .in('registration_id', registrationIds);
                if (resultsError && !isMissingTableError(resultsError, 'competition_results')) {
                    throw resultsError;
                }
                const regById = filteredRegs.reduce((acc, reg) => {
                    acc[reg.id] = reg;
                    return acc;
                }, {});
                scoreboardRows = (results || []).map((result) => {
                    const reg = regById[result.registration_id] || {};
                    return {
                        registration_id: result.registration_id,
                        athlete_name: reg?.users?.name || 'Athlete',
                        weight_category: reg.weight_category || null,
                        lot_number: reg.lot_number || null,
                        session_number: reg.session_number || null,
                        group_number: reg.group_number || null,
                        club_name: reg.club_name || null,
                        snatch_1_weight: result.snatch_1_weight || null,
                        snatch_1_result: result.snatch_1_result || null,
                        snatch_2_weight: result.snatch_2_weight || null,
                        snatch_2_result: result.snatch_2_result || null,
                        snatch_3_weight: result.snatch_3_weight || null,
                        snatch_3_result: result.snatch_3_result || null,
                        best_snatch: result.best_snatch || null,
                        clean_jerk_1_weight: result.clean_jerk_1_weight || null,
                        clean_jerk_1_result: result.clean_jerk_1_result || null,
                        clean_jerk_2_weight: result.clean_jerk_2_weight || null,
                        clean_jerk_2_result: result.clean_jerk_2_result || null,
                        clean_jerk_3_weight: result.clean_jerk_3_weight || null,
                        clean_jerk_3_result: result.clean_jerk_3_result || null,
                        best_clean_jerk: result.best_clean_jerk || null,
                        total: result.total || null,
                        sinclair_score: result.sinclair_score || null,
                        category_rank: result.category_rank || null,
                        medals: result.medals || null,
                    };
                });
                scoreboardRows = scoreboardRows.sort((a, b) => {
                    const aLot = a.lot_number ?? Number.MAX_SAFE_INTEGER;
                    const bLot = b.lot_number ?? Number.MAX_SAFE_INTEGER;
                    return aLot - bLot;
                });
            }
            else {
                scoreboardRows = [];
            }
        }
        // Get live state
        const { data: liveState, error: liveStateError } = await supabase
            .from('live_competition_state')
            .select('*')
            .eq('event_id', resolvedEventId)
            .eq('is_active', true)
            .single();
        if (liveStateError && !isMissingTableError(liveStateError, 'live_competition_state') && liveStateError.code !== 'PGRST116') {
            throw liveStateError;
        }
        // Build session/group options for UI selectors even before attempts start
        const sessions = new Set();
        const groupsBySession = {};
        const { data: eventMeta } = await supabase
            .from('events')
            .select('wl_system_config')
            .eq('id', resolvedEventId)
            .single();
        const configuredSessions = Array.isArray(eventMeta?.wl_system_config?.live_sessions)
            ? eventMeta.wl_system_config.live_sessions
            : [];
        configuredSessions.forEach((item) => {
            const sessionNumber = typeof item?.session_number === 'number'
                ? item.session_number
                : parseInt(item?.session_number, 10);
            if (Number.isFinite(sessionNumber)) {
                sessions.add(sessionNumber);
                const sessionKey = String(sessionNumber);
                const groupValue = item?.group_number ? String(item.group_number) : '';
                if (groupValue) {
                    if (!groupsBySession[sessionKey]) {
                        groupsBySession[sessionKey] = [];
                    }
                    if (!groupsBySession[sessionKey].includes(groupValue)) {
                        groupsBySession[sessionKey].push(groupValue);
                    }
                }
            }
        });
        (scoreboardRows || []).forEach((row) => {
            if (typeof row.session_number === 'number') {
                sessions.add(row.session_number);
            }
            const sessionKey = String(row.session_number || '');
            const groupValue = row.group_number ? String(row.group_number) : '';
            if (sessionKey && groupValue) {
                if (!groupsBySession[sessionKey]) {
                    groupsBySession[sessionKey] = [];
                }
                if (!groupsBySession[sessionKey].includes(groupValue)) {
                    groupsBySession[sessionKey].push(groupValue);
                }
            }
        });
        // Include assigned sessions from registrations if scoreboard rows are not present yet
        const { data: registrationSessions } = await supabase
            .from('event_registrations')
            .select('session_number')
            .eq('event_id', resolvedEventId)
            .not('session_number', 'is', null);
        (registrationSessions || []).forEach((row) => {
            if (typeof row.session_number === 'number') {
                sessions.add(row.session_number);
            }
        });
        if (liveState?.current_session && typeof liveState.current_session === 'number') {
            sessions.add(liveState.current_session);
        }
        const available_sessions = Array.from(sessions).sort((a, b) => a - b);
        Object.keys(groupsBySession).forEach((sessionKey) => {
            groupsBySession[sessionKey] = groupsBySession[sessionKey].sort((a, b) => a.localeCompare(b));
        });
        res.json({
            event_id: resolvedEventId,
            scoreboard: scoreboardRows || [],
            live_state: liveState || null,
            available_sessions,
            available_groups_by_session: groupsBySession,
        });
    }
    catch (error) {
        console.error('Error getting live scoreboard:', error);
        res.status(500).json({ error: 'Failed to get scoreboard', details: error.message });
    }
};
exports.getLiveScoreboard = getLiveScoreboard;
/**
 * Get aggregate live events feed for live hub/home/nav
 * GET /api/wl-system/live/events
 */
const getLiveEventsFeed = async (_req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { data: competitions, error } = await supabase
            .from('competitions')
            .select('*')
            .eq('is_published', true)
            .order('date', { ascending: true });
        if (error)
            throw error;
        const competitionIds = (competitions || []).map((c) => c.id);
        let syncStatusByCompetitionId = {};
        if (competitionIds.length > 0) {
            const { data: syncedEvents } = await supabase
                .from('events')
                .select('wl_system_competition_id, competition_status')
                .in('wl_system_competition_id', competitionIds);
            syncStatusByCompetitionId = (syncedEvents || []).reduce((acc, item) => {
                if (item?.wl_system_competition_id && item?.competition_status) {
                    acc[item.wl_system_competition_id] = item.competition_status;
                }
                return acc;
            }, {});
        }
        const now = new Date();
        const mapCompetition = (comp) => ({
            id: comp.id,
            title: comp.name || comp.title,
            slug: comp.slug || `competition-${comp.id}`,
            location: comp.location,
            venue: comp.venue || null,
            start_date: comp.start_date || comp.date,
            end_date: comp.end_date || null,
            status: syncStatusByCompetitionId[comp.id] || comp.status,
            cover_image: comp.cover_image || comp.image_url || null,
        });
        const all = (competitions || []).map(mapCompetition);
        const isLiveStatus = (status) => ['in_progress', 'live', 'active', 'ongoing'].includes((status || '').toLowerCase());
        const isCompletedStatus = (status) => ['completed', 'finished'].includes((status || '').toLowerCase());
        const isUpcomingStatus = (status) => ['scheduled', 'registration_open', 'entries_closed', 'upcoming'].includes((status || '').toLowerCase());
        const live_now = all.filter((event) => isLiveStatus(event.status));
        const completed = all.filter((event) => isCompletedStatus(event.status));
        const upcoming = all.filter((event) => {
            if (live_now.some((liveEvent) => liveEvent.id === event.id))
                return false;
            if (completed.some((doneEvent) => doneEvent.id === event.id))
                return false;
            const start = event.start_date ? new Date(event.start_date) : null;
            if (start && !Number.isNaN(start.getTime()) && start >= now)
                return true;
            return isUpcomingStatus(event.status);
        });
        res.json({
            last_updated: new Date().toISOString(),
            live_now,
            upcoming,
            completed,
        });
    }
    catch (error) {
        console.error('Error getting live events feed:', error);
        res.status(500).json({ error: 'Failed to get live events feed', details: error.message });
    }
};
exports.getLiveEventsFeed = getLiveEventsFeed;
