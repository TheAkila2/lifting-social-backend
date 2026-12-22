-- Self-serve trial activation codes: a signed-in LiftingSocial website user
-- can generate their own 10-day LiftSync code without admin involvement.
-- `source` distinguishes these from admin-issued codes in the dashboard.
-- Renewable with no limit: generate-code reuses an existing active
-- self-serve code if one isn't expired yet, otherwise mints a fresh one -
-- so each account holds at most one active self-serve code at a time.
ALTER TABLE liftsync_activation_codes
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('admin', 'self_serve'));

CREATE INDEX IF NOT EXISTS idx_liftsync_activation_codes_created_by_source
  ON liftsync_activation_codes(created_by, source);
