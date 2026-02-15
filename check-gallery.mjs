#!/usr/bin/env node

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

// Load environment variables
dotenv.config()

async function checkGalleryTable() {
  console.log('🔍 Checking gallery_images table...\n')
  
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
    console.error('❌ Missing Supabase configuration')
    process.exit(1)
  }

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)

  try {
    // Test if table exists and is accessible
    const { data, error } = await supabase
      .from('gallery_images')
      .select('*')
      .limit(1)

    if (error) {
      console.log('❌ Table check failed:', error.message)
      console.log('\n📋 Setup Required:')
      console.log('1. Go to Supabase Dashboard > SQL Editor')
      console.log('2. Run: migrations/create_gallery_images_table.sql')
      console.log('3. Restart your servers')
    } else {
      console.log('✅ gallery_images table exists and is accessible')
      console.log('📊 Current records:', data?.length || 0)
    }
  } catch (err) {
    console.error('❌ Connection failed:', err.message)
  }
}

checkGalleryTable()