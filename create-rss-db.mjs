import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

const supabase = createClient(
  'https://axhbgtkdvghjxtrcvbkc.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4aGJndGtkdmdoanh0cmN2YmtjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzQ0ODkzNCwiZXhwIjoyMDUzMDI0OTM0fQ.QD-u0JGUDkwQp67Bvt1VDK22Iox_PemSsjQnpMxV6zs'
);

async function setupRSS() {
  console.log('📡 Setting up RSS tables...\n');
  
  // Create rss_feeds table
  console.log('1. Creating rss_feeds table...');
  const { error: table1 } = await supabase.rpc('exec_sql', {
    query: `
      CREATE TABLE IF NOT EXISTS rss_feeds (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        url TEXT NOT NULL UNIQUE,
        description TEXT,
        category TEXT DEFAULT 'Weightlifting',
        active BOOLEAN DEFAULT true,
        last_fetched_at TIMESTAMPTZ,
        fetch_interval_hours INTEGER DEFAULT 6,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `
  });
  
  if (table1) {
    console.log('Note: Using direct SQL execution...');
    // Try direct table creation
    const { error: err } = await supabase.from('rss_feeds').select('id').limit(1);
    if (err && err.code === '42P01') {
      console.log('\n⚠️  Table creation needs to be done in Supabase Dashboard');
      console.log('\n📋 Copy and paste this SQL in Supabase Dashboard → SQL Editor:\n');
      const sql = readFileSync('lifting-social-backend/create-rss-tables.sql', 'utf8');
      console.log(sql);
      process.exit(1);
    }
  } else {
    console.log('✅ rss_feeds table created');
  }
  
  // Update stories table
  console.log('\n2. Adding RSS columns to stories table...');
  const { error: table2 } = await supabase.rpc('exec_sql', {
    query: `
      ALTER TABLE stories 
      ADD COLUMN IF NOT EXISTS is_external BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS original_url TEXT,
      ADD COLUMN IF NOT EXISTS source_name TEXT,
      ADD COLUMN IF NOT EXISTS source_url TEXT,
      ADD COLUMN IF NOT EXISTS external_author TEXT,
      ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ DEFAULT NOW();
    `
  });
  
  if (table2) console.log('Note: stories columns may already exist');
  else console.log('✅ Stories table updated');
  
  // Create indexes
  console.log('\n3. Creating indexes...');
  await supabase.rpc('exec_sql', { query: 'CREATE INDEX IF NOT EXISTS idx_stories_is_external ON stories(is_external);' });
  await supabase.rpc('exec_sql', { query: 'CREATE INDEX IF NOT EXISTS idx_stories_published_at ON stories(published_at DESC);' });
  await supabase.rpc('exec_sql', { query: 'CREATE INDEX IF NOT EXISTS idx_rss_feeds_active ON rss_feeds(active);' });
  console.log('✅ Indexes created');
  
  // Insert default feeds
  console.log('\n4. Adding default RSS feeds...');
  const feeds = [
    {
      name: 'Weightlifting House',
      url: 'https://www.weighthouseblog.com/feed/',
      description: 'Weightlifting news, interviews, and analysis',
      category: 'Weightlifting',
      active: true
    },
    {
      name: 'Catalyst Athletics',
      url: 'https://www.catalystathletics.com/rss.xml',
      description: 'Olympic weightlifting training resources',
      category: 'Training',
      active: true
    },
    {
      name: 'All Things Gym',
      url: 'https://www.allthingsgym.com/feed/',
      description: 'Weightlifting videos and articles',
      category: 'Weightlifting',
      active: true
    },
    {
      name: 'BarBend',
      url: 'https://barbend.com/feed/',
      description: 'Strength sports news and training',
      category: 'Strength',
      active: true
    }
  ];
  
  for (const feed of feeds) {
    const { error } = await supabase.from('rss_feeds').insert(feed);
    if (error) {
      if (error.code === '23505') {
        console.log(`  ✓ ${feed.name} already exists`);
      } else {
        console.log(`  ⚠️  Error adding ${feed.name}:`, error.message);
      }
    } else {
      console.log(`  ✅ Added ${feed.name}`);
    }
  }
  
  console.log('\n✨ RSS setup complete!');
  process.exit(0);
}

setupRSS().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
