import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function run() {
  const { data: regs } = await supabase.from('event_registrations').select('id, session_number, lot_number').eq('competition_id', '4eb8cec5-2166-4ddd-b81f-360a2aa38cb2');
  console.dir(regs, { depth: null });
  const { data: sess } = await supabase.from('sessions').select('id, session_number, status').eq('competition_id', '4eb8cec5-2166-4ddd-b81f-360a2aa38cb2');
  console.dir(sess, { depth: null });
}
run();
