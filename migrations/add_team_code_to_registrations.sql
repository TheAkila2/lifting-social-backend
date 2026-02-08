-- Add team_code to event_registrations table

ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS team_code VARCHAR(50);

COMMENT ON COLUMN event_registrations.team_code IS 'Team code (can be country code like LKA, USA or custom identifier like TEAM01)';
