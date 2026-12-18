"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startRSSCronJob = startRSSCronJob;
exports.stopRSSCronJob = stopRSSCronJob;
exports.getRSSCronStatus = getRSSCronStatus;
exports.startFacebookSyncCronJob = startFacebookSyncCronJob;
exports.stopFacebookSyncCronJob = stopFacebookSyncCronJob;
exports.getFacebookSyncCronStatus = getFacebookSyncCronStatus;
exports.triggerRSSUpdate = triggerRSSUpdate;
const node_cron_1 = __importDefault(require("node-cron"));
const rss_1 = require("./rss");
const facebookSync_1 = require("./facebookSync");
let cronJob = null;
let fbCronJob = null;
// Start RSS feed update cron job; default every 6 hours
function startRSSCronJob(schedule = '0 */6 * * *') {
    if (cronJob) {
        console.log('⚠️  RSS cron job already running');
        return;
    }
    cronJob = node_cron_1.default.schedule(schedule, async () => {
        console.log('\n🔄 RSS Cron Job Started:', new Date().toISOString());
        try {
            const result = await (0, rss_1.updateAllRSSFeeds)();
            console.log('\n✅ RSS Update Complete:');
            console.log(`   - Feeds processed: ${result.totalFeeds}`);
            console.log(`   - New posts saved: ${result.totalPosts}`);
            if (result.errors.length > 0) {
                console.log(`   - Errors: ${result.errors.length}`);
                result.errors.forEach((err) => console.log(`     • ${err}`));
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
function stopRSSCronJob() {
    if (cronJob) {
        cronJob.stop();
        cronJob = null;
        console.log('🛑 RSS cron job stopped');
    }
}
function getRSSCronStatus() {
    return {
        running: cronJob !== null,
        nextRun: cronJob ? 'Based on schedule' : null,
    };
}
// Start Facebook Page sync cron job; default every 30 minutes, matching the
// "scheduled sync as backup" requirement alongside the webhook-driven path.
function startFacebookSyncCronJob(schedule = '*/30 * * * *') {
    if (fbCronJob) {
        console.log('⚠️  Facebook sync cron job already running');
        return;
    }
    fbCronJob = node_cron_1.default.schedule(schedule, async () => {
        console.log('\n🔄 Facebook Sync Cron Job Started:', new Date().toISOString());
        try {
            const result = await (0, facebookSync_1.syncFacebookPosts)('manual');
            console.log('\n✅ Facebook Sync Complete:');
            console.log(`   - Posts fetched: ${result.fetched}`);
            console.log(`   - New posts inserted: ${result.inserted}`);
            console.log(`   - Already synced (skipped): ${result.skipped}`);
            if (result.errors.length > 0) {
                console.log(`   - Errors: ${result.errors.length}`);
                result.errors.forEach((err) => console.log(`     • ${err}`));
            }
        }
        catch (error) {
            console.error('❌ Facebook Sync Cron Job Error:', error);
        }
    });
    fbCronJob.start();
    console.log(`✅ Facebook sync cron job started (schedule: ${schedule})`);
}
function stopFacebookSyncCronJob() {
    if (fbCronJob) {
        fbCronJob.stop();
        fbCronJob = null;
        console.log('🛑 Facebook sync cron job stopped');
    }
}
function getFacebookSyncCronStatus() {
    return {
        running: fbCronJob !== null,
    };
}
// Manual trigger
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
