-- LiftSync licensing: admin-issued, expirable activation codes bound to a
-- Google-authenticated app user. See WL-System plan "LiftSync — Google +
-- Activation Code Licensing System" for full context.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS liftsync_app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT,
  avatar TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS liftsync_activation_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  note TEXT,
  created_by UUID NOT NULL REFERENCES website_users(id),
  assigned_app_user_id UUID REFERENCES liftsync_app_users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_liftsync_activation_codes_status ON liftsync_activation_codes(status);
CREATE INDEX IF NOT EXISTS idx_liftsync_activation_codes_assigned_user ON liftsync_activation_codes(assigned_app_user_id);
CREATE INDEX IF NOT EXISTS idx_liftsync_app_users_google_id ON liftsync_app_users(google_id);
