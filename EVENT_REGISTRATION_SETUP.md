# Event Registration Flow - Complete Setup Guide

## Overview
The event registration system provides a complete 3-phase registration workflow for weightlifting competitions:
1. **Registration Phase**: Athletes register for the event
2. **Preliminary Entry Phase**: Athletes submit their entry totals and athlete profile
3. **Final Entry Phase**: Athletes confirm weight category and submit opening attempts

## Setup Instructions

### 1. Database Migration
Run the SQL migration to create the `event_registrations` table and update the `events` table:

```bash
# Copy the migration file to your Supabase SQL editor
# File: lifting-social-backend/migrations/create_event_registrations_enhanced.sql
# Execute it in your Supabase dashboard
```

**Tables Created:**
- `event_registrations` - Main registration tracking table
- `event_registration_summary` - View for easier querying

### 2. Event Configuration
When creating/updating an event in the admin panel, configure these date fields:

```typescript
{
  // Basic info (existing fields)
  title: string,
  description: string,
  startDate: Date,
  
  // Registration Phase Dates
  registrationStartDate: Date,   // When registration opens
  registrationEndDate: Date,     // When registration closes
  
  // Preliminary Entry Phase Dates
  preliminaryEntryStart: Date,       // When athletes can submit preliminary entries
  preliminaryEntryDeadline: Date,    // Deadline for preliminary entries
  
  // Final Entry Phase Dates
  finalEntryStart: Date,             // When final entries open
  finalEntryDeadline: Date,          // Deadline for final entries
  
  // Event Configuration
  maxParticipants: number,
  entryFee: number,
  weightCategories: string[],        // E.g., ["55kg", "61kg", "67kg", ...]
  eventStatus: 'registration' | 'preliminary_entries' | 'final_entries' | 'competition' | 'completed' | 'cancelled',
  
  // Requirements
  requireQualifyingTotal: boolean,
  requireMedicalClearance: boolean
}
```

## API Endpoints

### Athlete Endpoints (Authenticated Users)

#### 1. Get My Registrations
```
GET /api/registrations
Authorization: Bearer <token>
```
Returns all registration records for the authenticated user.

**Response:**
```json
{
  "id": "uuid",
  "status": "registered | preliminary_submitted | final_submitted | confirmed",
  "weight_category": "75kg",
  "gender": "male",
  "entry_total": 300,
  "snatch_opener": 135,
  "cnj_opener": 165,
  "payment_status": "pending | completed",
  "registered_at": "2024-01-27T10:00:00Z",
  "event": {
    "id": "uuid",
    "title": "National Championship 2024",
    "start_date": "2024-03-15T09:00:00Z"
  }
}
```

#### 2. Register for Event
```
POST /api/registrations
Authorization: Bearer <token>
Content-Type: application/json

{
  "eventId": "uuid",
  "gender": "male | female",
  "weightCategory": "75kg",
  "clubName": "Elite Fitness",
  "federationId": "LWF-12345",
  "coachName": "John Coach",
  "coachPhone": "+94712345678",
  "coachEmail": "coach@example.com",
  "athleteNotes": "Optional notes"
}
```

**Response:** Returns created registration record

**Status Codes:**
- `201` - Successfully registered
- `400` - Event not found, registration closed, or already registered
- `409` - Already registered for this event

#### 3. Check Registration Status
```
GET /api/registrations/check/{eventId}
Authorization: Bearer <token>
```

**Response:**
```json
{
  "registered": true,
  "registration": { ...registration_data... }
}
```

#### 4. Submit Preliminary Entry
```
POST /api/registrations/{registrationId}/preliminary
Authorization: Bearer <token>
Content-Type: application/json

{
  "weightCategory": "75kg",
  "entryTotal": 300,
  "bestSnatch": 145,
  "bestCleanJerk": 155,
  "clubName": "Elite Fitness",
  "federationId": "LWF-12345",
  "coachName": "John Coach",
  "coachPhone": "+94712345678",
  "coachEmail": "coach@example.com"
}
```

**Requirements:**
- Event must be in `preliminary_entries` phase
- User must have `registered` or `preliminary_submitted` status
- `weightCategory` and `entryTotal` are required

#### 5. Submit Final Entry
```
POST /api/registrations/{registrationId}/final
Authorization: Bearer <token>
Content-Type: application/json

{
  "confirmedWeightCategory": "75kg",    // Optional, defaults to preliminary category
  "snatchOpener": 135,
  "cnjOpener": 165,
  "medicalClearance": true
}
```

**Requirements:**
- Event must be in `final_entries` phase
- User must have `preliminary_approved` or `final_submitted` status
- Opening attempts are required
- Medical clearance required if `event.requireMedicalClearance` is true

#### 6. Withdraw from Event
```
POST /api/registrations/{registrationId}/withdraw
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Personal reasons" // Optional
}
```

**Status Changes:** `registered/preliminary_submitted/final_submitted` → `withdrawn`

---

### Admin Endpoints

#### 1. Get Event Registrations
```
GET /api/admin/events/{eventId}/registrations
Authorization: Bearer <admin_token>
```
Get all registrations for a specific event.

#### 2. Get Registration Statistics
```
GET /api/admin/events/{eventId}/registrations/stats
Authorization: Bearer <admin_token>
```

**Response:**
```json
{
  "total": 45,
  "byStatus": {
    "registered": 10,
    "preliminary_submitted": 20,
    "preliminary_approved": 15
  },
  "byCategory": {
    "75kg": 18,
    "81kg": 15,
    "89kg": 12
  },
  "byGender": { "male": 30, "female": 15 },
  "byPayment": {
    "pending": 25,
    "completed": 20
  }
}
```

#### 3. Bulk Approve Preliminary Entries
```
POST /api/admin/registrations/approve-preliminary
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "registrationIds": ["uuid1", "uuid2", "uuid3"]
}
```

#### 4. Bulk Approve Final Entries
```
POST /api/admin/registrations/approve-final
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "registrationIds": ["uuid1", "uuid2", "uuid3"]
}
```

#### 5. Update Registration Status
```
PUT /api/admin/registrations/{registrationId}/status
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "status": "preliminary_approved | final_approved | confirmed",
  "adminNotes": "Optional notes",
  "lotNumber": 15,
  "sessionNumber": 2,
  "groupNumber": 1
}
```

#### 6. Assign Lot Numbers
```
POST /api/admin/events/{eventId}/assign-lots
Authorization: Bearer <admin_token>
```
Randomly assigns lot numbers to all confirmed athletes.

---

## Registration Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    EVENT REGISTRATION FLOW                       │
└─────────────────────────────────────────────────────────────────┘

PHASE 1: REGISTRATION (registrationStartDate → registrationEndDate)
├─ User registers for event
├─ Status: registered
├─ Required: gender, weight_category
└─ Admin can view registrations

       ↓

PHASE 2: PRELIMINARY ENTRIES (preliminaryEntryStart → preliminaryEntryDeadline)
├─ User submits preliminary entry
├─ Status: preliminary_submitted → preliminary_approved (admin)
├─ Required: entry_total, weight_category
├─ Optional: best_snatch, best_clean_jerk
└─ Admin bulk approves entries

       ↓

PHASE 3: FINAL ENTRIES (finalEntryStart → finalEntryDeadline)
├─ User confirms weight category
├─ Status: final_submitted → final_approved (admin)
├─ Required: snatch_opener, cnj_opener
├─ Medical clearance if required
└─ Admin bulk approves entries

       ↓

PAYMENT & CONFIRMATION (optional)
├─ Payment processing
├─ Status: payment_pending → confirmed
└─ Lot numbers assigned

       ↓

COMPETITION DAY
└─ Athlete participates with assigned lot number
```

## Database Schema

### event_registrations Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | FK to users |
| event_id | UUID | FK to events |
| status | VARCHAR | Current registration status |
| gender | VARCHAR | male/female |
| weight_category | VARCHAR | IWF weight category |
| entry_total | INTEGER | Total lifted in preliminary |
| snatch_opener | INTEGER | Opening snatch attempt |
| cnj_opener | INTEGER | Opening C&J attempt |
| payment_status | VARCHAR | pending/completed/failed |
| medical_clearance | BOOLEAN | Medical clearance status |
| registered_at | TIMESTAMP | When registered |
| preliminary_submitted_at | TIMESTAMP | When preliminary submitted |
| final_submitted_at | TIMESTAMP | When final submitted |
| confirmed_at | TIMESTAMP | When confirmed |

### Status Values
- `registered` - Initial registration complete
- `preliminary_submitted` - Awaiting admin review
- `preliminary_approved` - Ready for final entry
- `final_submitted` - Final entry submitted, awaiting approval
- `final_approved` - Ready for payment
- `payment_pending` - Awaiting payment
- `confirmed` - All done, ready to compete
- `withdrawn` - Athlete withdrew
- `disqualified` - Athlete disqualified

## Weight Categories (IWF Standards)

**Male:**
```
55kg, 61kg, 67kg, 73kg, 81kg, 89kg, 96kg, 102kg, 109kg, +109kg
```

**Female:**
```
45kg, 49kg, 55kg, 59kg, 64kg, 71kg, 76kg, 81kg, 87kg, +87kg
```

## Frontend Integration

The frontend already has complete UI components in place:

1. **Event Detail Page** (`src/app/events/[slug]/page.tsx`)
   - Displays event info and registration timeline
   - Registration modal
   - Preliminary entry modal
   - Final entry modal
   - Status display

2. **Dashboard** (`src/app/dashboard/page.tsx`)
   - Lists all user registrations
   - Shows current status
   - Quick action buttons

3. **Admin Events Page** (`src/app/admin/events/page.tsx`)
   - View event details
   - Create/edit events with date fields

## Testing Checklist

- [ ] Create test event with all date fields
- [ ] Register as user for event
- [ ] Submit preliminary entry (if in prelim phase)
- [ ] Submit final entry (if in final phase)
- [ ] View registrations in dashboard
- [ ] Admin: View registration statistics
- [ ] Admin: Bulk approve preliminary entries
- [ ] Admin: Bulk approve final entries
- [ ] Withdraw from event
- [ ] Check that registration deadline prevents late entries

## Common Issues & Solutions

### "Registration has not started yet"
- Ensure `registrationStartDate` is in the past
- Check server timezone is correct

### "Preliminary entries not open"
- Ensure `preliminaryEntryStart` is in the past
- Ensure `preliminaryEntryDeadline` is in the future
- Status must be `preliminary_entries` phase

### "Cannot submit final entry - preliminary must be approved first"
- Admin must bulk approve preliminary entries
- User status must be `preliminary_approved`

### Weight category mismatch
- Use exact IWF category names (e.g., "75kg" not "75")
- Ensure category is in event's `weightCategories` array

## Future Enhancements

1. **Payment Integration**
   - Stripe integration for entry fees
   - Payment tracking and receipts

2. **Medical Documentation**
   - Upload medical clearance documents
   - Document verification workflow

3. **Qualifying Totals**
   - Validate entry totals against minimum qualifying scores
   - Per-category qualifying standards

4. **Results & Scoring**
   - Record competition day lifts
   - Calculate Sinclair scores
   - Generate leaderboards

5. **Notifications**
   - Email notifications for deadline reminders
   - Status update notifications
   - Results notifications

6. **Reporting**
   - Generate athlete lists by category
   - Session/group assignments
   - Official meet sheet generation
