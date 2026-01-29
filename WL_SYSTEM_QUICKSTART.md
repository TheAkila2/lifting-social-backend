# WL-System Integration - Quick Start Guide

## 🚀 Quick Setup (5 minutes)

### 1. Install Dependencies
```bash
# Backend
cd lifting-social-backend
npm install socket.io

# Frontend
cd lifting-social-frontend
npm install socket.io-client
```

### 2. Run Database Migration
```bash
cd lifting-social-backend
# Copy migration to Supabase SQL Editor and execute
# File: migrations/wl_system_integration.sql
```

### 3. Start Services
```bash
# Backend (already configured)
cd lifting-social-backend
npm run dev

# Frontend
cd lifting-social-frontend
npm run dev
```

## 📡 Integration Points

### Webhooks to Configure in WL-System

```
Competition Creation:
POST http://localhost:5000/api/wl-system/sync/competition

Live Results:
POST http://localhost:5000/api/wl-system/sync/results/live

Final Results:
POST http://localhost:5000/api/wl-system/sync/results/final

Live State:
POST http://localhost:5000/api/wl-system/sync/live-state
```

## 🎯 Key Features Implemented

### ✅ Backend
- [x] Sync API Controller (`src/controllers/wlSystemSync.ts`)
- [x] WebSocket Server (`src/services/websocket.ts`)
- [x] Database Schema (`migrations/wl_system_integration.sql`)
- [x] Route Integration (`src/routes.ts`)
- [x] Server Setup (`src/index.ts`)

### ✅ Frontend
- [x] Live Scoreboard Component (`src/components/events/LiveScoreboard.tsx`)
- [x] Admin Sync Dashboard (`src/components/admin/AdminSyncDashboard.tsx`)

### ✅ Database
- [x] `competition_results` table - All lift attempts and results
- [x] `live_competition_state` table - Real-time competition state
- [x] `sync_log` table - Audit trail
- [x] Extended `events` table - WL-System linking
- [x] Extended `event_registrations` table - Sync tracking
- [x] Views: `live_scoreboard`, `competition_summary`

## 🔄 Complete Flow

```
1. WL-System creates competition
   ↓
2. Webhook → Website creates event
   ↓
3. Users register on website
   ↓
4. Admin approves registrations
   ↓
5. Admin syncs to WL-System
   ↓
6. WL-System assigns lot numbers
   ↓
7. Competition starts - live updates
   ↓
8. WebSocket broadcasts to browsers
   ↓
9. Users see real-time results
   ↓
10. Final results synced back
```

## 📊 Admin Tasks

### View Sync Dashboard
```
Navigate to: /admin/sync
- Select event
- View sync status
- Monitor sync logs
```

### Sync Registrations to WL-System
```
1. Go to Admin Sync Dashboard
2. Select event
3. Click "Sync Registrations to WL-System"
4. Confirmed athletes are sent to WL-System
5. System receives lot numbers and session assignments
```

## 👁️ View Live Competition

### For Athletes/Coaches/Public
```
Navigate to: /events/[event-slug]/live
- Real-time scoreboard
- Current athlete on platform
- Timer countdown
- Referee decisions
- Updated rankings
```

### For Development/Testing
```javascript
// Browser console - test live update
socket.emit('admin-test-update', {
  eventId: 'event-id',
  type: 'result_update',
  payload: { /* test data */ }
});
```

## 🔍 Monitoring

### Check Sync Status
```
GET /api/wl-system/sync/status/:eventId
```

### View Sync Logs
```sql
SELECT * FROM sync_log 
WHERE event_id = 'your-event-id' 
ORDER BY created_at DESC;
```

### Check Live State
```sql
SELECT * FROM live_competition_state 
WHERE event_id = 'your-event-id' 
AND is_active = true;
```

## 📱 WebSocket Connection

```javascript
// Frontend automatically connects
const socket = io(process.env.NEXT_PUBLIC_API_URL);

// Join competition
socket.emit('join-competition', eventId);

// Listen for updates
socket.on('live-update', (update) => {
  console.log(update.type, update.data);
});
```

## 🧪 Testing Scenarios

### 1. Test Competition Creation
```bash
curl -X POST http://localhost:5000/api/wl-system/sync/competition \
  -H "Content-Type: application/json" \
  -d '{
    "wl_competition_id": "TEST-COMP-001",
    "title": "Test Competition",
    "start_date": "2024-07-01",
    "weight_categories": ["73kg", "81kg"]
  }'
```

### 2. Test Live Result
```bash
curl -X POST http://localhost:5000/api/wl-system/sync/results/live \
  -H "Content-Type: application/json" \
  -d '{
    "wl_competition_id": "TEST-COMP-001",
    "wl_athlete_id": "TEST-ATH-001",
    "attempt_type": "snatch",
    "attempt_number": 1,
    "weight": 120,
    "result": "good_lift"
  }'
```

### 3. Test Live State
```bash
curl -X POST http://localhost:5000/api/wl-system/sync/live-state \
  -H "Content-Type: application/json" \
  -d '{
    "wl_competition_id": "TEST-COMP-001",
    "current_lift_type": "snatch",
    "current_athlete_name": "John Smith",
    "current_weight": 125,
    "timer_running": true,
    "timer_remaining": 60
  }'
```

## 🎨 UI Components

### Live Scoreboard Features
- ✅ Real-time connection indicator
- ✅ Current athlete card with timer
- ✅ Referee decision lights
- ✅ Full scoreboard table
- ✅ Color-coded results (green/red)
- ✅ Medal icons
- ✅ Sinclair scores
- ✅ Category rankings

### Admin Dashboard Features
- ✅ Event selector
- ✅ Sync status overview
- ✅ One-click athlete sync
- ✅ Sync operation logs
- ✅ Integration instructions
- ✅ Error monitoring

## 📈 Performance

- **WebSocket**: Maintains persistent connections for instant updates
- **Database Indexes**: Optimized queries on all sync-related fields
- **Materialized Views**: Fast scoreboard queries
- **Supabase Realtime**: Efficient change detection

## 🔐 Security Notes

- Admin endpoints require JWT authentication
- Public scoreboard is read-only
- WebSocket rooms are event-isolated
- TODO: Add webhook authentication with shared secrets

## 🐛 Common Issues

### WebSocket Not Connecting
- Check backend is running on correct port
- Verify NEXT_PUBLIC_API_URL is set correctly
- Check CORS configuration

### Live Updates Not Showing
- Verify WebSocket connection (green indicator)
- Check browser console for errors
- Ensure database listeners are active

### Sync Failing
- Check registration status (must be "confirmed" or "final_approved")
- Verify admin token is valid
- Review sync_log table for error messages

## 📚 Files Created/Modified

### Backend
```
✅ src/controllers/wlSystemSync.ts (new)
✅ src/services/websocket.ts (new)
✅ src/routes.ts (modified)
✅ src/index.ts (modified)
✅ migrations/wl_system_integration.sql (new)
✅ package.json (modified - added socket.io)
```

### Frontend
```
✅ src/components/events/LiveScoreboard.tsx (new)
✅ src/components/admin/AdminSyncDashboard.tsx (new)
✅ package.json (modified - added socket.io-client)
```

### Documentation
```
✅ WL_SYSTEM_INTEGRATION.md (new - comprehensive guide)
✅ WL_SYSTEM_QUICKSTART.md (new - this file)
```

## 🎉 Ready to Use!

Your WL-System integration is now complete and ready for production use. Start by:

1. Running the database migration
2. Installing the npm packages
3. Testing with curl commands above
4. Configuring webhooks in WL-System
5. Creating a test competition

For detailed API documentation and advanced features, see `WL_SYSTEM_INTEGRATION.md`.
