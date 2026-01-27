-- Event Registrations Table for Weightlifting Competition Entries
CREATE TABLE IF NOT EXISTS event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Core relationships
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  
  -- Registration status flow
  status VARCHAR(50) DEFAULT 'registered' CHECK (status IN (
    'registered',
    'preliminary_submitted',
    'preliminary_approved',
    'final_submitted',
    'final_approved',
    'payment_pending',
    'confirmed',
    'withdrawn',
    'disqualified'
  )),
  
  -- Timestamps
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  preliminary_submitted_at TIMESTAMPTZ,
  final_submitted_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  
  -- Athlete Competition Details
  weight_category VARCHAR(20),
  confirmed_weight_category VARCHAR(20),
  gender VARCHAR(10) CHECK (gender IN ('male', 'female')),
  
  -- Performance data
  entry_total INTEGER,
  best_snatch INTEGER,
  best_clean_jerk INTEGER,
  qualifying_total INTEGER,
  
  -- Opening attempts
  snatch_opener INTEGER,
  cnj_opener INTEGER,
  
  -- Athlete/Club info
  club_name VARCHAR(255),
  federation_id VARCHAR(100),
  
  -- Coach/Handler details
  coach_name VARCHAR(255),
  coach_phone VARCHAR(50),
  coach_email VARCHAR(255),
  
  -- Medical & Documents
  medical_clearance BOOLEAN DEFAULT FALSE,
  medical_certificate_url TEXT,
  
  -- Competition assignment
  lot_number INTEGER,
  session_number VARCHAR(10),
  platform_number INTEGER,
  group_number INTEGER,
  
  -- Payment
  payment_status VARCHAR(50) DEFAULT 'unpaid' CHECK (payment_status IN (
    'unpaid', 'pending', 'paid', 'refunded', 'waived'
  )),
  payment_id VARCHAR(255),
  payment_amount DECIMAL(10,2),
  payment_date TIMESTAMPTZ,
  
  -- Notes
  athlete_notes TEXT,
  admin_notes TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, event_id)
);

-- Add columns to events table
ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_start_date TIMESTAMPTZ;
ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_end_date TIMESTAMPTZ;
ALTER TABLE events ADD COLUMN IF NOT EXISTS preliminary_entry_start TIMESTAMPTZ;
ALTER TABLE events ADD COLUMN IF NOT EXISTS preliminary_entry_deadline TIMESTAMPTZ;
ALTER TABLE events ADD COLUMN IF NOT EXISTS final_entry_start TIMESTAMPTZ;
ALTER TABLE events ADD COLUMN IF NOT EXISTS final_entry_deadline TIMESTAMPTZ;
ALTER TABLE events ADD COLUMN IF NOT EXISTS event_status VARCHAR(50) DEFAULT 'draft';
ALTER TABLE events ADD COLUMN IF NOT EXISTS weight_categories JSONB DEFAULT '[]';
ALTER TABLE events ADD COLUMN IF NOT EXISTS require_qualifying_total BOOLEAN DEFAULT FALSE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS min_qualifying_totals JSONB DEFAULT '{}';
ALTER TABLE events ADD COLUMN IF NOT EXISTS require_medical_clearance BOOLEAN DEFAULT FALSE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS allow_coach_registration BOOLEAN DEFAULT TRUE;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_event_registrations_user ON event_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_event ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_status ON event_registrations(status);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(event_status);
