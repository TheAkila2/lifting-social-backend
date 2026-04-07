import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function run() {
  const { data, error } = await supabase.from('competitions').select('*').limit(1);
  if (data && data.length) {
    console.log(Object.keys(data[0]));
  }
}
run();
