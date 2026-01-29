-- Event Registrations Table Migration
-- Comprehensive registration system with support for preliminary and final entries

-- Create event_registrations table
CREATE TABLE IF NOT EXISTS event_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  
  -- Registration Status
  status VARCHAR(50) DEFAULT 'registered' CHECK (
    status IN (
      'registered', 
      'preliminary_submitted', 
      'preliminary_approved', 
      'final_submitted', 
      'final_approved', 
      'payment_pending', 
      'confirmed', 
      'withdrawn', 
      'disqualified'
    )
  ),
  
  -- Basic Registration Info
  gender VARCHAR(50) NOT NULL,
  weight_category VARCHAR(50),
  club_name VARCHAR(255),
  federation_id VARCHAR(255),
  athlete_notes TEXT,
  
  -- Coach Information
  coach_name VARCHAR(255),
  coach_phone VARCHAR(50),
  coach_email VARCHAR(255),
  
  -- Preliminary Entry Data
  entry_total INTEGER,
  best_snatch INTEGER,
  best_clean_jerk INTEGER,
  qualifying_total INTEGER,
  
  -- Final Entry Data
  confirmed_weight_category VARCHAR(50),
  snatch_opener INTEGER,
  cnj_opener INTEGER,
  
  -- Medical & Documentation
  medical_clearance BOOLEAN DEFAULT false,
  medical_clearance_date TIMESTAMP WITH TIME ZONE,
  medical_clearance_document_url TEXT,
  
  -- Payment Information
  payment_status VARCHAR(50) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_amount DECIMAL(10, 2),
  payment_method VARCHAR(100),
  payment_date TIMESTAMP WITH TIME ZONE,
  payment_transaction_id VARCHAR(255),
  
  -- Scoring & Results
  snatch_result INTEGER,
  clean_jerk_result INTEGER,
  total_result INTEGER,
  competition_rank INTEGER,
  sinclair_score DECIMAL(8, 2),
  
  -- Admin Notes
  admin_notes TEXT,
  withdrawal_reason TEXT,
  
  -- Timestamps
  registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  preliminary_submitted_at TIMESTAMP WITH TIME ZONE,
  final_submitted_at TIMESTAMP WITH TIME ZONE,
  confirmed_at TIMESTAMP WITH TIME ZONE,
  withdrawn_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(user_id, event_id) -- Prevent duplicate registrations for same event
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id ON event_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_status ON event_registrations(status);
CREATE INDEX IF NOT EXISTS idx_event_registrations_payment_status ON event_registrations(payment_status);
CREATE INDEX IF NOT EXISTS idx_event_registrations_registered_at ON event_registrations(registered_at);
CREATE INDEX IF NOT EXISTS idx_event_registrations_user_event ON event_registrations(user_id, event_id);

-- Create trigger to auto-update updated_at timestamp
CREATE TRIGGER update_event_registrations_updated_at BEFORE UPDATE ON event_registrations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add new fields to events table if they don't exist
ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_start_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS registration_end_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS preliminary_entry_start TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS preliminary_entry_deadline TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS final_entry_start TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS final_entry_deadline TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS event_status VARCHAR(50) DEFAULT 'registration' CHECK (
  event_status IN ('registration', 'preliminary_entries', 'final_entries', 'competition', 'completed', 'cancelled')
);
ALTER TABLE events ADD COLUMN IF NOT EXISTS weight_categories TEXT[] DEFAULT '{}';
ALTER TABLE events ADD COLUMN IF NOT EXISTS require_qualifying_total BOOLEAN DEFAULT false;
ALTER TABLE events ADD COLUMN IF NOT EXISTS require_medical_clearance BOOLEAN DEFAULT false;
ALTER TABLE events ADD COLUMN IF NOT EXISTS max_participants INTEGER;

-- Create view for easier queries
CREATE OR REPLACE VIEW event_registration_summary AS
SELECT 
  er.id,
  er.user_id,
  er.event_id,
  er.status,
  er.weight_category,
  er.gender,
  er.entry_total,
  er.snatch_opener,
  er.cnj_opener,
  er.payment_status,
  er.registered_at,
  e.title as event_title,
  e.start_date,
  e.preliminary_entry_deadline,
  e.final_entry_deadline,
  u.name as user_name,
  u.email as user_email
FROM event_registrations er
JOIN events e ON er.event_id = e.id
JOIN users u ON er.user_id = u.id;
