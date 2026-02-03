import cron from 'node-cron'
import { updateAllRSSFeeds } from './rss'

let cronJob: cron.ScheduledTask | null = null

/**
 * Start RSS feed update cron job
 * Runs every 6 hours by default
 */
export function startRSSCronJob(schedule: string = '0 */6 * * *') {
  if (cronJob) {
    console.log('⚠️  RSS cron job already running')
    return
  }

  // Schedule: '0 */6 * * *' = every 6 hours at minute 0
  // For testing: '*/5 * * * *' = every 5 minutes
  cronJob = cron.schedule(schedule, async () => {
    console.log('\n🔄 RSS Cron Job Started:', new Date().toISOString())
    
    try {
      const result = await updateAllRSSFeeds()
      
      console.log('\n✅ RSS Update Complete:')
      console.log(`   - Feeds processed: ${result.totalFeeds}`)
      console.log(`   - New posts saved: ${result.totalPosts}`)
      
      if (result.errors.length > 0) {
        console.log(`   - Errors: ${result.errors.length}`)
        result.errors.forEach(err => console.log(`     • ${err}`))
      }
    } catch (error) {
      console.error('❌ RSS Cron Job Error:', error)
    }
  })

  cronJob.start()
  console.log(`✅ RSS cron job started (schedule: ${schedule})`)
  console.log('   Next run will fetch updates from all active RSS feeds')
}

/**
 * Stop RSS feed update cron job
 */
export function stopRSSCronJob() {
  if (cronJob) {
    cronJob.stop()
    cronJob = null
    console.log('🛑 RSS cron job stopped')
  }
}

/**
 * Get cron job status
 */
export function getRSSCronStatus() {
  return {
    running: cronJob !== null,
    nextRun: cronJob ? 'Based on schedule' : null
  }
}

/**
 * Run RSS update immediately (manual trigger)
 */
export async function triggerRSSUpdate() {
  console.log('\n🚀 Manual RSS Update Triggered:', new Date().toISOString())
  
  try {
    const result = await updateAllRSSFeeds()
    
    console.log('\n✅ Manual RSS Update Complete:')
    console.log(`   - Feeds processed: ${result.totalFeeds}`)
    console.log(`   - New posts saved: ${result.totalPosts}`)
    
    if (result.errors.length > 0) {
      console.log(`   - Errors: ${result.errors.length}`)
    }
    
    return result
  } catch (error) {
    console.error('❌ Manual RSS Update Error:', error)
    throw error
  }
}
