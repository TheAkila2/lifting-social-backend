-- Add 'pending' status to the check constraint
ALTER TABLE event_registrations 
DROP CONSTRAINT IF EXISTS event_registrations_status_check;

ALTER TABLE event_registrations 
ADD CONSTRAINT event_registrations_status_check 
CHECK (status IN (
  'pending',
  'registered', 
  'preliminary_pending',
  'preliminary_submitted', 
  'preliminary_approved', 
  'preliminary_rejected',
  'final_pending',
  'final_submitted', 
  'final_approved', 
  'final_rejected',
  'confirmed', 
  'weighed_in', 
  'withdrawn', 
  'disqualified'
));
