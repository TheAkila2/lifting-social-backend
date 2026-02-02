-- Add team-related fields to event_registrations table
-- Migration: Add team_name, team_manager, and phone_no columns

-- Add team name column (maps to club_name for compatibility)
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS team_name VARCHAR(255);

-- Add team manager column (maps to coach_name for compatibility)
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS team_manager VARCHAR(255);

-- Add phone number column (maps to coach_phone for compatibility)
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS phone_no VARCHAR(50);

-- Add notes column (maps to athlete_notes for compatibility)
ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS notes TEXT;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_event_registrations_team_name ON event_registrations(team_name);
CREATE INDEX IF NOT EXISTS idx_event_registrations_team_manager ON event_registrations(team_manager);

-- Comment explaining the schema
COMMENT ON COLUMN event_registrations.team_name IS 'Team or club name for the registration';
COMMENT ON COLUMN event_registrations.team_manager IS 'Name of the team manager or coach';
COMMENT ON COLUMN event_registrations.phone_no IS 'Contact phone number for the team manager';
COMMENT ON COLUMN event_registrations.notes IS 'Additional notes or special requirements';
