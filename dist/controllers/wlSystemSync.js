"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLiveEventsFeed = exports.getLiveScoreboard = exports.getSyncStatus = exports.syncCompetitionSessions = exports.receiveAthleteStatusUpdate = exports.updateLiveCompetitionState = exports.receiveFinalResults = exports.receiveLiveResults = exports.syncRegistrationsToWLSystem = exports.updateCompetitionStatus = exports.syncCompetitionFromWLSystem = void 0;
const db_1 = require("../utils/db");
const websocket_1 = require("../services/websocket");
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
    const { data: createdEvent } = await supabase
        .from('events')
        .insert({
        wl_system_competition_id: wlCompetitionId,
        title: competition?.name || `Competition ${wlCompetitionId.slice(0, 8)}`,
        location: competition?.location || null,
        start_date: competition?.date || new Date().toISOString(),
        end_date: competition?.end_date || competition?.date || null,
        event_status: competition?.status || 'upcoming',
        competition_status: 'scheduled',
        sync_status: 'synced',
        cover_image: competition?.image_url || null,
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
 * Webhook endpoint: WL-System athlete status updates (DQ / reinstated)
 * POST /api/wl-system/sync/athlete-status
 */
const receiveAthleteStatusUpdate = async (req, res) => {
    const supabase = (0, db_1.getSupabaseClient)();
    try {
        const { wl_competition_id, wl_athlete_id, athlete_id, registration_id, status, is_dq, } = req.body || {};
        if (!wl_competition_id) {
            return res.status(400).json({ error: 'Missing required field: wl_competition_id' });
        }
        const event = await resolveOrCreateEventFromWLCompetition(supabase, wl_competition_id);
        if (!event?.id) {
            return res.status(404).json({ error: 'Event not found for wl_competition_id' });
        }
        const normalizedStatus = String(status || '').toLowerCase();
        const dqValue = typeof is_dq === 'boolean'
            ? is_dq
            : normalizedStatus === 'dq' || normalizedStatus === 'disqualified';
        let resolvedAthleteId = athlete_id || null;
        let resolvedRegistrationId = registration_id || null;
        // Resolve by WL athlete id when provided.
        if (!resolvedAthleteId && wl_athlete_id) {
            const { data: athleteByWl } = await supabase
                .from('athletes')
                .select('id, registration_id')
                .or(`wl_athlete_id.eq.${wl_athlete_id},id.eq.${wl_athlete_id}`)
                .single();
            if (athleteByWl?.id) {
                resolvedAthleteId = athleteByWl.id;
                resolvedRegistrationId = resolvedRegistrationId || athleteByWl.registration_id || null;
            }
        }
        // Resolve athlete id from registration id when only registration is known.
        if (!resolvedAthleteId && resolvedRegistrationId) {
            const { data: athleteByReg } = await supabase
                .from('athletes')
                .select('id')
                .eq('registration_id', resolvedRegistrationId)
                .single();
            resolvedAthleteId = athleteByReg?.id || null;
        }
        // Best-effort write to athletes.is_dq (column may not exist in some environments).
        if (resolvedAthleteId) {
            const { error: athleteUpdateError } = await supabase
                .from('athletes')
                .update({ is_dq: dqValue, updated_at: new Date().toISOString() })
                .eq('id', resolvedAthleteId);
            if (athleteUpdateError && !String(athleteUpdateError.message || '').includes('column')) {
                throw athleteUpdateError;
            }
        }
        // Keep event registration status aligned when registration is known.
        if (resolvedRegistrationId) {
            const nextStatus = dqValue ? 'disqualified' : 'approved';
            await supabase
                .from('event_registrations')
                .update({ status: nextStatus, updated_at: new Date().toISOString() })
                .eq('id', resolvedRegistrationId);
        }
        // Push immediate update to live scoreboard clients.
        await (0, websocket_1.broadcastLiveUpdate)(event.id, 'athlete_update', {
            athlete_id: resolvedAthleteId,
            registration_id: resolvedRegistrationId,
            is_dq: dqValue,
            status: dqValue ? 'disqualified' : 'approved',
            updated_at: new Date().toISOString(),
        });
        return res.json({
            message: 'Athlete status synced',
            event_id: event.id,
            athlete_id: resolvedAthleteId,
            registration_id: resolvedRegistrationId,
            is_dq: dqValue,
        });
    }
    catch (error) {
        console.error('Error syncing athlete status:', error);
        return res.status(500).json({ error: 'Failed to sync athlete status', details: error.message });
    }
};
exports.receiveAthleteStatusUpdate = receiveAthleteStatusUpdate;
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
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
        res.set('Surrogate-Control', 'no-store');
        const { eventId } = req.params;
        let { session, group, category } = req.query;
        const resolvedEventId = eventId;
        const { data: comp } = await supabase.from('competitions').select('id').eq('id', resolvedEventId).single();
        if (!comp) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        const { data: rawSessions } = await supabase
            .from('sessions')
            .select('*')
            .eq('competition_id', resolvedEventId)
            .order('created_at', { ascending: true });
        const sessions = rawSessions || [];
        const sessionMap = new Map();
        sessions.forEach((s, i) => sessionMap.set(s.id, { ...s, index: i + 1 }));
        const normalizeWeightClass = (value) => {
            if (value === null || value === undefined)
                return null;
            const normalized = String(value)
                .toLowerCase()
                .replace(/kg/g, '')
                .replace(/\s+/g, '')
                .trim();
            return normalized || null;
        };
        const getSessionWeightClassSet = (sessionItem) => {
            const set = new Set();
            if (Array.isArray(sessionItem.weight_classes)) {
                sessionItem.weight_classes
                    .map((c) => normalizeWeightClass(c))
                    .filter(Boolean)
                    .forEach((c) => set.add(c));
            }
            const single = normalizeWeightClass(sessionItem.weight_category);
            if (single)
                set.add(single);
            return set;
        };
        const getResolvedSessionId = (entry) => {
            if (entry.session_id)
                return entry.session_id;
            const wc = normalizeWeightClass(entry.weight_category || entry.confirmed_weight_category);
            if (!wc)
                return null;
            for (const s of sessions) {
                const sessionWcs = getSessionWeightClassSet(s);
                if (sessionWcs.has(wc))
                    return s.id;
            }
            return null;
        };
        const isEligibleForTechnicalPanel = (athlete, resolvedSessionId) => {
            const hasWeighIn = !!(athlete.weigh_in_completed_at ||
                athlete.weighed_in === true ||
                athlete.weigh_in_status === 'completed');
            return hasWeighIn && !!resolvedSessionId;
        };
        let regQuery = supabase
            .from('event_registrations')
            .select('*, users:user_id(name)')
            .eq('competition_id', resolvedEventId)
            .not('status', 'eq', 'withdrawn');
        const { data: rawRegs } = await regQuery;
        const registrations = rawRegs || [];
        const registrationIds = registrations.map((r) => r.id);
        let realAthletes = [];
        if (registrationIds.length > 0) {
            const athleteSelectWithDq = 'id, name, weight_category, lot_number, start_number, session_id, registration_id, team_id, opening_snatch, opening_clean_jerk, weigh_in_completed_at, weighed_in, body_weight, body_weight_kg, is_dq';
            const athleteSelectBase = 'id, name, weight_category, lot_number, start_number, session_id, registration_id, team_id, opening_snatch, opening_clean_jerk, weigh_in_completed_at, weighed_in, body_weight, body_weight_kg';
            const { data: athleteRowsWithDq, error: athleteRowsWithDqError } = await supabase
                .from('athletes')
                .select(athleteSelectWithDq)
                .in('registration_id', registrationIds);
            if (athleteRowsWithDqError) {
                console.warn('Athletes query with is_dq failed, retrying without is_dq column:', athleteRowsWithDqError.message);
                const { data: athleteRowsBase, error: athleteRowsBaseError } = await supabase
                    .from('athletes')
                    .select(athleteSelectBase)
                    .in('registration_id', registrationIds);
                if (athleteRowsBaseError) {
                    throw athleteRowsBaseError;
                }
                realAthletes = athleteRowsBase || [];
            }
            else {
                realAthletes = athleteRowsWithDq || [];
            }
        }
        // Athletes added directly in WL-System's Technical Panel have no
        // event_registrations row at all (registration_id is null) — they were
        // never invisible by design, just unreachable via the registration-based
        // lookup above. Pull them in directly by session_id instead, since
        // WL-System always sets that field itself (no weight-class guessing
        // needed). Dedup against the registration-based set by athlete id.
        const sessionIds = sessions.map((s) => s.id);
        let directSessionAthletes = [];
        if (sessionIds.length > 0) {
            const athleteSelectWithDq = 'id, name, weight_category, lot_number, start_number, session_id, registration_id, team_id, opening_snatch, opening_clean_jerk, weigh_in_completed_at, weighed_in, body_weight, body_weight_kg, is_dq';
            const athleteSelectBase = 'id, name, weight_category, lot_number, start_number, session_id, registration_id, team_id, opening_snatch, opening_clean_jerk, weigh_in_completed_at, weighed_in, body_weight, body_weight_kg';
            const { data: directRowsWithDq, error: directRowsWithDqError } = await supabase
                .from('athletes')
                .select(athleteSelectWithDq)
                .in('session_id', sessionIds);
            if (directRowsWithDqError) {
                const { data: directRowsBase } = await supabase
                    .from('athletes')
                    .select(athleteSelectBase)
                    .in('session_id', sessionIds);
                directSessionAthletes = directRowsBase || [];
            }
            else {
                directSessionAthletes = directRowsWithDq || [];
            }
        }
        const seenAthleteIds = new Set(realAthletes.map((a) => a.id));
        for (const athlete of directSessionAthletes) {
            if (!seenAthleteIds.has(athlete.id)) {
                realAthletes.push(athlete);
                seenAthleteIds.add(athlete.id);
            }
        }
        const regById = new Map(registrations.map((r) => [r.id, r]));
        let sourceRows = [];
        if (realAthletes.length > 0) {
            sourceRows = realAthletes.map((athlete) => {
                const reg = regById.get(athlete.registration_id);
                const resolvedSessionId = getResolvedSessionId(athlete);
                const rawBodyWeight = athlete.body_weight ?? athlete.body_weight_kg ?? null;
                const bodyWeight = rawBodyWeight !== null && rawBodyWeight !== undefined
                    ? Number(rawBodyWeight)
                    : null;
                return {
                    id: athlete.id,
                    registration_id: athlete.registration_id,
                    athlete_name: athlete.name,
                    weight_category: athlete.weight_category,
                    lot_number: athlete.lot_number || athlete.start_number || null,
                    start_number: athlete.start_number || null,
                    body_weight: Number.isFinite(bodyWeight) ? bodyWeight : null,
                    group_number: reg?.group_number || null,
                    club_name: reg?.club_name || null,
                    opening_snatch: athlete.opening_snatch || null,
                    opening_clean_jerk: athlete.opening_clean_jerk || null,
                    is_dq: athlete.is_dq === true,
                    session_id: resolvedSessionId,
                    eligible_for_technical_panel: isEligibleForTechnicalPanel(athlete, resolvedSessionId),
                };
            }).filter((row) => row.eligible_for_technical_panel);
        }
        const filteredRows = sourceRows.filter((row) => {
            let match = true;
            if (session && session !== 'all') {
                const sMeta = sessionMap.get(row.session_id);
                if (!sMeta || sMeta.index !== parseInt(session, 10))
                    match = false;
            }
            if (group && group !== 'all' && String(row.group_number || '') !== String(group))
                match = false;
            if (category && category !== 'all' && String(row.weight_category || '') !== String(category))
                match = false;
            return match;
        });
        const available_groups_by_session = {};
        sourceRows.forEach((row) => {
            const sMeta = sessionMap.get(row.session_id);
            if (!sMeta?.index)
                return;
            const groupNumber = row.group_number ? String(row.group_number) : null;
            if (!groupNumber)
                return;
            if (!available_groups_by_session[sMeta.index]) {
                available_groups_by_session[sMeta.index] = [];
            }
            if (!available_groups_by_session[sMeta.index].includes(groupNumber)) {
                available_groups_by_session[sMeta.index].push(groupNumber);
            }
        });
        Object.keys(available_groups_by_session).forEach((key) => {
            available_groups_by_session[Number(key)].sort((a, b) => a.localeCompare(b));
        });
        let scoreboardRows = [];
        if (filteredRows.length > 0) {
            const athleteIds = filteredRows.map((r) => r.id);
            const registrationIds = filteredRows
                .map((r) => r.registration_id)
                .filter((id) => !!id);
            const { data: attemptsData } = await supabase
                .from('attempts')
                .select('*')
                .in('athlete_id', athleteIds)
                .order('attempt_number', { ascending: true });
            const { data: competitionResultsData } = await supabase
                .from('competition_results')
                .select('*')
                .eq('event_id', resolvedEventId)
                .in('registration_id', registrationIds);
            const attempts = attemptsData || [];
            const competitionResults = competitionResultsData || [];
            const resultsByRegistrationId = new Map(competitionResults.map((result) => [String(result.registration_id), result]));
            const athleteAttempts = new Map();
            athleteIds.forEach(id => athleteAttempts.set(id, { snatched: [], cj: [] }));
            const attemptTimestamp = (atm) => {
                const updated = atm?.updated_at ? new Date(atm.updated_at).getTime() : 0;
                const created = atm?.created_at ? new Date(atm.created_at).getTime() : 0;
                return Math.max(updated || 0, created || 0, 0);
            };
            const compareAttempts = (a, b) => {
                const tsA = attemptTimestamp(a);
                const tsB = attemptTimestamp(b);
                if (tsA !== tsB)
                    return tsA - tsB;
                return (a?.id || '').localeCompare(b?.id || '');
            };
            const isResolvedAttemptResult = (value) => {
                const normalized = String(value || '').toLowerCase().trim().replace(/\s+/g, '_').replace(/-/g, '_');
                return normalized.length > 0 && normalized !== 'pending';
            };
            const pickLatestByAttemptNumber = (rows) => {
                const byNumber = new Map();
                rows.forEach((row) => {
                    const num = Number(row?.attempt_number);
                    if (!num || num < 1 || num > 3)
                        return;
                    if (!byNumber.has(num))
                        byNumber.set(num, []);
                    byNumber.get(num).push(row);
                });
                const chosen = new Map();
                byNumber.forEach((attemptRows, num) => {
                    const resolvedRows = attemptRows.filter((row) => isResolvedAttemptResult(row?.result));
                    const pool = resolvedRows.length > 0 ? resolvedRows : attemptRows;
                    const latest = pool.slice().sort((a, b) => compareAttempts(b, a))[0] || null;
                    if (latest)
                        chosen.set(num, latest);
                });
                return [1, 2, 3].map((num) => chosen.get(num) || null);
            };
            attempts.forEach(atm => {
                const entry = athleteAttempts.get(atm.athlete_id);
                if (!entry)
                    return;
                if (atm.lift_type === 'snatch')
                    entry.snatched.push(atm);
                if (atm.lift_type === 'clean_and_jerk' || atm.lift_type === 'clean_jerk')
                    entry.cj.push(atm);
            });
            scoreboardRows = filteredRows.map((row) => {
                const atts = athleteAttempts.get(row.id) || { snatched: [], cj: [] };
                const [sn1Latest, sn2Latest, sn3Latest] = pickLatestByAttemptNumber(atts.snatched || []);
                const [cj1Latest, cj2Latest, cj3Latest] = pickLatestByAttemptNumber(atts.cj || []);
                const sn1 = sn1Latest || (row.opening_snatch ? { weight: row.opening_snatch, result: 'pending' } : {});
                const sn2 = sn2Latest || {};
                const sn3 = sn3Latest || {};
                const cj1 = cj1Latest || (row.opening_clean_jerk ? { weight: row.opening_clean_jerk, result: 'pending' } : {});
                const cj2 = cj2Latest || {};
                const cj3 = cj3Latest || {};
                const resultRow = resultsByRegistrationId.get(String(row.registration_id || '')) || null;
                const normalizeResult = (value) => String(value || '').toLowerCase().trim().replace(/\s+/g, '_').replace(/-/g, '_');
                const normalizeAttemptResult = (value) => {
                    const normalized = normalizeResult(value);
                    if (normalized === 'good' || normalized === 'good_lift' || normalized === 'success')
                        return 'good_lift';
                    if (normalized === 'no_lift' || normalized === 'bad' || normalized === 'fail' || normalized === 'failed')
                        return 'no_lift';
                    if (normalized === 'not_attempted' || normalized === 'na')
                        return 'not_attempted';
                    if (!normalized)
                        return null;
                    return normalized;
                };
                const isGoodLift = (value) => {
                    const normalized = normalizeResult(value);
                    return normalized === 'good' || normalized === 'good_lift' || normalized === 'success';
                };
                const getNumeric = (value) => {
                    const parsed = Number(value);
                    return Number.isFinite(parsed) ? parsed : 0;
                };
                const pickDisplayAttempt = (fallbackAttempt, resultWeight, resultValue) => {
                    // Always prefer latest attempt data from WL-System session operations.
                    const attemptWeight = Number(fallbackAttempt?.weight ?? fallbackAttempt?.requested_weight);
                    const hasAttemptWeight = Number.isFinite(attemptWeight) && attemptWeight > 0;
                    if (fallbackAttempt && hasAttemptWeight) {
                        return {
                            weight: attemptWeight,
                            result: normalizeAttemptResult(fallbackAttempt.result),
                        };
                    }
                    const numericResultWeight = Number(resultWeight);
                    const hasValidResultWeight = Number.isFinite(numericResultWeight) && numericResultWeight > 0;
                    if (hasValidResultWeight) {
                        return {
                            weight: numericResultWeight,
                            result: normalizeAttemptResult(resultValue),
                        };
                    }
                    return {};
                };
                const sn1Display = pickDisplayAttempt(sn1, resultRow?.snatch_1_weight, resultRow?.snatch_1_result);
                const sn2Display = pickDisplayAttempt(sn2, resultRow?.snatch_2_weight, resultRow?.snatch_2_result);
                const sn3Display = pickDisplayAttempt(sn3, resultRow?.snatch_3_weight, resultRow?.snatch_3_result);
                const cj1Display = pickDisplayAttempt(cj1, resultRow?.clean_jerk_1_weight, resultRow?.clean_jerk_1_result);
                const cj2Display = pickDisplayAttempt(cj2, resultRow?.clean_jerk_2_weight, resultRow?.clean_jerk_2_result);
                const cj3Display = pickDisplayAttempt(cj3, resultRow?.clean_jerk_3_weight, resultRow?.clean_jerk_3_result);
                const calculatedBestSnatch = Math.max(0, ...[sn1Display, sn2Display, sn3Display]
                    .filter((a) => a && isGoodLift(a.result))
                    .map((a) => getNumeric(a.weight ?? a.requested_weight)));
                const calculatedBestCj = Math.max(0, ...[cj1Display, cj2Display, cj3Display]
                    .filter((a) => a && isGoodLift(a.result))
                    .map((a) => getNumeric(a.weight ?? a.requested_weight)));
                const bestSnatch = Math.max(getNumeric(resultRow?.best_snatch), calculatedBestSnatch);
                const bestCj = Math.max(getNumeric(resultRow?.best_clean_jerk), calculatedBestCj);
                const storedTotal = getNumeric(resultRow?.total);
                const total = storedTotal > 0 ? storedTotal : (bestSnatch > 0 && bestCj > 0 ? bestSnatch + bestCj : 0);
                const sMeta = sessionMap.get(row.session_id);
                return {
                    registration_id: row.id,
                    source_registration_id: row.registration_id || null,
                    athlete_id: row.id,
                    athlete_name: row.athlete_name || null,
                    weight_category: row.weight_category,
                    lot_number: row.lot_number,
                    start_number: row.start_number,
                    body_weight: row.body_weight,
                    session_number: sMeta ? sMeta.index : null,
                    group_number: row.group_number,
                    club_name: row.club_name,
                    is_dq: row.is_dq === true,
                    snatch_1_weight: sn1Display.weight,
                    snatch_1_result: sn1Display.result,
                    snatch_2_weight: sn2Display.weight,
                    snatch_2_result: sn2Display.result,
                    snatch_3_weight: sn3Display.weight,
                    snatch_3_result: sn3Display.result,
                    best_snatch: bestSnatch > 0 ? bestSnatch : null,
                    clean_jerk_1_weight: cj1Display.weight,
                    clean_jerk_1_result: cj1Display.result,
                    clean_jerk_2_weight: cj2Display.weight,
                    clean_jerk_2_result: cj2Display.result,
                    clean_jerk_3_weight: cj3Display.weight,
                    clean_jerk_3_result: cj3Display.result,
                    best_clean_jerk: bestCj > 0 ? bestCj : null,
                    total: total > 0 ? total : null,
                    category_rank: getNumeric(resultRow?.category_rank) > 0 ? getNumeric(resultRow?.category_rank) : null,
                    medals: resultRow?.medals || { gold: false, silver: false, bronze: false },
                };
            }).sort((a, b) => (a.lot_number || 9999) - (b.lot_number || 9999));
            // Canonical category ranks aligned with Technical Panel logic:
            // total desc, bodyweight asc, start_number asc, then lot/name.
            const rowsWithRanks = scoreboardRows.map((row) => ({
                ...row,
                category_rank: null,
            }));
            const groups = new Map();
            rowsWithRanks.forEach((row) => {
                const key = `${row.session_number || 'unknown'}::${String(row.weight_category || '').trim()}`;
                if (!groups.has(key))
                    groups.set(key, []);
                groups.get(key).push(row);
            });
            groups.forEach((groupRows) => {
                const ranked = groupRows
                    .filter((row) => row.is_dq !== true && Number(row.total || 0) > 0)
                    .sort((a, b) => {
                    const totalA = Number(a.total || 0);
                    const totalB = Number(b.total || 0);
                    if (totalA !== totalB)
                        return totalB - totalA;
                    const bodyA = a.body_weight ?? Number.MAX_SAFE_INTEGER;
                    const bodyB = b.body_weight ?? Number.MAX_SAFE_INTEGER;
                    if (bodyA !== bodyB)
                        return bodyA - bodyB;
                    const startA = a.start_number ?? Number.MAX_SAFE_INTEGER;
                    const startB = b.start_number ?? Number.MAX_SAFE_INTEGER;
                    if (startA !== startB)
                        return startA - startB;
                    const lotA = a.lot_number ?? Number.MAX_SAFE_INTEGER;
                    const lotB = b.lot_number ?? Number.MAX_SAFE_INTEGER;
                    if (lotA !== lotB)
                        return lotA - lotB;
                    return String(a.athlete_name || '').localeCompare(String(b.athlete_name || ''));
                });
                ranked.forEach((row, idx) => {
                    row.category_rank = idx + 1;
                });
            });
            scoreboardRows = rowsWithRanks;
        }
        let liveState = null;
        const activeSession = sessions.find(s => s.status === 'in-progress' || s.status === 'in_progress');
        if (activeSession) {
            const activeMeta = sessionMap.get(activeSession.id);
            liveState = {
                current_session: activeMeta?.index || null,
                status: activeSession.status,
            };
        }
        const available_sessions_details = sessions.map(s => ({
            id: s.id,
            session_number: sessionMap.get(s.id)?.index,
            status: s.status,
            name: s.name,
            start_time: s.start_time,
        })).sort((a, b) => (a.session_number || 0) - (b.session_number || 0));
        res.json({
            event_id: resolvedEventId,
            scoreboard: scoreboardRows,
            live_state: liveState,
            available_sessions: available_sessions_details.map(s => s.session_number).filter(Boolean),
            available_sessions_details,
            available_groups_by_session,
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
        // Intentionally not filtered by is_published — that flag only controls
        // whether a competition shows on the public Events listing page; a
        // currently-live competition should still surface here (Live hub /
        // homepage "Live Right Now") and on its own scoreboard regardless.
        const { data: competitions, error } = await supabase
            .from('competitions')
            .select('*')
            .order('date', { ascending: true });
        if (error)
            throw error;
        const competitionIds = (competitions || []).map((c) => c.id);
        let syncStatusByCompetitionId = {};
        let ongoingCompetitionIds = new Set();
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
            const { data: sessions } = await supabase
                .from('sessions')
                .select('competition_id, status')
                .in('competition_id', competitionIds);
            const normalizedLiveStatuses = new Set(['in-progress', 'in_progress', 'live', 'ongoing', 'active']);
            ongoingCompetitionIds = new Set((sessions || [])
                .filter((session) => normalizedLiveStatuses.has(String(session?.status || '').toLowerCase().trim()))
                .map((session) => session.competition_id));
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
            has_ongoing_sessions: ongoingCompetitionIds.has(comp.id),
        });
        const all = (competitions || []).map(mapCompetition);
        const isLiveStatus = (status) => ['in_progress', 'live', 'active', 'ongoing'].includes((status || '').toLowerCase());
        const isCompletedStatus = (status) => ['completed', 'finished'].includes((status || '').toLowerCase());
        const isUpcomingStatus = (status) => ['scheduled', 'registration_open', 'entries_closed', 'upcoming'].includes((status || '').toLowerCase());
        const live_now = all.filter((event) => isLiveStatus(event.status) && event.has_ongoing_sessions === true);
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
