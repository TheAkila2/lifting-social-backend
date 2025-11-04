// Verify database users
import { connectDB } from './dist/utils/db.js'
import { User } from './dist/models/user.js'

async function checkUsers() {
  try {
    await connectDB()
    console.log('✅ Connected to MongoDB')
    
    const users = await User.find({})
    console.log(`\n📊 Found ${users.length} users in database:\n`)
    
    if (users.length === 0) {
      console.log('❌ No users found! Run: npm run seed')
      process.exit(1)
    }
    
    users.forEach(user => {
      console.log(`👤 ${user.role.toUpperCase()}: ${user.name}`)
      console.log(`   Email: ${user.email}`)
      console.log(`   ID: ${user._id}`)
      console.log(`   Password Hash: ${user.password.substring(0, 20)}...`)
      console.log('')
    })
    
    console.log('✅ Database check complete!')
    console.log('\n🔑 Login Credentials:')
    console.log('   Admin: admin@lift.social / password123')
    console.log('   Demo:  demo@lift.social / password123')
    
    process.exit(0)
  } catch (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkUsers()
