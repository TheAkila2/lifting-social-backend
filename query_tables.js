import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function run() {
  const { data, error } = await supabase.from('information_schema.tables').select('table_name').eq('table_schema', 'public');
  // Wait, supersonic client can't query information schema.
  // Let's just list known possible tables
  const tables = ['events', 'competitions', 'event_registrations', 'sessions', 'attempts', 'live_scoreboard', 'website_competitions', 'wl_system_competitions'];
  for (const t of tables) {
    const res = await supabase.from(t).select('id').limit(1);
    console.log(t, !res.error);
  }
}
run();
