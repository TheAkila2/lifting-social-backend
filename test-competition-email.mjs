import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

console.log('🔍 Testing Competition Email System')
console.log('=' .repeat(50))

// Test 1: Check environment variables
console.log('\n1️⃣ Checking Environment Variables:')
console.log('✓ EMAIL_USER:', process.env.EMAIL_USER)
console.log('✓ EMAIL_APP_PASSWORD:', process.env.EMAIL_APP_PASSWORD ? '***configured***' : '❌ MISSING')
console.log('✓ FRONTEND_URL:', process.env.FRONTEND_URL)

// Test 2: Import and test email service
console.log('\n2️⃣ Testing Email Service Import:')
try {
  const emailModule = await import('./src/services/email.ts')
  console.log('✓ Email service imported:', typeof emailModule.sendEmail === 'function' ? 'Success' : 'Failed')
  
  // Test 3: Import competition emails
  console.log('\n3️⃣ Testing Competition Email Service Import:')
  const competitionEmailModule = await import('./src/services/competitionEmails.ts')
  console.log('✓ sendRegistrationConfirmation:', typeof competitionEmailModule.sendRegistrationConfirmation === 'function' ? 'Success' : 'Failed')
  console.log('✓ sendRegistrationApproval:', typeof competitionEmailModule.sendRegistrationApproval === 'function' ? 'Success' : 'Failed')
  console.log('✓ sendPreliminaryApproval:', typeof competitionEmailModule.sendPreliminaryApproval === 'function' ? 'Success' : 'Failed')
  console.log('✓ sendFinalEntryApproval:', typeof competitionEmailModule.sendFinalEntryApproval === 'function' ? 'Success' : 'Failed')
  console.log('✓ sendEntryDeclined:', typeof competitionEmailModule.sendEntryDeclined === 'function' ? 'Success' : 'Failed')
  
  // Test 4: Send actual test emails
  console.log('\n4️⃣ Sending Test Emails:')
  
  console.log('\n📧 Test 1: Registration Confirmation Email')
  const result1 = await competitionEmailModule.sendRegistrationConfirmation({
    userEmail: process.env.EMAIL_USER,
    athleteName: 'Test Athlete',
    competitionName: 'Test Competition 2026',
    competitionDate: 'Saturday, February 15, 2026',
    competitionLocation: 'Colombo, Sri Lanka',
    registrationType: 'individual',
    weightCategory: '73kg',
    ageCategory: 'Senior'
  })
  console.log('Result:', result1)
  
  console.log('\n📧 Test 2: Registration Approval Email')
  const result2 = await competitionEmailModule.sendRegistrationApproval({
    userEmail: process.env.EMAIL_USER,
    athleteName: 'Test Athlete',
    competitionName: 'Test Competition 2026',
    competitionDate: 'Saturday, February 15, 2026',
    preliminaryEntryOpen: true,
    preliminaryStartDate: 'February 8, 2026'
  })
  console.log('Result:', result2)
  
  console.log('\n📧 Test 3: Preliminary Approval Email')
  const result3 = await competitionEmailModule.sendPreliminaryApproval({
    userEmail: process.env.EMAIL_USER,
    athleteName: 'Test Athlete',
    competitionName: 'Test Competition 2026',
    entryTotal: 250,
    finalEntryOpen: true,
    finalStartDate: 'February 12, 2026'
  })
  console.log('Result:', result3)
  
  console.log('\n📧 Test 4: Final Entry Approval Email')
  const result4 = await competitionEmailModule.sendFinalEntryApproval({
    userEmail: process.env.EMAIL_USER,
    athleteName: 'Test Athlete',
    competitionName: 'Test Competition 2026',
    competitionDate: 'Saturday, February 15, 2026'
  })
  console.log('Result:', result4)
  
  console.log('\n📧 Test 5: Entry Declined Email')
  const result5 = await competitionEmailModule.sendEntryDeclined({
    userEmail: process.env.EMAIL_USER,
    athleteName: 'Test Athlete',
    competitionName: 'Test Competition 2026',
    entryType: 'preliminary',
    reason: 'Entry total exceeds competition limit',
    canResubmit: true
  })
  console.log('Result:', result5)
  
  console.log('\n✅ All tests completed!')
  console.log('Check your email inbox:', process.env.EMAIL_USER)
  
} catch (error) {
  console.error('\n❌ Error during testing:', error)
  console.error('Error details:', error.message)
  console.error('Stack:', error.stack)
}
