import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from '../config'

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error('Missing Supabase configuration. Please check SUPABASE_URL and SUPABASE_KEY in .env')
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
