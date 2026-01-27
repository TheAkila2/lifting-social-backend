import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://fahwbcprlefxhcraexyq.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhaHdiY3BybGVmeGhjcmFleHlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0ODIyODAsImV4cCI6MjA4NTA1ODI4MH0.3ySAtf7JRi4mETOsPLWavHeLnkU3rdcSz_6DxV6mDlk'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function cleanupStories() {
  try {
    console.log('🧹 Cleaning up old non-RSS stories...\n')

    // First, check what we have
    const { data: allStories, error: fetchError } = await supabase
      .from('stories')
      .select('id, title, is_external')
    
    if (fetchError) {
      console.error('Error fetching stories:', fetchError)
      return
    }

    const internalStories = allStories?.filter(s => !s.is_external) || []
    const externalStories = allStories?.filter(s => s.is_external) || []

    console.log(`📊 Current Stories:`)
    console.log(`   - Internal (manual) stories: ${internalStories.length}`)
    console.log(`   - External (RSS) stories: ${externalStories.length}`)
    console.log(`   - Total: ${allStories?.length || 0}`)

    if (internalStories.length === 0) {
      console.log('\n✅ No internal stories to delete. Database is clean!')
      return
    }

    console.log('\n📋 Internal stories to be deleted:')
    internalStories.forEach(s => {
      console.log(`   - ${s.title}`)
    })

    // Delete all internal (non-RSS) stories
    const { error: deleteError } = await supabase
      .from('stories')
      .delete()
      .eq('is_external', false)

    if (deleteError) {
      console.error('Error deleting stories:', deleteError)
      return
    }

    console.log(`\n✅ Deleted ${internalStories.length} internal stories`)
    console.log(`✅ Kept ${externalStories.length} RSS stories`)
    console.log('\n🎉 Stories page now shows only RSS aggregated content!')

  } catch (error) {
    console.error('Error:', error)
  }
}

cleanupStories()
