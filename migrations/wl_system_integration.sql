-- WL-System Integration - Database Schema Updates
-- Adds fields for syncing with competition management system

-- Add WL-System integration fields to events table
ALTER TABLE events ADD COLUMN IF NOT EXISTS wl_system_competition_id VARCHAR(255) UNIQUE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS sync_status VARCHAR(50) DEFAULT 'pending' CHECK (
  sync_status IN ('pending', 'synced', 'sync_failed', 'partial_sync', 'manual')
);
ALTER TABLE events ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS competition_status VARCHAR(50) DEFAULT 'scheduled' CHECK (
  competition_status IN ('scheduled', 'registration_open', 'entries_closed', 'in_progress', 'completed', 'cancelled')
);
ALTER TABLE events ADD COLUMN IF NOT EXISTS wl_system_config JSONB DEFAULT '{}';

-- Add WL-System integration fields to event_registrations table
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS wl_athlete_id VARCHAR(255);
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS lot_number INTEGER;
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS session_number INTEGER;
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS group_number VARCHAR(50);
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS actual_bodyweight DECIMAL(5,2);
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS weigh_in_time TIMESTAMP WITH TIME ZONE;
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS weigh_in_status VARCHAR(50) DEFAULT 'pending' CHECK (
  weigh_in_status IN ('pending', 'completed', 'failed', 'not_required')
);
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS sync_to_wl_system BOOLEAN DEFAULT false;
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS synced_at TIMESTAMP WITH TIME ZONE;

-- Create competition_results table for storing live and final results
CREATE TABLE IF NOT EXISTS competition_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_id UUID NOT NULL REFERENCES event_registrations(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  
  -- Snatch Attempts
  snatch_1_weight INTEGER,
  snatch_1_result VARCHAR(20) CHECK (snatch_1_result IN ('good_lift', 'no_lift', 'withdrew', 'dns')),
  snatch_1_timestamp TIMESTAMP WITH TIME ZONE,
  snatch_1_referee_decision VARCHAR(10), -- 'WWW', 'RRR', 'WWR', etc.
  
  snatch_2_weight INTEGER,
  snatch_2_result VARCHAR(20) CHECK (snatch_2_result IN ('good_lift', 'no_lift', 'withdrew', 'dns')),
  snatch_2_timestamp TIMESTAMP WITH TIME ZONE,
  snatch_2_referee_decision VARCHAR(10),
  
  snatch_3_weight INTEGER,
  snatch_3_result VARCHAR(20) CHECK (snatch_3_result IN ('good_lift', 'no_lift', 'withdrew', 'dns')),
  snatch_3_timestamp TIMESTAMP WITH TIME ZONE,
  snatch_3_referee_decision VARCHAR(10),
  
  best_snatch INTEGER,
  
  -- Clean & Jerk Attempts
  clean_jerk_1_weight INTEGER,
  clean_jerk_1_result VARCHAR(20) CHECK (clean_jerk_1_result IN ('good_lift', 'no_lift', 'withdrew', 'dns')),
  clean_jerk_1_timestamp TIMESTAMP WITH TIME ZONE,
  clean_jerk_1_referee_decision VARCHAR(10),
  
  clean_jerk_2_weight INTEGER,
  clean_jerk_2_result VARCHAR(20) CHECK (clean_jerk_2_result IN ('good_lift', 'no_lift', 'withdrew', 'dns')),
  clean_jerk_2_timestamp TIMESTAMP WITH TIME ZONE,
  clean_jerk_2_referee_decision VARCHAR(10),
  
  clean_jerk_3_weight INTEGER,
  clean_jerk_3_result VARCHAR(20) CHECK (clean_jerk_3_result IN ('good_lift', 'no_lift', 'withdrew', 'dns')),
  clean_jerk_3_timestamp TIMESTAMP WITH TIME ZONE,
  clean_jerk_3_referee_decision VARCHAR(10),
  
  best_clean_jerk INTEGER,
  
  -- Final Results
  total INTEGER,
  sinclair_score DECIMAL(8,2),
  category_rank INTEGER,
  overall_rank INTEGER,
  session_rank INTEGER,
  
  -- Awards & Recognition
  medals JSONB DEFAULT '{"gold": false, "silver": false, "bronze": false}',
  awards TEXT[],
  records_broken TEXT[],
  
  -- Additional Data
  notes TEXT,
  video_url TEXT,
  photos TEXT[],
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(registration_id, event_id)
);

-- Create live_competition_state table for real-time data during competition
CREATE TABLE IF NOT EXISTS live_competition_state (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  
  -- Current Session Info
  current_session INTEGER,
  current_group VARCHAR(50),
  current_lift_type VARCHAR(20) CHECK (current_lift_type IN ('snatch', 'clean_jerk', 'break')),
  
  -- Current Athlete
  current_athlete_id UUID REFERENCES event_registrations(id),
  current_athlete_name VARCHAR(255),
  current_attempt_number INTEGER,
  current_weight INTEGER,
  
  -- Timer State
  timer_running BOOLEAN DEFAULT false,
  timer_started_at TIMESTAMP WITH TIME ZONE,
  timer_duration INTEGER DEFAULT 60, -- seconds
  timer_remaining INTEGER,
  
  -- Decision State
  decision_made BOOLEAN DEFAULT false,
  referee_decisions JSONB, -- {left: 'white', center: 'white', right: 'red'}
  jury_override BOOLEAN DEFAULT false,
  
  -- Next Athlete
  next_athlete_id UUID REFERENCES event_registrations(id),
  next_athlete_name VARCHAR(255),
  next_weight INTEGER,
  
  -- Lifting Order Queue
  lifting_order JSONB, -- Array of athlete IDs in order
  
  -- Status
  is_active BOOLEAN DEFAULT false,
  last_update TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Only one active state per event
  UNIQUE(event_id)
);

-- Create sync_log table for tracking all sync operations
CREATE TABLE IF NOT EXISTS sync_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  sync_type VARCHAR(50) NOT NULL, -- 'competition_create', 'athlete_sync', 'results_sync', 'live_update'
  direction VARCHAR(20) NOT NULL, -- 'wl_to_website', 'website_to_wl'
  status VARCHAR(50) NOT NULL, -- 'success', 'failed', 'partial'
  request_data JSONB,
  response_data JSONB,
  error_message TEXT,
  sync_duration INTEGER, -- milliseconds
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_wl_competition_id ON events(wl_system_competition_id);
CREATE INDEX IF NOT EXISTS idx_events_sync_status ON events(sync_status);
CREATE INDEX IF NOT EXISTS idx_events_competition_status ON events(competition_status);

CREATE INDEX IF NOT EXISTS idx_registrations_wl_athlete_id ON event_registrations(wl_athlete_id);
CREATE INDEX IF NOT EXISTS idx_registrations_lot_number ON event_registrations(event_id, lot_number);
CREATE INDEX IF NOT EXISTS idx_registrations_sync_status ON event_registrations(sync_to_wl_system);

CREATE INDEX IF NOT EXISTS idx_results_event_id ON competition_results(event_id);
CREATE INDEX IF NOT EXISTS idx_results_registration_id ON competition_results(registration_id);
CREATE INDEX IF NOT EXISTS idx_results_category_rank ON competition_results(event_id, category_rank);

CREATE INDEX IF NOT EXISTS idx_live_state_event_id ON live_competition_state(event_id);
CREATE INDEX IF NOT EXISTS idx_live_state_active ON live_competition_state(is_active);

CREATE INDEX IF NOT EXISTS idx_sync_log_event_id ON sync_log(event_id);
CREATE INDEX IF NOT EXISTS idx_sync_log_type ON sync_log(sync_type);
CREATE INDEX IF NOT EXISTS idx_sync_log_created_at ON sync_log(created_at);

-- Create trigger for updated_at on competition_results
CREATE TRIGGER update_competition_results_updated_at 
  BEFORE UPDATE ON competition_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for updated_at on live_competition_state
CREATE TRIGGER update_live_competition_state_updated_at 
  BEFORE UPDATE ON live_competition_state
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create view for live scoreboard data
CREATE OR REPLACE VIEW live_scoreboard AS
SELECT 
  er.id as registration_id,
  er.event_id,
  e.title as event_title,
  u.name as athlete_name,
  er.gender,
  er.weight_category,
  er.lot_number,
  er.session_number,
  er.group_number,
  er.club_name,
  er.snatch_opener,
  er.cnj_opener,
  cr.snatch_1_weight,
  cr.snatch_1_result,
  cr.snatch_2_weight,
  cr.snatch_2_result,
  cr.snatch_3_weight,
  cr.snatch_3_result,
  cr.best_snatch,
  cr.clean_jerk_1_weight,
  cr.clean_jerk_1_result,
  cr.clean_jerk_2_weight,
  cr.clean_jerk_2_result,
  cr.clean_jerk_3_weight,
  cr.clean_jerk_3_result,
  cr.best_clean_jerk,
  cr.total,
  cr.sinclair_score,
  cr.category_rank,
  cr.medals
FROM event_registrations er
JOIN events e ON er.event_id = e.id
JOIN users u ON er.user_id = u.id
LEFT JOIN competition_results cr ON er.id = cr.registration_id
WHERE er.status IN ('confirmed', 'final_approved')
ORDER BY er.event_id, er.weight_category, er.lot_number;

-- Create view for competition summary
CREATE OR REPLACE VIEW competition_summary AS
SELECT 
  e.id as event_id,
  e.title,
  e.start_date,
  e.competition_status,
  e.wl_system_competition_id,
  e.sync_status,
  COUNT(DISTINCT er.id) as total_registrations,
  COUNT(DISTINCT CASE WHEN er.status = 'confirmed' THEN er.id END) as confirmed_athletes,
  COUNT(DISTINCT CASE WHEN cr.id IS NOT NULL THEN cr.id END) as athletes_with_results,
  COUNT(DISTINCT CASE WHEN cr.total > 0 THEN cr.id END) as completed_lifters,
  MAX(cr.updated_at) as last_result_update
FROM events e
LEFT JOIN event_registrations er ON e.id = er.event_id
LEFT JOIN competition_results cr ON er.id = cr.registration_id
GROUP BY e.id, e.title, e.start_date, e.competition_status, e.wl_system_competition_id, e.sync_status;
