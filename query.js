import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY
);

async function run() {
    const { data: events, error } = await supabase.from('events').select('id, title, wl_system_competition_id, wl_system_config');
    console.log("EVENTS ERROR?", error);
    console.log("EVENTS DATA:", events);
}
run();
