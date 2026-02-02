const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function test() {
  // Try the exact query from controller
  const userId = 'd05030f4-644d-4cf2-854e-8732ab0d08f9';
  const { data, error } = await supabase
    .from('event_registrations')
    .select(`
      *,
      competition:competitions (
        id, name, slug, date, end_date, location, venue, cover_image,
        status, entry_fee, registration_start, registration_end,
        preliminary_entry_open, preliminary_entry_start, preliminary_entry_end,
        final_entry_open, final_entry_start, final_entry_end,
        is_published
      )
    `)
    .eq('user_id', userId)
    .order('registered_at', { ascending: false });
    
  console.log('Error:', error ? error.message : 'none');
  console.log('Data count:', data?.length);
  if (data && data.length > 0) {
    console.log('First reg status:', data[0].status);
    console.log('Competition name:', data[0].competition?.name);
  }
}

test().then(() => process.exit(0));
