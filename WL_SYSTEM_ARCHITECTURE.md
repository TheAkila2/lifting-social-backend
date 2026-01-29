# WL-System Integration Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Lifting Social Platform                      │
│                                                                      │
│  ┌────────────────┐         ┌────────────────┐                     │
│  │   Frontend      │         │   Backend      │                     │
│  │   (Next.js)    │◄────────┤   (Express)    │                     │
│  │                │ HTTP/WS │                │                     │
│  │  - Scoreboard  │         │  - Sync API    │                     │
│  │  - Dashboard   │         │  - WebSocket   │                     │
│  └────────────────┘         └────────────────┘                     │
│                                      │                               │
│                                      │                               │
│                              ┌───────▼────────┐                     │
│                              │   Supabase     │                     │
│                              │  (PostgreSQL)  │                     │
│                              │                │                     │
│                              │  - Events      │                     │
│                              │  - Results     │                     │
│                              │  - Live State  │                     │
│                              └────────────────┘                     │
└──────────────────────────────────────┬───────────────────────────────┘
                                       │
                                       │ Bidirectional Sync
                                       │
┌──────────────────────────────────────▼───────────────────────────────┐
│                            WL-System                                  │
│                   (Competition Management)                            │
│                                                                       │
│  - Competition Setup                                                  │
│  - Weigh-in Management                                               │
│  - Live Competition Control                                          │
│  - Referee Decision System                                           │
│  - Results Calculation                                               │
└───────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagrams

### 1. Competition Creation Flow

```
WL-System                    Lifting Social                Users
    │                             │                          │
    │  POST /sync/competition     │                          │
    ├────────────────────────────►│                          │
    │  {competition_data}          │                          │
    │                             │                          │
    │                             │ Create Event             │
    │                             ├─────────►DB              │
    │                             │                          │
    │  200 OK {event_id}          │                          │
    │◄────────────────────────────┤                          │
    │                             │                          │
    │                             │  Browse Events          │
    │                             │◄─────────────────────────┤
    │                             │                          │
    │                             │  Event List             │
    │                             ├─────────────────────────►│
```

### 2. Registration & Sync Flow

```
User                    Lifting Social               WL-System
 │                            │                          │
 │  Submit Registration       │                          │
 ├───────────────────────────►│                          │
 │                            │                          │
 │                            │ Store Registration       │
 │                            ├─────►DB                  │
 │                            │                          │
 │  Preliminary Entry         │                          │
 ├───────────────────────────►│                          │
 │                            │                          │
 │  Final Entry               │                          │
 ├───────────────────────────►│                          │
 │                            │                          │
 │          [Admin Approves]  │                          │
 │                            │                          │
 │                            │  POST /sync/registrations│
 │                            ├─────────────────────────►│
 │                            │  {athlete_data}          │
 │                            │                          │
 │                            │  Assign lot numbers      │
 │                            │  Calculate sessions      │
 │                            │                          │
 │                            │  {wl_athlete_id, lot}    │
 │                            │◄─────────────────────────┤
 │                            │                          │
 │                            │ Update Registration      │
 │                            ├─────►DB                  │
```

### 3. Live Competition Flow

```
WL-System          Backend           Database         WebSocket        Browser
    │                 │                  │                │               │
    │ Live Result     │                  │                │               │
    ├────────────────►│                  │                │               │
    │                 │                  │                │               │
    │                 │ Store Result     │                │               │
    │                 ├─────────────────►│                │               │
    │                 │                  │                │               │
    │                 │◄─────────────────┤                │               │
    │                 │                  │                │               │
    │                 │                  │ DB Change      │               │
    │                 │                  ├───────────────►│               │
    │                 │                  │  Notification  │               │
    │                 │                  │                │               │
    │                 │                  │                │ Broadcast     │
    │                 │                  │                ├──────────────►│
    │                 │                  │                │  live-update  │
    │                 │                  │                │               │
    │                 │                  │                │               │
    │                 │                  │                │  Update UI    │
    │                 │                  │                │   (instant)   │
```

## Database Schema Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Core Tables                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  events                      event_registrations                    │
│  ├─ id                       ├─ id                                  │
│  ├─ title                    ├─ event_id → events.id               │
│  ├─ start_date               ├─ user_id → users.id                 │
│  ├─ wl_system_competition_id ├─ status                             │
│  ├─ sync_status              ├─ weight_category                    │
│  ├─ competition_status       ├─ snatch_opener                      │
│  └─ last_sync_at             ├─ cnj_opener                         │
│                               ├─ wl_athlete_id                      │
│                               ├─ lot_number                         │
│                               ├─ session_number                     │
│                               └─ sync_to_wl_system                  │
└──────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      Integration Tables                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  competition_results                                                 │
│  ├─ id                                                              │
│  ├─ registration_id → event_registrations.id                       │
│  ├─ event_id → events.id                                           │
│  ├─ snatch_1_weight, snatch_1_result, snatch_1_timestamp          │
│  ├─ snatch_2_weight, snatch_2_result, snatch_2_timestamp          │
│  ├─ snatch_3_weight, snatch_3_result, snatch_3_timestamp          │
│  ├─ best_snatch                                                     │
│  ├─ clean_jerk_1_weight, clean_jerk_1_result, ...                 │
│  ├─ clean_jerk_2_weight, clean_jerk_2_result, ...                 │
│  ├─ clean_jerk_3_weight, clean_jerk_3_result, ...                 │
│  ├─ best_clean_jerk                                                 │
│  ├─ total                                                           │
│  ├─ sinclair_score                                                  │
│  ├─ category_rank                                                   │
│  ├─ medals {gold, silver, bronze}                                   │
│  └─ records_broken []                                               │
│                                                                      │
│  live_competition_state                                             │
│  ├─ id                                                              │
│  ├─ event_id → events.id (UNIQUE)                                  │
│  ├─ current_session                                                 │
│  ├─ current_group                                                   │
│  ├─ current_lift_type                                               │
│  ├─ current_athlete_id → event_registrations.id                   │
│  ├─ current_weight                                                  │
│  ├─ timer_running                                                   │
│  ├─ timer_remaining                                                 │
│  ├─ referee_decisions {left, center, right}                        │
│  ├─ next_athlete_id                                                 │
│  └─ lifting_order []                                                │
│                                                                      │
│  sync_log                                                           │
│  ├─ id                                                              │
│  ├─ event_id → events.id                                           │
│  ├─ sync_type (competition_create, athlete_sync, results_sync)    │
│  ├─ direction (wl_to_website, website_to_wl)                       │
│  ├─ status (success, failed, partial)                              │
│  ├─ request_data (JSONB)                                            │
│  ├─ response_data (JSONB)                                           │
│  ├─ error_message                                                   │
│  └─ sync_duration (ms)                                              │
└──────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                          Views                                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  live_scoreboard (Materialized)                                     │
│  - Joins: event_registrations + users + competition_results         │
│  - Output: Complete scoreboard data for display                     │
│  - Optimized for fast queries                                       │
│                                                                      │
│  competition_summary                                                 │
│  - Aggregates: Total registrations, confirmed athletes, results     │
│  - Output: Event overview statistics                                │
└──────────────────────────────────────────────────────────────────────┘
```

## API Architecture

### Endpoint Categories

```
┌──────────────────────────────────────────────────────────────┐
│                    Incoming Webhooks                          │
│                   (No Authentication)                         │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  POST   /api/wl-system/sync/competition                      │
│  PATCH  /api/wl-system/sync/competition/:id/status           │
│  POST   /api/wl-system/sync/results/live                     │
│  POST   /api/wl-system/sync/results/final                    │
│  POST   /api/wl-system/sync/live-state                       │
│                                                               │
└───────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                    Outgoing Sync                              │
│                  (Admin Authentication)                       │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  POST   /api/wl-system/sync/registrations                    │
│         - Sends approved athletes to WL-System               │
│                                                               │
└───────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                    Query Endpoints                            │
│               (Public / User Authentication)                  │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  GET    /api/wl-system/sync/status/:eventId                  │
│         - Get sync status and logs (requires auth)           │
│                                                               │
│  GET    /api/wl-system/scoreboard/:eventId                   │
│         - Get live scoreboard (public)                       │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

## WebSocket Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        WebSocket Server                              │
│                         (Socket.io)                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Event Rooms                                                         │
│  ├─ competition:event-1                                             │
│  │  ├─ Client A (browser)                                           │
│  │  ├─ Client B (browser)                                           │
│  │  └─ Client C (mobile)                                            │
│  │                                                                   │
│  ├─ competition:event-2                                             │
│  │  ├─ Client D                                                     │
│  │  └─ Client E                                                     │
│  │                                                                   │
│  └─ competition:event-N                                             │
│                                                                      │
│  Event Types Broadcast:                                              │
│  ├─ state_update       - Current athlete, session, lift             │
│  ├─ result_update      - Lift attempt result                        │
│  ├─ timer_update       - Timer countdown                            │
│  ├─ referee_decision   - Referee lights                             │
│  ├─ competition_start  - Session start                              │
│  ├─ competition_break  - Break announced                            │
│  └─ session_complete   - Session finished                           │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘

Database Change Listeners (Supabase Realtime)
    │
    ├─ live_competition_state changes → broadcast state_update
    └─ competition_results changes → broadcast result_update
```

## Component Architecture (Frontend)

```
┌─────────────────────────────────────────────────────────────────────┐
│                      Page: /events/[slug]/live                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │           LiveScoreboard Component                          │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Connection Status Indicator                         │ │   │
│  │  │  🟢 Live Connection Active                          │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Current Athlete Card                                │ │   │
│  │  │  ├─ Name                                            │ │   │
│  │  │  ├─ Lift Type & Attempt                            │ │   │
│  │  │  ├─ Weight                                          │ │   │
│  │  │  ├─ Timer (countdown)                               │ │   │
│  │  │  ├─ Referee Decisions                               │ │   │
│  │  │  └─ Next Athlete Preview                           │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Scoreboard Table                                    │ │   │
│  │  │  ├─ Rank | Lot | Athlete | Category                │ │   │
│  │  │  ├─ Snatch Attempts (1,2,3) | Best                  │ │   │
│  │  │  ├─ C&J Attempts (1,2,3) | Best                     │ │   │
│  │  │  └─ Total | Sinclair | Medals                        │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  │                                                             │   │
│  │  WebSocket Handlers:                                       │   │
│  │  ├─ connect → join room                                    │   │
│  │  ├─ live-update → update UI                                │   │
│  │  └─ disconnect → cleanup                                   │   │
│  └────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      Page: /admin/sync                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │         AdminSyncDashboard Component                        │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Event Selector                                       │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Sync Status Cards                                    │ │   │
│  │  │  ├─ Integration Status: Linked/Not Linked           │ │   │
│  │  │  ├─ Sync Status: Synced/Pending/Failed              │ │   │
│  │  │  ├─ Competition Status: In Progress/Complete        │ │   │
│  │  │  └─ Synced Athletes: 45                             │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Sync Operations Log Table                           │ │   │
│  │  │  ├─ Time | Type | Direction | Status | Duration     │ │   │
│  │  │  └─ [Recent 10 operations]                           │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  │                                                             │   │
│  │  ┌──────────────────────────────────────────────────────┐ │   │
│  │  │  Actions                                              │ │   │
│  │  │  └─ [Sync Registrations to WL-System] Button        │ │   │
│  │  └──────────────────────────────────────────────────────┘ │   │
│  └────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
```

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     Authentication Layers                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Public Endpoints                                                    │
│  ├─ GET /api/wl-system/scoreboard/:eventId                         │
│  └─ No authentication required                                      │
│                                                                      │
│  Incoming Webhooks (from WL-System)                                 │
│  ├─ POST /api/wl-system/sync/*                                     │
│  ├─ TODO: Implement webhook signature verification                  │
│  └─ Validate payload structure                                      │
│                                                                      │
│  Authenticated Endpoints                                             │
│  ├─ GET /api/wl-system/sync/status/:eventId                        │
│  ├─ Requires: JWT token in Authorization header                    │
│  └─ Validates: User authentication                                  │
│                                                                      │
│  Admin Endpoints                                                     │
│  ├─ POST /api/wl-system/sync/registrations                         │
│  ├─ Requires: JWT token + admin role                               │
│  └─ Validates: Admin permissions                                    │
│                                                                      │
│  WebSocket Connections                                               │
│  ├─ No authentication for read-only scoreboard                      │
│  ├─ Room isolation per event                                        │
│  └─ Broadcast-only (clients cannot send updates)                    │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

## Scalability Considerations

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Performance Optimizations                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Database                                                            │
│  ├─ Indexes on all foreign keys                                    │
│  ├─ Indexes on sync-related fields                                 │
│  ├─ Materialized view for scoreboard (fast queries)                │
│  └─ Efficient Supabase Realtime listeners                          │
│                                                                      │
│  WebSocket                                                           │
│  ├─ Room-based event isolation                                     │
│  ├─ Selective broadcasting (only to relevant clients)              │
│  ├─ Connection pooling                                              │
│  └─ Automatic reconnection                                          │
│                                                                      │
│  API                                                                 │
│  ├─ Async/await for non-blocking operations                        │
│  ├─ Batch registration sync                                         │
│  ├─ Error logging without blocking                                 │
│  └─ Response caching where appropriate                              │
│                                                                      │
│  Frontend                                                            │
│  ├─ React memo for scoreboard rows                                 │
│  ├─ Virtualized tables for large athlete lists                     │
│  ├─ Debounced updates                                               │
│  └─ Optimistic UI updates                                           │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

## Deployment Architecture

```
Production Setup:

┌──────────────────────┐
│   Load Balancer      │
│   (Nginx/Cloudflare) │
└──────────┬───────────┘
           │
    ┌──────┴──────┐
    │             │
┌───▼────┐   ┌───▼────┐
│ Node 1 │   │ Node 2 │   (Horizontal scaling)
│        │   │        │
│ ├─HTTP │   │ ├─HTTP │
│ └─WS   │   │ └─WS   │
└───┬────┘   └───┬────┘
    │            │
    └──────┬─────┘
           │
    ┌──────▼──────┐
    │  Supabase   │
    │ (PostgreSQL)│
    └─────────────┘

WebSocket Scaling:
- Use sticky sessions (load balancer)
- Or Redis adapter for Socket.io clustering
- Horizontal scaling with shared state
```

## Monitoring & Observability

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Monitoring Points                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Logs (Console + File)                                               │
│  ├─ WebSocket connections/disconnections                            │
│  ├─ Sync operation start/complete                                   │
│  ├─ Database listener events                                        │
│  └─ Error traces with stack                                         │
│                                                                      │
│  Database Monitoring                                                 │
│  ├─ sync_log table (all operations)                                │
│  ├─ Sync success/failure rates                                      │
│  ├─ Sync duration metrics                                           │
│  └─ Error frequency by type                                         │
│                                                                      │
│  Application Metrics                                                 │
│  ├─ Active WebSocket connections                                    │
│  ├─ Broadcast latency                                                │
│  ├─ API response times                                               │
│  └─ Database query performance                                       │
│                                                                      │
│  Admin Dashboard Visibility                                          │
│  ├─ Recent sync operations                                          │
│  ├─ Error messages                                                   │
│  ├─ Sync status per event                                           │
│  └─ Integration health indicators                                    │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

This architecture provides:
- ✅ **Real-time Updates**: WebSocket with database change listeners
- ✅ **Bidirectional Sync**: Complete data flow in both directions
- ✅ **Scalability**: Horizontal scaling, efficient queries, caching
- ✅ **Reliability**: Error logging, retry mechanisms, audit trail
- ✅ **Security**: JWT authentication, role-based access, room isolation
- ✅ **Observability**: Comprehensive logging and monitoring
