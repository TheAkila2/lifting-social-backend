import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'

const SUPABASE_URL = 'https://fahwbcprlefxhcraexyq.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhaHdiY3BybGVmeGhjcmFleHlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0ODIyODAsImV4cCI6MjA4NTA1ODI4MH0.3ySAtf7JRi4mETOsPLWavHeLnkU3rdcSz_6DxV6mDlk'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function setupRSSTables() {
  try {
    console.log('Setting up RSS tables in Supabase...\n')

    // Create rss_feeds table
    console.log('Creating rss_feeds table...')
    const { error: createFeedsError } = await supabase.rpc('exec_sql', {
      sql: `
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
    })

    if (createFeedsError) {
      console.log('Note: rss_feeds table might already exist or need manual creation')
    } else {
      console.log('✓ rss_feeds table created')
    }

    // Update stories table
    console.log('Updating stories table...')
    const { error: updateStoriesError } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE stories 
        ADD COLUMN IF NOT EXISTS is_external BOOLEAN DEFAULT false,
        ADD COLUMN IF NOT EXISTS original_url TEXT,
        ADD COLUMN IF NOT EXISTS source_name TEXT,
        ADD COLUMN IF NOT EXISTS source_url TEXT,
        ADD COLUMN IF NOT EXISTS external_author TEXT,
        ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ DEFAULT NOW();
      `
    })

    if (updateStoriesError) {
      console.log('Note: stories table updates might need manual execution')
    } else {
      console.log('✓ stories table updated')
    }

    console.log('\n✅ Setup complete!')
    console.log('\n📋 Next steps:')
    console.log('1. If tables were not created automatically, run create-rss-tables.sql manually in Supabase SQL Editor')
    console.log('2. Restart the backend server')
    console.log('3. Go to /admin/rss-feeds to manage feeds')
    console.log('4. Click "Refresh All" to fetch posts from RSS feeds')

  } catch (error) {
    console.error('Error:', error)
    console.log('\n⚠️  Please run the SQL in create-rss-tables.sql manually in Supabase SQL Editor')
  }
}

setupRSSTables()
