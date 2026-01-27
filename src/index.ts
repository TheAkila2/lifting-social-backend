import express from 'express'
import cors from 'cors'
import routes from './routes'
import { PORT } from './config'
import { testConnection } from './utils/db'
import { startRSSCronJob } from './services/cron'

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
  app.use(cors())
  app.use(express.json())

  app.use(routes)

  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`)
    
    // Start RSS feed cron job (every 30 minutes)
    startRSSCronJob('*/30 * * * *')
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
