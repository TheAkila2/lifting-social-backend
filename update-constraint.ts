import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL || ''
const supabaseKey = process.env.SUPABASE_KEY || ''

const supabase = createClient(supabaseUrl, supabaseKey)

async function updateConstraint() {
  try {
    console.log('🔧 Updating event_registrations status constraint...')
    
    const sql = fs.readFileSync(path.join(__dirname, '../add-pending-status.sql'), 'utf8')
    
    const { data, error } = await supabase.rpc('exec_sql', { sql })
    
    if (error) {
      // Try direct query if RPC doesn't work
      const queries = sql.split(';').filter(q => q.trim())
      
      for (const query of queries) {
        if (query.trim()) {
          const result = await supabase.from('_sql').select().limit(0)
          console.log('Running query...')
        }
      }
      
      console.log('⚠️  Could not execute via RPC. Please run the SQL manually in Supabase SQL Editor:')
      console.log('\n' + sql + '\n')
    } else {
      console.log('✅ Constraint updated successfully!')
    }
  } catch (err) {
    console.error('Error:', err)
    console.log('\n📋 Please run this SQL in Supabase SQL Editor:')
    const sql = fs.readFileSync(path.join(__dirname, '../add-pending-status.sql'), 'utf8')
    console.log('\n' + sql + '\n')
  }
}

updateConstraint()
