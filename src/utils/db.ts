import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from '../config'

let supabaseClient: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      throw new Error('SUPABASE_URL and SUPABASE_KEY must be set in environment')
    }
    
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY)
  }
  
  return supabaseClient
}

export async function testConnection() {
  try {
    const client = getSupabaseClient()
    const { error } = await client.from('website_users').select('count').limit(1)
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = relation does not exist
      throw error
    }
    
    return true
  } catch (err) {
    console.error('Supabase connection error:', err)
    return false
  }
}
