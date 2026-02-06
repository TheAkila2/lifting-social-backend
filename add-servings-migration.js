const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://wqbbupsusxmgabppcjqj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndxYmJ1cHN1c3htZ2FicHBjanFqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNjk0ODU4NywiZXhwIjoyMDUyNTI0NTg3fQ.UjNVDDN9lQWkWWZg2KmBCMUPZ4X-xEW9_dI4kPrcKxk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function addServingsColumn() {
  console.log('Adding servings column to products table...');
  
  // Check if column already exists by trying to select it
  const { data, error } = await supabase
    .from('products')
    .select('servings')
    .limit(1);
  
  if (error) {
    if (error.message.includes('column') && error.message.includes('does not exist')) {
      console.log('Column does not exist. Please run this SQL in Supabase dashboard:');
      console.log('ALTER TABLE products ADD COLUMN servings VARCHAR(100);');
    } else {
      console.error('Error:', error);
    }
  } else {
    console.log('Servings column already exists!');
  }
}

addServingsColumn();
