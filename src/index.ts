import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import routes from './routes'
import { PORT } from './config'
import { testConnection } from './utils/db'
import { startRSSCronJob } from './services/cron'
import { initializeWebSocket } from './services/websocket'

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
  
  app.use(cors())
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
    res.status(500).json({ error: 'Internal server error', details: err.message })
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
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
