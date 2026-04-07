import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
async function run() {
  const { data } = await supabase.from('event_registrations').select('id, session_id').not('session_id', 'is', null);
  console.dir(data, { depth: null });
}
run();
