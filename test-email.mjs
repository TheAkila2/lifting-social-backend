import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

console.log('📧 Testing email configuration...')
console.log('EMAIL_USER:', process.env.EMAIL_USER)
console.log('EMAIL_APP_PASSWORD:', process.env.EMAIL_APP_PASSWORD ? '***configured***' : 'MISSING')
console.log('FRONTEND_URL:', process.env.FRONTEND_URL)

async function testEmail() {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    })

    console.log('\n✅ Transporter created')
    
    // Verify transporter
    const verified = await transporter.verify()
    console.log('✅ Transporter verified:', verified)

    // Send test email
    const info = await transporter.sendMail({
      from: `"Lifting Social Test" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER, // Send to yourself
      subject: 'Test Email - Competition Registration',
      html: `
        <h1>Test Email</h1>
        <p>This is a test email from your Lifting Social backend.</p>
        <p>If you receive this, email notifications are working!</p>
      `,
    })

    console.log('✅ Email sent successfully!')
    console.log('Message ID:', info.messageId)
    console.log('Response:', info.response)
  } catch (error) {
    console.error('❌ Email test failed:', error)
  }
}

testEmail()
