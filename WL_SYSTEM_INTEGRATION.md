# WL-System Integration Documentation

## Overview

This integration connects the Lifting Social website with WL-System, a competition management platform for weightlifting events. The integration enables a complete athlete journey from online registration to live competition tracking and results.

## Architecture

### Components

1. **Sync API Endpoints** - Bidirectional communication between systems
2. **WebSocket Server** - Real-time live competition updates
3. **Database Schema** - Extended tables for integration data
4. **Live Scoreboard** - Real-time competition viewing
5. **Admin Dashboard** - Sync management and monitoring

### Data Flow

```
WL-System → Webhook → Website (Competition Creation)
Website → API → WL-System (Athlete Registration Data)
WL-System → Webhook → Website (Live Results)
Website → WebSocket → Browser (Real-time Updates)
```

## Setup Instructions

### 1. Database Migration

Run the SQL migration to create integration tables:

```bash
cd lifting-social-backend
psql -h your-supabase-host -U postgres -d postgres -f migrations/wl_system_integration.sql
```

Or run directly in Supabase SQL Editor:
- Navigate to SQL Editor in Supabase Dashboard
- Copy contents of `migrations/wl_system_integration.sql`
- Execute the migration

### 2. Backend Setup

Install dependencies:

```bash
cd lifting-social-backend
npm install socket.io
```

The backend is already configured with:
- WebSocket server initialization
- Sync API endpoints
- Database listeners for real-time updates

### 3. Frontend Setup

Install dependencies:

```bash
cd lifting-social-frontend
npm install socket.io-client
```

### 4. Environment Variables

No additional environment variables required. The integration uses existing:
- `NEXT_PUBLIC_API_URL` - Backend API URL
- Supabase credentials for database access

### 5. WL-System Configuration

Configure the following webhook URLs in WL-System:

**Competition Creation Webhook:**
```
POST https://your-domain.com/api/wl-system/sync/competition
```

**Live Results Webhook:**
```
POST https://your-domain.com/api/wl-system/sync/results/live
```

**Final Results Webhook:**
```
POST https://your-domain.com/api/wl-system/sync/results/final
```

**Live State Updates:**
```
POST https://your-domain.com/api/wl-system/sync/live-state
```

## API Endpoints

### Incoming Webhooks (from WL-System)

#### Create/Update Competition
```http
POST /api/wl-system/sync/competition
Content-Type: application/json

{
  "wl_competition_id": "WL-COMP-123",
  "title": "National Championships 2024",
  "start_date": "2024-06-15",
  "end_date": "2024-06-16",
  "location": "City Sports Complex",
  "weight_categories": ["55kg", "61kg", "67kg", "73kg", "81kg", "89kg", "96kg", "102kg", "109kg", "+109kg"],
  "registration_deadline": "2024-06-01",
  "preliminary_entry_start": "2024-06-02",
  "preliminary_entry_end": "2024-06-08",
  "final_entry_start": "2024-06-09",
  "final_entry_end": "2024-06-14"
}
```

#### Update Competition Status
```http
PATCH /api/wl-system/sync/competition/:wlCompetitionId/status
Content-Type: application/json

{
  "competition_status": "in_progress"
}
```

#### Live Results Update
```http
POST /api/wl-system/sync/results/live
Content-Type: application/json

{
  "wl_competition_id": "WL-COMP-123",
  "wl_athlete_id": "WL-ATH-456",
  "attempt_type": "snatch",
  "attempt_number": 1,
  "weight": 120,
  "result": "good_lift",
  "referee_decision": "WWW",
  "timestamp": "2024-06-15T10:30:00Z"
}
```

#### Final Results
```http
POST /api/wl-system/sync/results/final
Content-Type: application/json

{
  "wl_competition_id": "WL-COMP-123",
  "results": [
    {
      "wl_athlete_id": "WL-ATH-456",
      "best_snatch": 120,
      "best_clean_jerk": 150,
      "total": 270,
      "sinclair_score": 335.42,
      "category_rank": 1,
      "overall_rank": 5,
      "medals": {
        "gold": true,
        "silver": false,
        "bronze": false
      },
      "records_broken": ["National Record - Snatch 81kg"]
    }
  ]
}
```

#### Live State Update
```http
POST /api/wl-system/sync/live-state
Content-Type: application/json

{
  "wl_competition_id": "WL-COMP-123",
  "current_session": 1,
  "current_group": "A",
  "current_lift_type": "snatch",
  "current_athlete_wl_id": "WL-ATH-456",
  "current_athlete_name": "John Smith",
  "current_attempt_number": 2,
  "current_weight": 125,
  "timer_running": true,
  "timer_remaining": 45,
  "next_athlete_wl_id": "WL-ATH-789",
  "next_athlete_name": "Jane Doe",
  "next_weight": 100
}
```

### Outgoing Sync (to WL-System)

#### Sync Registrations
```http
POST /api/wl-system/sync/registrations
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "event_id": "event-uuid",
  "registration_ids": ["reg-uuid-1", "reg-uuid-2"]
}
```

**Response:**
```json
{
  "success": true,
  "message": "2 athletes synced to WL-System",
  "synced_athletes": [
    {
      "registration_id": "reg-uuid-1",
      "wl_athlete_id": "WL-ATH-456",
      "lot_number": 1,
      "session_number": 1
    }
  ]
}
```

### Query Endpoints

#### Get Sync Status
```http
GET /api/wl-system/sync/status/:eventId
Authorization: Bearer {token}
```

#### Get Live Scoreboard
```http
GET /api/wl-system/scoreboard/:eventId?session=1&group=A
```

## WebSocket Events

### Client → Server

#### Join Competition Room
```javascript
socket.emit('join-competition', eventId);
```

#### Leave Competition Room
```javascript
socket.emit('leave-competition', eventId);
```

### Server → Client

#### Live Updates
```javascript
socket.on('live-update', (update) => {
  // update.type: 'state_update', 'result_update', 'timer_update', etc.
  // update.data: event-specific data
  // update.timestamp: ISO timestamp
});
```

**Update Types:**

- `state_update` - Current athlete, lift type, session info
- `result_update` - Lift attempt result
- `timer_update` - Competition timer changes
- `referee_decision` - Referee lights and decision
- `competition_start` - Competition/session started
- `competition_break` - Break announced
- `session_complete` - Session finished with final results
- `lifting_order_update` - Order of lifters changed

## Frontend Components

### Live Scoreboard

```tsx
import LiveScoreboard from '@/components/events/LiveScoreboard';

<LiveScoreboard eventId={eventId} />
```

Features:
- Real-time connection status indicator
- Current athlete on platform with timer
- Referee decisions display
- Full scoreboard with all attempts
- Color-coded lift results (green = good, red = no lift)
- Automatic updates via WebSocket

### Admin Sync Dashboard

```tsx
import AdminSyncDashboard from '@/components/admin/AdminSyncDashboard';

<AdminSyncDashboard />
```

Features:
- Event selection and sync status
- Sync registrations to WL-System
- View sync operation logs
- Integration health monitoring
- Webhook configuration instructions

## Database Schema

### New Tables

#### `competition_results`
Stores all lift attempts and final results for each athlete.

Key fields:
- Snatch attempts (1-3) with weights, results, timestamps, referee decisions
- Clean & jerk attempts (1-3) with weights, results, timestamps, referee decisions
- Best lifts, total, Sinclair score
- Rankings (category, overall, session)
- Medals and awards

#### `live_competition_state`
Current state of active competition for real-time display.

Key fields:
- Current session, group, lift type
- Current athlete and attempt info
- Timer state and remaining time
- Referee decisions
- Next athlete info
- Lifting order queue

#### `sync_log`
Audit trail of all sync operations.

Key fields:
- Sync type and direction
- Status and duration
- Request/response data
- Error messages

### Extended Tables

#### `events`
New fields:
- `wl_system_competition_id` - Links to WL-System competition
- `sync_status` - Current sync state
- `competition_status` - Competition lifecycle stage
- `last_sync_at` - Last successful sync timestamp
- `wl_system_config` - Additional integration config (JSONB)

#### `event_registrations`
New fields:
- `wl_athlete_id` - WL-System athlete identifier
- `lot_number` - Drawing number for lifting order
- `session_number` - Competition session assignment
- `group_number` - Group within session
- `sync_to_wl_system` - Whether synced to WL-System
- `synced_at` - Sync timestamp
- `weigh_in_status` - Weigh-in completion status
- `actual_bodyweight` - Recorded bodyweight at weigh-in

## User Flow

### 1. Competition Creation (WL-System → Website)

1. Admin creates competition in WL-System
2. WL-System sends webhook to website
3. Website creates event automatically
4. Event appears on website events page with status "Registration Open"

### 2. Registration (Website)

1. User browses events and clicks "Register"
2. Fills registration form with:
   - Personal details
   - Weight category selection
   - Snatch opener
   - Clean & jerk opener
   - Personal bests
   - Medical documents (if required)
3. Submits registration
4. Status: "Pending Approval"

### 3. Preliminary Entry (Website)

1. Preliminary entry period opens
2. User receives notification
3. User submits preliminary entry with:
   - Confirmed bodyweight
   - Confirmed openers
   - Coach details
4. Admin reviews and approves
5. Status: "Preliminary Approved"

### 4. Final Entry (Website)

1. Final entry period opens
2. User submits final entry with:
   - Final confirmed details
   - Any last-minute changes
3. Admin approves final entry
4. Status: "Final Approved"

### 5. Sync to WL-System (Admin)

1. Admin goes to Sync Dashboard
2. Selects event
3. Clicks "Sync Registrations to WL-System"
4. System sends all approved athletes to WL-System
5. WL-System returns:
   - WL athlete IDs
   - Lot numbers (drawing)
   - Session assignments
6. Website updates registration records

### 6. Competition Day (Live)

1. Competition starts in WL-System
2. WL-System sends live state updates via webhooks
3. Website receives and stores results
4. WebSocket broadcasts to connected browsers
5. Users see real-time updates:
   - Current athlete on platform
   - Timer countdown
   - Referee decisions
   - Lift results
   - Updated rankings

### 7. Results (Post-Competition)

1. WL-System sends final results webhook
2. Website updates all records with:
   - Final rankings
   - Medals
   - Records broken
   - Sinclair scores
3. Results visible on:
   - Live scoreboard
   - Event page
   - Athlete profiles
   - User dashboards

## Testing

### Test Live Updates (Admin)

```javascript
// In browser console on live scoreboard page
socket.emit('admin-test-update', {
  eventId: 'your-event-id',
  type: 'result_update',
  payload: {
    registration_id: 'reg-id',
    athlete_name: 'Test Athlete',
    snatch_1_weight: 120,
    snatch_1_result: 'good_lift'
  }
});
```

### Simulate Competition

1. Use Postman or curl to send webhook requests
2. Watch Admin Sync Dashboard for sync logs
3. Open Live Scoreboard in multiple browser tabs
4. Verify all tabs update simultaneously

## Troubleshooting

### Competition Not Appearing

- Check sync_log table for errors
- Verify wl_competition_id is unique
- Ensure webhook URL is accessible from WL-System

### Registrations Not Syncing

- Verify registrations are in "confirmed" or "final_approved" status
- Check admin token is valid
- Review sync_log for error messages

### Live Updates Not Working

- Check WebSocket connection status (green indicator)
- Verify backend WebSocket server is running
- Check browser console for connection errors
- Ensure CORS is configured correctly

### Timer Not Updating

- Check live_competition_state table has active record
- Verify WL-System is sending state updates
- Check timer_remaining field is being updated

## Performance Considerations

- WebSocket connections are lightweight
- Database indexes on sync-related fields
- Scoreboard queries use materialized view
- Real-time listeners use Supabase Realtime (efficient)

## Security

- Incoming webhooks should be secured with API keys (TODO)
- Admin endpoints require authentication
- Public scoreboard is read-only
- WebSocket rooms isolated per event

## Future Enhancements

- [ ] Webhook authentication with shared secrets
- [ ] Video streaming integration
- [ ] Automated protest handling
- [ ] Mobile app real-time notifications
- [ ] Historical competition archive
- [ ] Advanced statistics and analytics
- [ ] Multi-platform support (mobile apps)
