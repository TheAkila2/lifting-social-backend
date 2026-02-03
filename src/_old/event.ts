import mongoose, { Schema, Document } from 'mongoose'

export interface IEvent extends Document {
  title: string
  slug: string
  description: string
  eventType: 'meet' | 'competition' | 'training' | 'seminar' | 'news' | 'announcement'
  location?: string
  venue?: string
  startDate: Date
  endDate?: Date
  registrationDeadline?: Date
  registrationLink?: string
  coverImage?: string
  organizer?: string
  contactEmail?: string
  contactPhone?: string
  isFeatured: boolean
  isPublished: boolean
  maxParticipants?: number
  currentParticipants?: number
  entryFee?: number
  categories?: string[]
  rules?: string
  schedule?: string
  // Registration phase dates
  registrationStartDate?: Date
  registrationEndDate?: Date
  preliminaryEntryStart?: Date
  preliminaryEntryDeadline?: Date
  finalEntryStart?: Date
  finalEntryDeadline?: Date
  eventStatus?: 'registration' | 'preliminary_entries' | 'final_entries' | 'competition' | 'completed' | 'cancelled'
  weightCategories?: string[]
  requireQualifyingTotal?: boolean
  requireMedicalClearance?: boolean
}

const EventSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    eventType: { 
      type: String, 
      enum: ['meet', 'competition', 'training', 'seminar', 'news', 'announcement'],
      default: 'meet' 
    },
    location: { type: String },
    venue: { type: String },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    registrationDeadline: { type: Date },
    registrationLink: { type: String },
    registrationStartDate: { type: Date },
    registrationEndDate: { type: Date },
    preliminaryEntryStart: { type: Date },
    preliminaryEntryDeadline: { type: Date },
    finalEntryStart: { type: Date },
    finalEntryDeadline: { type: Date },
    coverImage: { type: String },
    organizer: { type: String },
    contactEmail: { type: String },
    contactPhone: { type: String },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    maxParticipants: { type: Number },
    currentParticipants: { type: Number, default: 0 },
    entryFee: { type: Number },
    categories: [{ type: String }],
    rules: { type: String },
    schedule: { type: String },
    eventStatus: { 
      type: String,
      enum: ['registration', 'preliminary_entries', 'final_entries', 'competition', 'completed', 'cancelled'],
      default: 'registration'
    },
    weightCategories: [{ type: String }],
    requireQualifyingTotal: { type: Boolean, default: false },
    requireMedicalClearance: { type: Boolean, default: false },
  },
  { timestamps: true }
)

export const Event = mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema)
