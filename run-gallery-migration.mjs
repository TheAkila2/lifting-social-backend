#!/usr/bin/env node

import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import pkg from 'pg'

const { Client } = pkg

// Load environment variables
dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function runGalleryMigration() {
  console.log('🚀 Starting Gallery Migration...\n')
  
  // Check required environment variables
  const requiredVars = ['SUPABASE_DB_URL']
  const missingVars = requiredVars.filter(varName => !process.env[varName])
  
  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:')
    missingVars.forEach(varName => console.error(`   - ${varName}`))
    console.error('\n💡 Add these to your .env file in the backend directory.')
    process.exit(1)
  }

  const client = new Client({
    connectionString: process.env.SUPABASE_DB_URL,
    ssl: { rejectUnauthorized: false }
  })

  try {
    // Connect to database
    console.log('📡 Connecting to Supabase...')
    await client.connect()
    console.log('✅ Connected to database')

    // Read migration file
    const migrationPath = join(__dirname, 'migrations', 'create_gallery_images_table.sql')
    console.log('📄 Reading migration file:', migrationPath)
    
    const migrationSQL = readFileSync(migrationPath, 'utf8')
    console.log('✅ Migration file loaded')

    // Execute migration
    console.log('🔧 Running migration...')
    await client.query(migrationSQL)
    console.log('✅ Migration completed successfully')

    // Verify table creation
    console.log('🔍 Verifying table creation...')
    const result = await client.query(`
      SELECT table_name, column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'gallery_images' 
      ORDER BY ordinal_position
    `)

    if (result.rows.length > 0) {
      console.log('✅ gallery_images table created with columns:')
      result.rows.forEach(row => {
        console.log(`   - ${row.column_name} (${row.data_type})`)
      })
    } else {
      console.log('❌ Table verification failed')
    }

    console.log('\n🎉 Gallery Migration Complete!')
    console.log('You can now use the gallery management features.')

  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

// Run migration if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runGalleryMigration().catch(console.error)
}

export default runGalleryMigration