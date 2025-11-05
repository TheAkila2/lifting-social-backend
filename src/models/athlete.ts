import mongoose, { Schema, Document } from 'mongoose'

export interface IAthlete extends Document {
  name: string
  slug: string
  bio?: string
  image?: string
  category?: string
  gender?: string
  snatch?: number
  cleanAndJerk?: number
  total?: number
  achievements?: string
  goldMedals?: number
  silverMedals?: number
  bronzeMedals?: number
  instagram?: string
  facebook?: string
  featured?: boolean
}

const AthleteSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    bio: { type: String },
    image: { type: String },
    category: { type: String },
    gender: { type: String },
    snatch: { type: Number },
    cleanAndJerk: { type: Number },
    total: { type: Number },
    achievements: { type: String },
    goldMedals: { type: Number, default: 0 },
    silverMedals: { type: Number, default: 0 },
    bronzeMedals: { type: Number, default: 0 },
    instagram: { type: String },
    facebook: { type: String },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
)

export const Athlete = mongoose.models.Athlete || mongoose.model<IAthlete>('Athlete', AthleteSchema)
