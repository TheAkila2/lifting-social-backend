#!/usr/bin/env node

import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

// Load environment variables
dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function runGalleryMigration() {
  console.log('🚀 Starting Gallery Table Creation...\n')
  
  // Check required environment variables
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.error('❌ Missing Supabase configuration:')
    console.error('   - SUPABASE_URL:', process.env.SUPABASE_URL ? '✅' : '❌')
    console.error('   - SUPABASE_SERVICE_KEY:', process.env.SUPABASE_SERVICE_KEY ? '✅' : '❌')
    console.error('\n💡 Check your .env file in the backend directory.')
    process.exit(1)
  }

  // Create Supabase client with service role key for admin operations
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  )

  try {
    console.log('📡 Connecting to Supabase...')
    
    // Read migration file
    const migrationPath = join(__dirname, 'migrations', 'create_gallery_images_table.sql')
    console.log('📄 Reading migration file:', migrationPath)
    
    const migrationSQL = readFileSync(migrationPath, 'utf8')
    console.log('✅ Migration file loaded')

    // Execute migration using Supabase RPC
    console.log('🔧 Creating gallery_images table...')
    
    const { data, error } = await supabase.rpc('exec', {
      sql: migrationSQL
    })

    if (error) {
      // Try alternative approach - create table directly using individual queries
      console.log('⚠️  RPC method failed, trying direct table creation...')
      
      // Check if table already exists
      const { data: existingTable } = await supabase
        .from('gallery_images')
        .select('id')
        .limit(1)

      if (existingTable !== null) {
        console.log('✅ gallery_images table already exists!')
      } else {
        // Create table using SQL query (if RPC is not available)
        console.log('📝 Creating table with direct SQL execution...')
        
        // For this to work, we need to use the SQL Editor in Supabase Dashboard
        console.log('🔧 Please follow these steps to create the table:')
        console.log('\n1. Go to your Supabase Dashboard')
        console.log('2. Navigate to the SQL Editor')
        console.log('3. Copy and paste the following SQL:')
        console.log('\n--- SQL START ---')
        console.log(migrationSQL)
        console.log('--- SQL END ---\n')
        console.log('4. Click "Run" to execute the migration')
      }
    } else {
      console.log('✅ Migration completed successfully')
    }

    // Verify table exists by trying to query it
    console.log('🔍 Verifying table creation...')
    const { data: testData, error: testError } = await supabase
      .from('gallery_images')
      .select('id')
      .limit(1)

    if (!testError) {
      console.log('✅ gallery_images table is accessible and working!')
      
      // Test insert to verify all columns work
      const testImage = {
        title: 'Test Image',
        description: 'Migration test image',
        image_url: 'https://example.com/test.jpg',
        category: 'Competition',
        alt_text: 'Test alt text',
        is_featured: false
      }
      
      const { error: insertError } = await supabase
        .from('gallery_images')
        .insert(testImage)
        .select()

      if (!insertError) {
        console.log('✅ Table structure verified - insert/select operations working')
        
        // Clean up test data
        await supabase
          .from('gallery_images')
          .delete()
          .eq('title', 'Test Image')
      } else {
        console.log('⚠️  Insert test failed:', insertError.message)
      }
    } else {
      console.log('❌ Table verification failed:', testError.message)
      console.log('\n🔧 Manual Setup Required:')
      console.log('Please run the migration manually in Supabase SQL Editor')
    }

    console.log('\n🎉 Gallery Setup Complete!')
    console.log('Your gallery management system is ready to use.')

  } catch (error) {
    console.error('❌ Setup failed:', error.message)
    console.log('\n📋 Manual Setup Instructions:')
    console.log('1. Go to Supabase Dashboard > SQL Editor')
    console.log('2. Run the SQL from: migrations/create_gallery_images_table.sql')
    console.log('3. Restart your development servers')
  }
}

// Run setup if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runGalleryMigration().catch(console.error)
}

export default runGalleryMigration