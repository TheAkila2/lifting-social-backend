import express from 'express'
import cors from 'cors'
import routes from './routes'
import { PORT } from './config'
import { connectDB } from './utils/db'

async function main() {
  try {
    await connectDB()
    console.log('Connected to MongoDB')
  } catch (err) {
    console.warn('MongoDB connection warning:', err)
  }

  const app = express()
  app.use(cors())
  app.use(express.json())

  app.use(routes)

  app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
