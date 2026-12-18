"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeWebSocket = exports.getIO = exports.broadcastSessionComplete = exports.broadcastCompetitionBreak = exports.broadcastCompetitionStart = exports.broadcastLiftingOrderUpdate = exports.broadcastRefereeDecision = exports.broadcastTimerUpdate = exports.broadcastLiveUpdate = exports.initializeWebSocket = void 0;
const socket_io_1 = require("socket.io");
const db_1 = require("../utils/db");
let io = null;
/**
 * Initialize WebSocket server for live competition updates
 */
const initializeWebSocket = (httpServer) => {
    // Mirrors the REST API's CORS allow-list (src/index.ts) — this used to only
    // check a single FRONTEND_URL origin, which silently rejected the deployed
    // site (https://theliftingsocial.com) and left the live scoreboard stuck
    // on "Connecting..." forever with no error surfaced.
    const allowedOrigins = (process.env.CORS_ORIGINS ||
        [process.env.FRONTEND_URL, 'http://localhost:3001', 'https://www.theliftingsocial.com', 'https://theliftingsocial.com']
            .filter(Boolean)
            .join(','))
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: (origin, cb) => {
                if (!origin || allowedOrigins.includes(origin))
                    return cb(null, true);
                return cb(new Error('Not allowed by CORS'));
            },
            methods: ['GET', 'POST'],
            credentials: true
        },
        transports: ['websocket', 'polling']
    });
    io.on('connection', (socket) => {
        console.log(`Client connected: ${socket.id}`);
        // Join event-specific room
        socket.on('join-competition', (eventId) => {
            socket.join(`competition:${eventId}`);
            console.log(`Client ${socket.id} joined competition ${eventId}`);
        });
        // Leave event room
        socket.on('leave-competition', (eventId) => {
            socket.leave(`competition:${eventId}`);
            console.log(`Client ${socket.id} left competition ${eventId}`);
        });
        // Admin commands for testing
        socket.on('admin-test-update', async (data) => {
            const { eventId, type, payload } = data;
            await (0, exports.broadcastLiveUpdate)(eventId, type, payload);
        });
        socket.on('disconnect', () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });
    // Set up database change listeners
    setupDatabaseListeners();
    return io;
};
exports.initializeWebSocket = initializeWebSocket;
/**
 * Broadcast live update to all clients watching an event
 */
const broadcastLiveUpdate = async (eventId, updateType, data) => {
    if (!io) {
        console.error('WebSocket server not initialized');
        return;
    }
    const room = `competition:${eventId}`;
    io.to(room).emit('live-update', {
        type: updateType,
        timestamp: new Date().toISOString(),
        data
    });
    console.log(`Broadcast ${updateType} to room ${room}`, data);
};
exports.broadcastLiveUpdate = broadcastLiveUpdate;
/**
 * Set up real-time listeners for database changes
 */
const setupDatabaseListeners = () => {
    const supabase = (0, db_1.getSupabaseClient)();
    // Listen for live competition state changes
    const liveStateChannel = supabase
        .channel('live_competition_state_changes')
        .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'live_competition_state'
    }, async (payload) => {
        const state = payload.new;
        if (state && state.event_id) {
            await (0, exports.broadcastLiveUpdate)(state.event_id, 'state_update', {
                current_session: state.current_session,
                current_group: state.current_group,
                current_lift_type: state.current_lift_type,
                current_athlete_name: state.current_athlete_name,
                current_attempt_number: state.current_attempt_number,
                current_weight: state.current_weight,
                timer_running: state.timer_running,
                timer_remaining: state.timer_remaining,
                referee_decisions: state.referee_decisions,
                next_athlete_name: state.next_athlete_name,
                next_weight: state.next_weight,
                lifting_order: state.lifting_order,
                last_update: state.last_update
            });
        }
    })
        .subscribe();
    // Listen for competition results changes (lift attempts)
    const resultsChannel = supabase
        .channel('competition_results_changes')
        .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'competition_results'
    }, async (payload) => {
        const result = payload.new;
        if (result && result.event_id) {
            // Get athlete name
            const { data: registration } = await supabase
                .from('event_registrations')
                .select('users:user_id(name), weight_category, lot_number')
                .eq('id', result.registration_id)
                .single();
            const regData = registration;
            await (0, exports.broadcastLiveUpdate)(result.event_id, 'result_update', {
                registration_id: result.registration_id,
                athlete_name: regData?.users?.name,
                weight_category: regData?.weight_category,
                lot_number: regData?.lot_number,
                snatch_1_result: result.snatch_1_result,
                snatch_1_weight: result.snatch_1_weight,
                snatch_2_result: result.snatch_2_result,
                snatch_2_weight: result.snatch_2_weight,
                snatch_3_result: result.snatch_3_result,
                snatch_3_weight: result.snatch_3_weight,
                best_snatch: result.best_snatch,
                clean_jerk_1_result: result.clean_jerk_1_result,
                clean_jerk_1_weight: result.clean_jerk_1_weight,
                clean_jerk_2_result: result.clean_jerk_2_result,
                clean_jerk_2_weight: result.clean_jerk_2_weight,
                clean_jerk_3_result: result.clean_jerk_3_result,
                clean_jerk_3_weight: result.clean_jerk_3_weight,
                best_clean_jerk: result.best_clean_jerk,
                total: result.total,
                category_rank: result.category_rank
            });
        }
    })
        .subscribe();
    // Listen for attempt changes (technical panel source of truth)
    const attemptsChannel = supabase
        .channel('attempts_changes')
        .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'attempts'
    }, async (payload) => {
        const attempt = (payload.new || payload.old);
        if (!attempt?.session_id)
            return;
        const { data: session } = await supabase
            .from('sessions')
            .select('competition_id')
            .eq('id', attempt.session_id)
            .single();
        const eventId = session?.competition_id;
        if (!eventId)
            return;
        await (0, exports.broadcastLiveUpdate)(eventId, 'attempt_update', {
            attempt_id: attempt.id,
            athlete_id: attempt.athlete_id,
            session_id: attempt.session_id,
            lift_type: attempt.lift_type,
            attempt_number: attempt.attempt_number,
            weight: attempt.weight,
            result: attempt.result,
            updated_at: attempt.updated_at || new Date().toISOString(),
        });
    })
        .subscribe();
    // Listen for athlete metadata changes (DQ toggle, lot updates, etc.)
    const athletesChannel = supabase
        .channel('athletes_changes')
        .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'athletes'
    }, async (payload) => {
        const athlete = (payload.new || payload.old);
        if (!athlete?.id)
            return;
        let eventId = null;
        // Preferred path: resolve via registration -> competition
        if (athlete.registration_id) {
            const { data: registration } = await supabase
                .from('event_registrations')
                .select('competition_id')
                .eq('id', athlete.registration_id)
                .single();
            eventId = registration?.competition_id || null;
        }
        // Fallback path: resolve via session -> competition
        if (!eventId && athlete.session_id) {
            const { data: session } = await supabase
                .from('sessions')
                .select('competition_id')
                .eq('id', athlete.session_id)
                .single();
            eventId = session?.competition_id || null;
        }
        if (!eventId)
            return;
        await (0, exports.broadcastLiveUpdate)(eventId, 'athlete_update', {
            athlete_id: athlete.id,
            registration_id: athlete.registration_id || null,
            lot_number: athlete.lot_number ?? athlete.start_number ?? null,
            is_dq: athlete.is_dq === true,
            updated_at: athlete.updated_at || new Date().toISOString(),
        });
    })
        .subscribe();
    console.log('Database listeners initialized');
};
/**
 * Broadcast timer update
 */
const broadcastTimerUpdate = async (eventId, timerData) => {
    await (0, exports.broadcastLiveUpdate)(eventId, 'timer_update', timerData);
};
exports.broadcastTimerUpdate = broadcastTimerUpdate;
/**
 * Broadcast referee decision
 */
const broadcastRefereeDecision = async (eventId, decisionData) => {
    await (0, exports.broadcastLiveUpdate)(eventId, 'referee_decision', decisionData);
};
exports.broadcastRefereeDecision = broadcastRefereeDecision;
/**
 * Broadcast lifting order change
 */
const broadcastLiftingOrderUpdate = async (eventId, orderData) => {
    await (0, exports.broadcastLiveUpdate)(eventId, 'lifting_order_update', orderData);
};
exports.broadcastLiftingOrderUpdate = broadcastLiftingOrderUpdate;
/**
 * Broadcast competition started
 */
const broadcastCompetitionStart = async (eventId, sessionData) => {
    await (0, exports.broadcastLiveUpdate)(eventId, 'competition_start', sessionData);
};
exports.broadcastCompetitionStart = broadcastCompetitionStart;
/**
 * Broadcast competition paused/break
 */
const broadcastCompetitionBreak = async (eventId, breakData) => {
    await (0, exports.broadcastLiveUpdate)(eventId, 'competition_break', breakData);
};
exports.broadcastCompetitionBreak = broadcastCompetitionBreak;
/**
 * Broadcast session completed
 */
const broadcastSessionComplete = async (eventId, sessionData) => {
    await (0, exports.broadcastLiveUpdate)(eventId, 'session_complete', sessionData);
};
exports.broadcastSessionComplete = broadcastSessionComplete;
/**
 * Get WebSocket server instance
 */
const getIO = () => {
    return io;
};
exports.getIO = getIO;
/**
 * Close WebSocket connections
 */
const closeWebSocket = () => {
    if (io) {
        io.close();
        io = null;
        console.log('WebSocket server closed');
    }
};
exports.closeWebSocket = closeWebSocket;
