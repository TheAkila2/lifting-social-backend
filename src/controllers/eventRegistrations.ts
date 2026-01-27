import { Request, Response } from 'express'
import { getSupabaseClient } from '../utils/db'

// Weight categories for IWF standards
export const WEIGHT_CATEGORIES = {
  male: ['55', '61', '67', '73', '81', '89', '96', '102', '109', '+109'],
  female: ['45', '49', '55', '59', '64', '71', '76', '81', '87', '+87']
}

// Get user's event registrations
export async function getMyRegistrations(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const supabase = getSupabaseClient()
    
    const { data: registrations, error } = await supabase
      .from('event_registrations')
      .select(`
        *,
        events (
          id, title, slug, start_date, end_date, location, venue, cover_image,
          event_status, entry_fee, registration_start_date, registration_end_date,
          preliminary_entry_start, preliminary_entry_deadline,
          final_entry_start, final_entry_deadline
        )
      `)
      .eq('user_id', userId)
      .order('registered_at', { ascending: false })
    
    if (error) throw error
    
    // Transform to have 'event' instead of 'events' (Supabase uses plural for relations)
    const transformed = (registrations || []).map((reg: any) => ({
      ...reg,
      event: reg.events,
      events: undefined
    }))
    
    return res.json(transformed)
  } catch (err) {
    console.error('Error fetching registrations:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Get single registration
export async function getRegistration(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { id } = req.params
    const supabase = getSupabaseClient()
    
    const { data: registration, error } = await supabase
      .from('event_registrations')
      .select(`
        *,
        events (*)
      `)
      .eq('id', id)
      .eq('user_id', userId)
      .single()
    
    if (error || !registration) {
      return res.status(404).json({ message: 'Registration not found' })
    }
    
    return res.json(registration)
  } catch (err) {
    console.error('Error fetching registration:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Register for an event
export async function registerForEvent(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { eventId, weightCategory, gender, clubName, federationId, coachName, coachPhone, coachEmail, athleteNotes } = req.body
    
    if (!eventId) {
      return res.status(400).json({ message: 'Event ID is required' })
    }
    
    const supabase = getSupabaseClient()
    
    // Check if event exists and registration is open
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .single()
    
    if (eventError || !event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    
    // Check registration dates
    const now = new Date()
    if (event.registration_start_date && new Date(event.registration_start_date) > now) {
      return res.status(400).json({ message: 'Registration has not started yet' })
    }
    if (event.registration_end_date && new Date(event.registration_end_date) < now) {
      return res.status(400).json({ message: 'Registration deadline has passed' })
    }
    
    // Check if already registered
    const { data: existing } = await supabase
      .from('event_registrations')
      .select('id')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()
    
    if (existing) {
      return res.status(400).json({ message: 'You are already registered for this event' })
    }
    
    // Check max participants
    if (event.max_participants) {
      const { count } = await supabase
        .from('event_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .not('status', 'in', '("withdrawn","disqualified")')
      
      if (count && count >= event.max_participants) {
        return res.status(400).json({ message: 'Event is at full capacity' })
      }
    }
    
    // Create registration
    const { data: registration, error: regError } = await supabase
      .from('event_registrations')
      .insert([{
        user_id: userId,
        event_id: eventId,
        status: 'registered',
        weight_category: weightCategory,
        gender,
        club_name: clubName,
        federation_id: federationId,
        coach_name: coachName,
        coach_phone: coachPhone,
        coach_email: coachEmail,
        athlete_notes: athleteNotes,
        registered_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (regError) {
      console.error('Registration error:', regError)
      return res.status(500).json({ message: 'Failed to register' })
    }
    
    // Update event participant count
    await supabase
      .from('events')
      .update({ current_participants: (event.current_participants || 0) + 1 })
      .eq('id', eventId)
    
    return res.status(201).json(registration)
  } catch (err) {
    console.error('Error registering:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Check if user is registered for an event
export async function checkEventRegistration(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { eventId } = req.params
    
    const supabase = getSupabaseClient()
    
    const { data: registration, error } = await supabase
      .from('event_registrations')
      .select('*')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()
    
    if (error || !registration) {
      return res.json({ registered: false })
    }
    
    return res.json({ 
      registered: true, 
      registration 
    })
  } catch (err) {
    console.error('Error checking registration:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Submit preliminary entry
export async function submitPreliminaryEntry(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { id } = req.params
    const { weightCategory, entryTotal, bestSnatch, bestCleanJerk, clubName, federationId, coachName, coachPhone, coachEmail } = req.body
    
    const supabase = getSupabaseClient()
    
    // Get registration
    const { data: registration, error: regError } = await supabase
      .from('event_registrations')
      .select('*, events(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single()
    
    if (regError || !registration) {
      return res.status(404).json({ message: 'Registration not found' })
    }
    
    // Check if preliminary entries are open
    const event = registration.events
    const now = new Date()
    
    if (event.preliminary_entry_start && new Date(event.preliminary_entry_start) > now) {
      return res.status(400).json({ message: 'Preliminary entries have not opened yet' })
    }
    if (event.preliminary_entry_deadline && new Date(event.preliminary_entry_deadline) < now) {
      return res.status(400).json({ message: 'Preliminary entry deadline has passed' })
    }
    
    // Validate status
    if (!['registered', 'preliminary_submitted'].includes(registration.status)) {
      return res.status(400).json({ message: 'Cannot submit preliminary entry at this stage' })
    }
    
    // Update registration
    const { data: updated, error: updateError } = await supabase
      .from('event_registrations')
      .update({
        status: 'preliminary_submitted',
        weight_category: weightCategory,
        entry_total: entryTotal,
        best_snatch: bestSnatch,
        best_clean_jerk: bestCleanJerk,
        club_name: clubName,
        federation_id: federationId,
        coach_name: coachName,
        coach_phone: coachPhone,
        coach_email: coachEmail,
        preliminary_submitted_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (updateError) {
      return res.status(500).json({ message: 'Failed to submit preliminary entry' })
    }
    
    return res.json(updated)
  } catch (err) {
    console.error('Error submitting preliminary:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Submit final entry
export async function submitFinalEntry(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { id } = req.params
    const { confirmedWeightCategory, snatchOpener, cnjOpener, medicalClearance } = req.body
    
    const supabase = getSupabaseClient()
    
    // Get registration
    const { data: registration, error: regError } = await supabase
      .from('event_registrations')
      .select('*, events(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single()
    
    if (regError || !registration) {
      return res.status(404).json({ message: 'Registration not found' })
    }
    
    // Check if final entries are open
    const event = registration.events
    const now = new Date()
    
    if (event.final_entry_start && new Date(event.final_entry_start) > now) {
      return res.status(400).json({ message: 'Final entries have not opened yet' })
    }
    if (event.final_entry_deadline && new Date(event.final_entry_deadline) < now) {
      return res.status(400).json({ message: 'Final entry deadline has passed' })
    }
    
    // Validate status - must have approved preliminary
    if (!['preliminary_approved', 'final_submitted'].includes(registration.status)) {
      return res.status(400).json({ message: 'Preliminary entry must be approved first' })
    }
    
    // Check medical clearance if required
    if (event.require_medical_clearance && !medicalClearance) {
      return res.status(400).json({ message: 'Medical clearance is required' })
    }
    
    // Update registration
    const { data: updated, error: updateError } = await supabase
      .from('event_registrations')
      .update({
        status: 'final_submitted',
        confirmed_weight_category: confirmedWeightCategory || registration.weight_category,
        snatch_opener: snatchOpener,
        cnj_opener: cnjOpener,
        medical_clearance: medicalClearance,
        final_submitted_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (updateError) {
      return res.status(500).json({ message: 'Failed to submit final entry' })
    }
    
    return res.json(updated)
  } catch (err) {
    console.error('Error submitting final entry:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Pay entry fee
export async function payEntryFee(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { id } = req.params
    const { paymentId, paymentAmount } = req.body
    
    const supabase = getSupabaseClient()
    
    // Get registration
    const { data: registration, error: regError } = await supabase
      .from('event_registrations')
      .select('*, events(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single()
    
    if (regError || !registration) {
      return res.status(404).json({ message: 'Registration not found' })
    }
    
    // Validate status
    if (!['final_approved', 'payment_pending'].includes(registration.status)) {
      return res.status(400).json({ message: 'Final entry must be approved before payment' })
    }
    
    // Update payment status
    const { data: updated, error: updateError } = await supabase
      .from('event_registrations')
      .update({
        status: 'confirmed',
        payment_status: 'paid',
        payment_id: paymentId,
        payment_amount: paymentAmount || registration.events.entry_fee,
        payment_date: new Date().toISOString(),
        confirmed_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (updateError) {
      return res.status(500).json({ message: 'Failed to process payment' })
    }
    
    return res.json(updated)
  } catch (err) {
    console.error('Error processing payment:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Withdraw from event
export async function withdrawFromEvent(req: Request, res: Response) {
  try {
    const userId = (req as any).user.id
    const { id } = req.params
    const { reason } = req.body
    
    const supabase = getSupabaseClient()
    
    // Get registration
    const { data: registration, error: regError } = await supabase
      .from('event_registrations')
      .select('*, events(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single()
    
    if (regError || !registration) {
      return res.status(404).json({ message: 'Registration not found' })
    }
    
    // Can't withdraw if already withdrawn or completed
    if (['withdrawn', 'disqualified'].includes(registration.status)) {
      return res.status(400).json({ message: 'Already withdrawn from event' })
    }
    
    // Update status
    const { data: updated, error: updateError } = await supabase
      .from('event_registrations')
      .update({
        status: 'withdrawn',
        athlete_notes: reason ? `Withdrawal reason: ${reason}` : registration.athlete_notes
      })
      .eq('id', id)
      .select()
      .single()
    
    if (updateError) {
      return res.status(500).json({ message: 'Failed to withdraw' })
    }
    
    // Update event participant count
    await supabase
      .from('events')
      .update({ current_participants: Math.max(0, (registration.events.current_participants || 1) - 1) })
      .eq('id', registration.event_id)
    
    return res.json({ message: 'Successfully withdrawn from event', registration: updated })
  } catch (err) {
    console.error('Error withdrawing:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// ===== ADMIN FUNCTIONS =====

// Get all registrations for an event (admin)
export async function getEventRegistrations(req: Request, res: Response) {
  try {
    const { eventId } = req.params
    const supabase = getSupabaseClient()
    
    const { data: registrations, error } = await supabase
      .from('event_registrations')
      .select(`
        *,
        users (id, name, email)
      `)
      .eq('event_id', eventId)
      .order('registered_at', { ascending: true })
    
    if (error) throw error
    return res.json(registrations || [])
  } catch (err) {
    console.error('Error fetching event registrations:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Update registration status (admin)
export async function updateRegistrationStatus(req: Request, res: Response) {
  try {
    const { id } = req.params
    const { status, adminNotes, lotNumber, sessionNumber, groupNumber } = req.body
    
    const supabase = getSupabaseClient()
    
    const updates: any = { status }
    if (adminNotes) updates.admin_notes = adminNotes
    if (lotNumber) updates.lot_number = lotNumber
    if (sessionNumber) updates.session_number = sessionNumber
    if (groupNumber) updates.group_number = groupNumber
    
    // Set confirmed_at when confirming
    if (status === 'confirmed') {
      updates.confirmed_at = new Date().toISOString()
    }
    
    const { data: updated, error } = await supabase
      .from('event_registrations')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error || !updated) {
      return res.status(404).json({ message: 'Registration not found' })
    }
    
    return res.json(updated)
  } catch (err) {
    console.error('Error updating registration:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Bulk approve preliminary entries (admin)
export async function bulkApprovePreliminary(req: Request, res: Response) {
  try {
    const { registrationIds } = req.body
    
    if (!registrationIds || !Array.isArray(registrationIds)) {
      return res.status(400).json({ message: 'Registration IDs required' })
    }
    
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('event_registrations')
      .update({ status: 'preliminary_approved' })
      .in('id', registrationIds)
      .eq('status', 'preliminary_submitted')
      .select()
    
    if (error) throw error
    
    return res.json({ message: `Approved ${data?.length || 0} entries`, registrations: data })
  } catch (err) {
    console.error('Error bulk approving:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Bulk approve final entries (admin)
export async function bulkApproveFinal(req: Request, res: Response) {
  try {
    const { registrationIds } = req.body
    
    if (!registrationIds || !Array.isArray(registrationIds)) {
      return res.status(400).json({ message: 'Registration IDs required' })
    }
    
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('event_registrations')
      .update({ status: 'final_approved' })
      .in('id', registrationIds)
      .eq('status', 'final_submitted')
      .select()
    
    if (error) throw error
    
    return res.json({ message: `Approved ${data?.length || 0} entries`, registrations: data })
  } catch (err) {
    console.error('Error bulk approving:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Assign lot numbers (admin)
export async function assignLotNumbers(req: Request, res: Response) {
  try {
    const { eventId } = req.params
    
    const supabase = getSupabaseClient()
    
    // Get all confirmed registrations
    const { data: registrations, error: fetchError } = await supabase
      .from('event_registrations')
      .select('id')
      .eq('event_id', eventId)
      .in('status', ['final_approved', 'confirmed'])
    
    if (fetchError) throw fetchError
    
    if (!registrations || registrations.length === 0) {
      return res.status(400).json({ message: 'No eligible registrations found' })
    }
    
    // Shuffle and assign lot numbers
    const shuffled = registrations.sort(() => Math.random() - 0.5)
    
    for (let i = 0; i < shuffled.length; i++) {
      await supabase
        .from('event_registrations')
        .update({ lot_number: i + 1 })
        .eq('id', shuffled[i].id)
    }
    
    return res.json({ message: `Assigned lot numbers to ${shuffled.length} athletes` })
  } catch (err) {
    console.error('Error assigning lot numbers:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}

// Get registration stats for event (admin)
export async function getEventRegistrationStats(req: Request, res: Response) {
  try {
    const { eventId } = req.params
    const supabase = getSupabaseClient()
    
    const { data: registrations, error } = await supabase
      .from('event_registrations')
      .select('status, weight_category, gender, payment_status')
      .eq('event_id', eventId)
    
    if (error) throw error
    
    const stats = {
      total: registrations?.length || 0,
      byStatus: {} as Record<string, number>,
      byCategory: {} as Record<string, number>,
      byGender: { male: 0, female: 0 },
      byPayment: {} as Record<string, number>
    }
    
    registrations?.forEach(reg => {
      // By status
      stats.byStatus[reg.status] = (stats.byStatus[reg.status] || 0) + 1
      
      // By category
      if (reg.weight_category) {
        stats.byCategory[reg.weight_category] = (stats.byCategory[reg.weight_category] || 0) + 1
      }
      
      // By gender
      if (reg.gender === 'male') stats.byGender.male++
      if (reg.gender === 'female') stats.byGender.female++
      
      // By payment
      stats.byPayment[reg.payment_status] = (stats.byPayment[reg.payment_status] || 0) + 1
    })
    
    return res.json(stats)
  } catch (err) {
    console.error('Error fetching stats:', err)
    return res.status(500).json({ message: 'Server error' })
  }
}
