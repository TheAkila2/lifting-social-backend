#!/usr/bin/env node

import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

// Load environment variables
dotenv.config()

async function createGalleryTable() {
  console.log('🚀 Creating gallery_images table...\n')
  
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.error('❌ Missing Supabase service key configuration')
    console.error('Please ensure SUPABASE_SERVICE_KEY is set in your .env file')
    return false
  }

  // Use service role key for admin operations
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY,
    {
      auth: { persistSession: false }
    }
  )

  try {
    // Read the migration SQL
    const migrationSQL = readFileSync('./migrations/create_gallery_images_table.sql', 'utf8')
    
    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0)

    console.log(`📝 Executing ${statements.length} SQL statements...`)

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';'
      console.log(`   ${i + 1}. ${statement.substring(0, 50)}...`)
      
      // Use the sql method to execute raw SQL
      const { error } = await supabase.rpc('exec_sql', { 
        query: statement 
      })

      if (error) {
        console.log(`   ❌ Failed: ${error.message}`)
        // Continue with other statements
      } else {
        console.log(`   ✅ Success`)
      }
    }

    // Verify table creation
    const { data, error } = await supabase
      .from('gallery_images')
      .select('id')
      .limit(1)

    if (!error) {
      console.log('\n✅ gallery_images table created successfully!')
      return true
    } else {
      throw new Error(`Verification failed: ${error.message}`)
    }

  } catch (err) {
    console.error('\n❌ Automatic creation failed:', err.message)
    console.log('\n📋 Please create the table manually:')
    console.log('1. Go to: https://supabase.com/dashboard/project/[your-project]/sql')
    console.log('2. Copy the SQL from: migrations/create_gallery_images_table.sql')
    console.log('3. Paste and click "Run"')
    console.log('4. Restart your development server')
    return false
  }
}

// Main execution wrapper
if (import.meta.url === `file://${process.argv[1]}`) {
  createGalleryTable()
    .then(success => {
      if (success) {
        console.log('\n🎉 Setup complete! Your gallery is ready to use.')
      }
      process.exit(success ? 0 : 1)
    })
    .catch(console.error)
}

export { createGalleryTable }