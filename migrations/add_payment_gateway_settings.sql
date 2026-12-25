-- Admin-controlled active payment gateway for the shop checkout. Singleton
-- row, same pattern as media_page_settings. 'payment_gateway' here means
-- which one customers currently see/use at checkout - not a record of which
-- gateway any individual order was actually paid through (that's the new
-- orders.payment_gateway column below).
CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_payment_gateway TEXT NOT NULL DEFAULT 'stripe' CHECK (active_payment_gateway IN ('stripe', 'payhere')),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO app_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE app_settings DISABLE ROW LEVEL SECURITY;

-- Records which gateway actually processed a given order, independent of
-- whatever app_settings.active_payment_gateway is set to later - so past
-- orders stay accurate even after the admin switches the active gateway.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_gateway TEXT CHECK (payment_gateway IN ('stripe', 'payhere'));

-- Internal admin note on an order (e.g. "called customer, redelivering" or
-- "duplicate, verify before refund") - never shown to the customer.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note TEXT;
