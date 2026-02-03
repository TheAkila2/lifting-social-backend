"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startRSSCronJob = startRSSCronJob;
exports.stopRSSCronJob = stopRSSCronJob;
exports.getRSSCronStatus = getRSSCronStatus;
exports.triggerRSSUpdate = triggerRSSUpdate;
const node_cron_1 = __importDefault(require("node-cron"));
const rss_1 = require("./rss");
let cronJob = null;
/**
 * Start RSS feed update cron job
 * Runs every 6 hours by default
 */
function startRSSCronJob(schedule = '0 */6 * * *') {
    if (cronJob) {
        console.log('⚠️  RSS cron job already running');
        return;
    }
    // Schedule: '0 */6 * * *' = every 6 hours at minute 0
    // For testing: '*/5 * * * *' = every 5 minutes
    cronJob = node_cron_1.default.schedule(schedule, async () => {
        console.log('\n🔄 RSS Cron Job Started:', new Date().toISOString());
        try {
            const result = await (0, rss_1.updateAllRSSFeeds)();
            console.log('\n✅ RSS Update Complete:');
            console.log(`   - Feeds processed: ${result.totalFeeds}`);
            console.log(`   - New posts saved: ${result.totalPosts}`);
            if (result.errors.length > 0) {
                console.log(`   - Errors: ${result.errors.length}`);
                result.errors.forEach(err => console.log(`     • ${err}`));
            }
        }
        catch (error) {
            console.error('❌ RSS Cron Job Error:', error);
        }
    });
    cronJob.start();
    console.log(`✅ RSS cron job started (schedule: ${schedule})`);
    console.log('   Next run will fetch updates from all active RSS feeds');
}
/**
 * Stop RSS feed update cron job
 */
function stopRSSCronJob() {
    if (cronJob) {
        cronJob.stop();
        cronJob = null;
        console.log('🛑 RSS cron job stopped');
    }
}
/**
 * Get cron job status
 */
function getRSSCronStatus() {
    return {
        running: cronJob !== null,
        nextRun: cronJob ? 'Based on schedule' : null
    };
}
/**
 * Run RSS update immediately (manual trigger)
 */
async function triggerRSSUpdate() {
    console.log('\n🚀 Manual RSS Update Triggered:', new Date().toISOString());
    try {
        const result = await (0, rss_1.updateAllRSSFeeds)();
        console.log('\n✅ Manual RSS Update Complete:');
        console.log(`   - Feeds processed: ${result.totalFeeds}`);
        console.log(`   - New posts saved: ${result.totalPosts}`);
        if (result.errors.length > 0) {
            console.log(`   - Errors: ${result.errors.length}`);
        }
        return result;
    }
    catch (error) {
        console.error('❌ Manual RSS Update Error:', error);
        throw error;
    }
}
