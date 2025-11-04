import mongoose, { Schema, Document } from 'mongoose'

export interface IAthlete extends Document {
  name: string
  slug: string
  bio?: string
  image?: string
  category?: string
  featured?: boolean
}

const AthleteSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    bio: { type: String },
    image: { type: String },
    category: { type: String },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
)

export const Athlete = mongoose.models.Athlete || mongoose.model<IAthlete>('Athlete', AthleteSchema)
