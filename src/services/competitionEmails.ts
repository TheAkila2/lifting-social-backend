import { sendEmail } from './email'

// ==================== COMPETITION REGISTRATION EMAIL TEMPLATES ====================

// Registration Confirmation Email (initial registration)
export function getRegistrationConfirmationEmail(data: {
  athleteName: string
  competitionName: string
  competitionDate: string
  competitionLocation: string
  registrationType: 'individual' | 'team'
  teamName?: string
  weightCategory?: string
  ageCategory?: string
  dashboardUrl: string
}) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Registration Confirmed</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background-color: #000000; padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px;">Lifting Social</h1>
                </td>
              </tr>

              <!-- Success Icon -->
              <tr>
                <td style="padding: 40px 30px 20px; text-align: center;">
                  <div style="width: 80px; height: 80px; background-color: #3b82f6; border-radius: 50%; margin: 0 auto; display: flex; align-items: center; justify-content: center;">
                    <span style="color: white; font-size: 40px;">✓</span>
                  </div>
                </td>
              </tr>

              <!-- Message -->
              <tr>
                <td style="padding: 0 30px 30px; text-align: center;">
                  <h2 style="margin: 0 0 10px; color: #000000; font-size: 24px;">Registration Received!</h2>
                  <p style="margin: 0 0 20px; color: #666666; font-size: 16px;">
                    Hi ${data.athleteName},
                  </p>
                  <p style="margin: 0; color: #666666; font-size: 16px;">
                    Your registration for <strong>${data.competitionName}</strong> has been received and is pending approval.
                  </p>
                </td>
              </tr>

              <!-- Competition Details -->
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #f9f9f9; padding: 25px; border-radius: 8px;">
                    <h3 style="margin: 0 0 15px; color: #000000; font-size: 18px;">Competition Details</h3>
                    <table width="100%" cellpadding="8" cellspacing="0">
                      <tr>
                        <td style="color: #666666; font-size: 14px;">Event:</td>
                        <td style="color: #000000; font-size: 14px; font-weight: bold; text-align: right;">${data.competitionName}</td>
                      </tr>
                      <tr>
                        <td style="color: #666666; font-size: 14px;">Date:</td>
                        <td style="color: #000000; font-size: 14px; font-weight: bold; text-align: right;">${data.competitionDate}</td>
                      </tr>
                      <tr>
                        <td style="color: #666666; font-size: 14px;">Location:</td>
                        <td style="color: #000000; font-size: 14px; font-weight: bold; text-align: right;">${data.competitionLocation}</td>
                      </tr>
                      ${data.registrationType === 'team' ? `
                      <tr>
                        <td style="color: #666666; font-size: 14px;">Team:</td>
                        <td style="color: #000000; font-size: 14px; font-weight: bold; text-align: right;">${data.teamName}</td>
                      </tr>
                      ` : `
                      ${data.weightCategory ? `
                      <tr>
                        <td style="color: #666666; font-size: 14px;">Category:</td>
                        <td style="color: #000000; font-size: 14px; font-weight: bold; text-align: right;">${data.weightCategory}kg</td>
                      </tr>
                      ` : ''}
                      `}
                    </table>
                  </div>
                </td>
              </tr>

              <!-- Next Steps -->
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6;">
                    <h4 style="margin: 0 0 10px; color: #1e40af; font-size: 16px;">What Happens Next?</h4>
                    <ol style="margin: 0; padding-left: 20px; color: #666666; font-size: 14px; line-height: 1.8;">
                      <li>We will review your registration</li>
                      <li>You'll receive an email once approved</li>
                      <li>Submit your preliminary entry when the preliminary form opens</li>
                      <li>Submit your final entry before the deadline</li>
                    </ol>
                  </div>
                </td>
              </tr>

              <!-- CTA Button -->
              <tr>
                <td style="padding: 0 30px 40px; text-align: center;">
                  <a href="${data.dashboardUrl}" style="display: inline-block; padding: 15px 40px; background-color: #000000; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                    View Dashboard
                  </a>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 30px; background-color: #f9f9f9; text-align: center; border-top: 1px solid #eee;">
                  <p style="margin: 0 0 10px; color: #666666; font-size: 14px;">
                    Questions? Contact us at <a href="mailto:support@liftingsocial.lk" style="color: #000000;">theliftingsocial@gmail.com</a>
                  </p>
                  <p style="margin: 0; color: #999999; font-size: 12px;">
                    © 2026 Lifting Social. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `
}

// Registration Approved Email
export function getRegistrationApprovedEmail(data: {
  athleteName: string
  competitionName: string
  competitionDate: string
  preliminaryEntryOpen: boolean
  preliminaryStartDate?: string
  dashboardUrl: string
}) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Registration Approved</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background-color: #000000; padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px;">🏋️ Lifting Social</h1>
                </td>
              </tr>

              <!-- Success Icon -->
              <tr>
                <td style="padding: 40px 30px 20px; text-align: center;">
                  <div style="width: 80px; height: 80px; background-color: #10b981; border-radius: 50%; margin: 0 auto; display: flex; align-items: center; justify-content: center;">
                    <span style="color: white; font-size: 40px;">🎉</span>
                  </div>
                </td>
              </tr>

              <!-- Message -->
              <tr>
                <td style="padding: 0 30px 30px; text-align: center;">
                  <h2 style="margin: 0 0 10px; color: #000000; font-size: 24px;">Registration Approved!</h2>
                  <p style="margin: 0 0 20px; color: #666666; font-size: 16px;">
                    Hi ${data.athleteName},
                  </p>
                  <p style="margin: 0; color: #666666; font-size: 16px;">
                    Great news! Your registration for <strong>${data.competitionName}</strong> has been approved by the admin.
                  </p>
                </td>
              </tr>

              <!-- Action Required -->
              ${data.preliminaryEntryOpen ? `
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #dcfce7; padding: 20px; border-radius: 8px; border-left: 4px solid #10b981;">
                    <h4 style="margin: 0 0 10px; color: #065f46; font-size: 16px;">⚡ Action Required</h4>
                    <p style="margin: 0; color: #065f46; font-size: 14px;">
                      Preliminary entry submission is now <strong>OPEN</strong>! Please submit your entry total and bodyweight.
                    </p>
                  </div>
                </td>
              </tr>
              ` : `
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6;">
                    <h4 style="margin: 0 0 10px; color: #1e40af; font-size: 16px;">📅 Next Step</h4>
                    <p style="margin: 0; color: #1e40af; font-size: 14px;">
                      Preliminary entry opens on <strong>${data.preliminaryStartDate}</strong>. We'll send you a reminder when it's time to submit.
                    </p>
                  </div>
                </td>
              </tr>
              `}

              <!-- CTA Button -->
              <tr>
                <td style="padding: 0 30px 40px; text-align: center;">
                  <a href="${data.dashboardUrl}" style="display: inline-block; padding: 15px 40px; background-color: #10b981; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                    ${data.preliminaryEntryOpen ? 'Submit Preliminary Entry' : 'View Dashboard'}
                  </a>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 30px; background-color: #f9f9f9; text-align: center; border-top: 1px solid #eee;">
                  <p style="margin: 0 0 10px; color: #666666; font-size: 14px;">
                    Questions? Contact us at <a href="mailto:support@liftingsocial.lk" style="color: #000000;">support@liftingsocial.lk</a>
                  </p>
                  <p style="margin: 0; color: #999999; font-size: 12px;">
                    © 2026 Lifting Social. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `
}

// Preliminary Entry Approved Email
export function getPreliminaryApprovedEmail(data: {
  athleteName: string
  competitionName: string
  entryTotal: number
  finalEntryOpen: boolean
  finalStartDate?: string
  dashboardUrl: string
}) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Preliminary Entry Approved</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background-color: #000000; padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px;">🏋️ Lifting Social</h1>
                </td>
              </tr>

              <!-- Success Icon -->
              <tr>
                <td style="padding: 40px 30px 20px; text-align: center;">
                  <div style="width: 80px; height: 80px; background-color: #3b82f6; border-radius: 50%; margin: 0 auto; display: flex; align-items: center; justify-content: center;">
                    <span style="color: white; font-size: 40px;">💪</span>
                  </div>
                </td>
              </tr>

              <!-- Message -->
              <tr>
                <td style="padding: 0 30px 30px; text-align: center;">
                  <h2 style="margin: 0 0 10px; color: #000000; font-size: 24px;">Preliminary Entry Approved!</h2>
                  <p style="margin: 0 0 20px; color: #666666; font-size: 16px;">
                    Hi ${data.athleteName},
                  </p>
                  <p style="margin: 0; color: #666666; font-size: 16px;">
                    Your preliminary entry for <strong>${data.competitionName}</strong> has been approved!
                  </p>
                </td>
              </tr>

              <!-- Entry Details -->
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #f9f9f9; padding: 25px; border-radius: 8px; text-align: center;">
                    <p style="margin: 0 0 10px; color: #666666; font-size: 14px;">Entry Total</p>
                    <p style="margin: 0; color: #3b82f6; font-size: 32px; font-weight: bold;">${data.entryTotal}kg</p>
                  </div>
                </td>
              </tr>

              <!-- Next Step -->
              ${data.finalEntryOpen ? `
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #dcfce7; padding: 20px; border-radius: 8px; border-left: 4px solid #10b981;">
                    <h4 style="margin: 0 0 10px; color: #065f46; font-size: 16px;">⚡ Final Entry Open</h4>
                    <p style="margin: 0; color: #065f46; font-size: 14px;">
                      You can now submit your final entry with opening weights!
                    </p>
                  </div>
                </td>
              </tr>
              ` : `
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6;">
                    <h4 style="margin: 0 0 10px; color: #1e40af; font-size: 16px;">📅 Next Step</h4>
                    <p style="margin: 0; color: #1e40af; font-size: 14px;">
                      Final entry opens on <strong>${data.finalStartDate}</strong>. We'll notify you when it's time to submit your opening weights.
                    </p>
                  </div>
                </td>
              </tr>
              `}

              <!-- CTA Button -->
              <tr>
                <td style="padding: 0 30px 40px; text-align: center;">
                  <a href="${data.dashboardUrl}" style="display: inline-block; padding: 15px 40px; background-color: #000000; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                    ${data.finalEntryOpen ? 'Submit Final Entry' : 'View Dashboard'}
                  </a>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 30px; background-color: #f9f9f9; text-align: center; border-top: 1px solid #eee;">
                  <p style="margin: 0 0 10px; color: #666666; font-size: 14px;">
                    Questions? Contact us at <a href="mailto:support@liftingsocial.lk" style="color: #000000;">support@liftingsocial.lk</a>
                  </p>
                  <p style="margin: 0; color: #999999; font-size: 12px;">
                    © 2026 Lifting Social. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `
}

// Final Entry Approved Email
export function getFinalEntryApprovedEmail(data: {
  athleteName: string
  competitionName: string
  competitionDate: string
  dashboardUrl: string
}) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Final Entry Approved - Ready to Compete!</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background-color: #000000; padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px;">🏋️ Lifting Social</h1>
                </td>
              </tr>

              <!-- Success Icon -->
              <tr>
                <td style="padding: 40px 30px 20px; text-align: center;">
                  <div style="width: 80px; height: 80px; background-color: #10b981; border-radius: 50%; margin: 0 auto; display: flex; align-items: center; justify-content: center;">
                    <span style="color: white; font-size: 40px;">🏆</span>
                  </div>
                </td>
              </tr>

              <!-- Message -->
              <tr>
                <td style="padding: 0 30px 30px; text-align: center;">
                  <h2 style="margin: 0 0 10px; color: #000000; font-size: 24px;">You're All Set!</h2>
                  <p style="margin: 0 0 20px; color: #666666; font-size: 16px;">
                    Hi ${data.athleteName},
                  </p>
                  <p style="margin: 0; color: #666666; font-size: 16px;">
                    Your final entry has been approved. You're all set for <strong>${data.competitionName}</strong>!
                  </p>
                </td>
              </tr>

              <!-- Competition Info -->
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6;">
                    <h4 style="margin: 0 0 10px; color: #1e40af; font-size: 16px;">📅 Competition Day</h4>
                    <p style="margin: 0; color: #1e40af; font-size: 14px;">
                      <strong>${data.competitionDate}</strong><br/>
                      Make sure to arrive early for weigh-in. Good luck!
                    </p>
                  </div>
                </td>
              </tr>

              <!-- CTA Button -->
              <tr>
                <td style="padding: 0 30px 40px; text-align: center;">
                  <a href="${data.dashboardUrl}" style="display: inline-block; padding: 15px 40px; background-color: #000000; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                    View Full Details
                  </a>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding: 30px; background-color: #f9f9f9; text-align: center; border-top: 1px solid #eee;">
                  <p style="margin: 0 0 10px; color: #666666; font-size: 14px;">
                    Questions? Contact us at <a href="mailto:support@liftingsocial.lk" style="color: #000000;">support@liftingsocial.lk</a>
                  </p>
                  <p style="margin: 0; color: #999999; font-size: 12px;">
                    © 2026 Lifting Social. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `
}

// Entry Declined Email
export function getEntryDeclinedEmail(data: {
  athleteName: string
  competitionName: string
  entryType: 'preliminary' | 'final'
  reason?: string
  canResubmit: boolean
  dashboardUrl: string
}) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Entry Requires Revision</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background-color: #000000; padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px;">🏋️ Lifting Social</h1>
                </td>
              </tr>

              <!-- Alert Icon -->
              <tr>
                <td style="padding: 40px 30px 20px; text-align: center;">
                  <div style="width: 80px; height: 80px; background-color: #f59e0b; border-radius: 50%; margin: 0 auto; display: flex; align-items: center; justify-content: center;">
                    <span style="color: white; font-size: 40px;">⚠️</span>
                  </div>
                </td>
              </tr>

              <!-- Message -->
              <tr>
                <td style="padding: 0 30px 30px; text-align: center;">
                  <h2 style="margin: 0 0 10px; color: #000000; font-size: 24px;">Entry Needs Revision</h2>
                  <p style="margin: 0 0 20px; color: #666666; font-size: 16px;">
                    Hi ${data.athleteName},
                  </p>
                  <p style="margin: 0; color: #666666; font-size: 16px;">
                    Your ${data.entryType} entry for <strong>${data.competitionName}</strong> requires some changes.
                  </p>
                </td>
              </tr>

              ${data.reason ? `
              <!-- Reason -->
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b;">
                    <h4 style="margin: 0 0 10px; color: #92400e; font-size: 16px;">Reason for Decline</h4>
                    <p style="margin: 0; color: #92400e; font-size: 14px;">
                      ${data.reason}
                    </p>
                  </div>
                </td>
              </tr>
              ` : ''}

              ${data.canResubmit ? `
              <!-- Action Required -->
              <tr>
                <td style="padding: 0 30px 30px;">
                  <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6;">
                    <h4 style="margin: 0 0 10px; color: #1e40af; font-size: 16px;">What to Do</h4>
                    <p style="margin: 0; color: #1e40af; font-size: 14px;">
                      Please review the feedback and resubmit your entry with the necessary corrections.
                    </p>
                  </div>
                </td>
              </tr>

              <!-- CTA Button -->
              <tr>
                <td style="padding: 0 30px 40px; text-align: center;">
                  <a href="${data.dashboardUrl}" style="display: inline-block; padding: 15px 40px; background-color: #3b82f6; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                    Resubmit Entry
                  </a>
                </td>
              </tr>
              ` : ''}

              <!-- Footer -->
              <tr>
                <td style="padding: 30px; background-color: #f9f9f9; text-align: center; border-top: 1px solid #eee;">
                  <p style="margin: 0 0 10px; color: #666666; font-size: 14px;">
                    Questions? Contact us at <a href="mailto:support@liftingsocial.lk" style="color: #000000;">support@liftingsocial.lk</a>
                  </p>
                  <p style="margin: 0; color: #999999; font-size: 12px;">
                    © 2026 Lifting Social. All rights reserved.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `
}

// ==================== EMAIL SENDING FUNCTIONS ====================

// Send registration confirmation
export async function sendRegistrationConfirmation(data: {
  userEmail: string
  athleteName: string
  competitionName: string
  competitionDate: string
  competitionLocation: string
  registrationType: 'individual' | 'team'
  teamName?: string
  weightCategory?: string
  ageCategory?: string
}) {
  const dashboardUrl = `${process.env.FRONTEND_URL}/dashboard`
  const html = getRegistrationConfirmationEmail({ ...data, dashboardUrl })
  
  return await sendEmail({
    to: data.userEmail,
    subject: `Registration Received - ${data.competitionName}`,
    html
  })
}

// Send registration approval notification
export async function sendRegistrationApproval(data: {
  userEmail: string
  athleteName: string
  competitionName: string
  competitionDate: string
  preliminaryEntryOpen: boolean
  preliminaryStartDate?: string
}) {
  const dashboardUrl = `${process.env.FRONTEND_URL}/dashboard`
  const html = getRegistrationApprovedEmail({ ...data, dashboardUrl })
  
  return await sendEmail({
    to: data.userEmail,
    subject: `✅ Registration Approved - ${data.competitionName}`,
    html
  })
}

// Send preliminary entry approval
export async function sendPreliminaryApproval(data: {
  userEmail: string
  athleteName: string
  competitionName: string
  entryTotal: number
  finalEntryOpen: boolean
  finalStartDate?: string
}) {
  const dashboardUrl = `${process.env.FRONTEND_URL}/dashboard`
  const html = getPreliminaryApprovedEmail({ ...data, dashboardUrl })
  
  return await sendEmail({
    to: data.userEmail,
    subject: `💪 Preliminary Entry Approved - ${data.competitionName}`,
    html
  })
}

// Send final entry approval
export async function sendFinalEntryApproval(data: {
  userEmail: string
  athleteName: string
  competitionName: string
  competitionDate: string
}) {
  const dashboardUrl = `${process.env.FRONTEND_URL}/dashboard`
  const html = getFinalEntryApprovedEmail({ ...data, dashboardUrl })
  
  return await sendEmail({
    to: data.userEmail,
    subject: `🏆 You're All Set! - ${data.competitionName}`,
    html
  })
}

// Send entry declined notification
export async function sendEntryDeclined(data: {
  userEmail: string
  athleteName: string
  competitionName: string
  entryType: 'preliminary' | 'final'
  reason?: string
  canResubmit: boolean
}) {
  const dashboardUrl = `${process.env.FRONTEND_URL}/dashboard`
  const html = getEntryDeclinedEmail({ ...data, dashboardUrl })
  
  return await sendEmail({
    to: data.userEmail,
    subject: `Entry Revision Required - ${data.competitionName}`,
    html
  })
}
