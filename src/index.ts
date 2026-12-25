import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import routes from './routes'
import { PORT } from './config'
import { testConnection } from './utils/db'
import { startRSSCronJob, startFacebookSyncCronJob } from './services/cron'
import { initializeWebSocket } from './services/websocket'
import { paymentWebhook } from './controllers/payments'
import { payhereNotify } from './controllers/payhere'
import { handleWebhook as facebookWebhook } from './controllers/facebook'

async function main() {
  try {
    const connected = await testConnection()
    if (connected) {
      console.log('Connected to Supabase')
    } else {
      console.warn('Supabase connection test failed')
    }
  } catch (err) {
    console.warn('Supabase connection warning:', err)
  }

  const app = express()
  const httpServer = createServer(app)

  // Behind Railway/Vercel proxies, trust the first proxy so req.ip reflects the
  // real client (needed for rate limiting).
  app.set('trust proxy', 1)

  // Restrict CORS to known browser origins. Requests with no Origin header
  // (server-to-server, curl, the WL-System sync) are allowed through.
  const allowedOrigins = (
    process.env.CORS_ORIGINS ||
    [
      process.env.FRONTEND_URL,
      'http://localhost:3001',
      'http://localhost:4173',
      'https://www.theliftingsocial.com',
      'https://theliftingsocial.com',
      'https://store.theliftingsocial.com',
      // The standalone LiftSync marketing/download site (apps/website),
      // separate Vercel project from the main site.
      'https://liftsync.theliftingsocial.com',
      // The LiftSync desktop app's renderer is served by its own local
      // Express server on this fixed port (apps/desktop/src/server/config),
      // so requests to /api/liftsync/* genuinely originate from this origin
      // in every installation, not a web page.
      'http://localhost:47293',
    ]
      .filter(Boolean)
      .join(',')
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
        return cb(new Error('Not allowed by CORS'))
      },
      credentials: true,
    })
  )
  // Stripe webhook: must receive the exact raw bytes to verify its
  // signature, so it's mounted ahead of the global JSON body parser below.
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), paymentWebhook)
  // Facebook webhook: Meta signs the exact raw bytes with X-Hub-Signature-256,
  // so this must also be mounted ahead of the global JSON body parser.
  app.post('/api/facebook/webhook', express.raw({ type: 'application/json' }), facebookWebhook)
  // PayHere IPN: posted as application/x-www-form-urlencoded, not JSON - its
  // signature is computed over discrete field values (not raw bytes), so a
  // normal parsed body is fine, just needs its own urlencoded parser since
  // there's no global one for the rest of the app.
  app.post('/api/payments/payhere/notify', express.urlencoded({ extended: true }), payhereNotify)

  app.use(express.json())

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`📥 ${req.method} ${req.path}`)
    next()
  })

  app.use(routes)

  // Global error handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('🚨 Unhandled error:', err)
    const isProd = process.env.NODE_ENV === 'production'
    res.status(500).json({ error: 'Internal server error', ...(isProd ? {} : { details: err.message }) })
  })

  // Initialize WebSocket server for live competition updates
  initializeWebSocket(httpServer)
  console.log('WebSocket server initialized for live competitions')

  httpServer.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`)
    console.log(`WebSocket available at ws://localhost:${PORT}`)
    
    // Start RSS feed cron job if enabled
    const rssCronEnabled = process.env.ENABLE_RSS_CRON !== 'false'
    if (rssCronEnabled) {
      const schedule = process.env.RSS_CRON_SCHEDULE || '0 */6 * * *'
      startRSSCronJob(schedule)
    } else {
      console.log('RSS cron job disabled (set ENABLE_RSS_CRON to enable)')
    }

    // Start Facebook Page sync cron job if enabled (backup to the webhook path)
    const fbCronEnabled = process.env.ENABLE_FB_SYNC_CRON !== 'false'
    if (fbCronEnabled) {
      const fbSchedule = process.env.FB_SYNC_CRON_SCHEDULE || '*/30 * * * *'
      startFacebookSyncCronJob(fbSchedule)
    } else {
      console.log('Facebook sync cron job disabled (set ENABLE_FB_SYNC_CRON to enable)')
    }
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
