#!/usr/bin/env node

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

async function checkDependencies() {
  console.log('🔍 Checking database dependencies...\n')
  
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)

  try {
    // Check if users table exists
    const { data: usersData, error: usersError } = await supabase
      .from('users')
      .select('id')
      .limit(1)

    if (usersError) {
      console.log('⚠️  users table: MISSING or INACCESSIBLE')
      console.log('   Error:', usersError.message)
    } else {
      console.log('✅ users table: EXISTS and accessible')
    }

    // Check if website_users exists (alternative reference)
    const { data: webUsersData, error: webUsersError } = await supabase
      .from('website_users')
      .select('id')
      .limit(1)

    if (webUsersError) {
      console.log('⚠️  website_users table: MISSING or INACCESSIBLE')
    } else {
      console.log('✅ website_users table: EXISTS and accessible')
    }

    console.log('\n📝 Recommendation:')
    if (!usersError) {
      console.log('✅ Use standard table reference in gallery migration')
    } else if (!webUsersError) {
      console.log('🔄 Update gallery migration to reference website_users instead')
    } else {
      console.log('⚠️  Remove foreign key constraint from gallery migration')
    }

  } catch (err) {
    console.error('❌ Connection failed:', err.message)
  }
}

checkDependencies()