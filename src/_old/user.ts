import mongoose, { Schema, Document } from 'mongoose'

export interface IUser extends Document {
  name: string
  email: string
  password: string
  role: 'user' | 'admin'
  avatar?: string
  phone?: string
  // Profile info
  bio?: string
  dateOfBirth?: Date
  gender?: string
  // Shipping & Billing
  shippingAddress?: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
  }
  billingAddress?: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
  }
  // Preferences
  notifications: {
    email: boolean
    orderUpdates: boolean
    programAlerts: boolean
    announcements: boolean
  }
  // Wishlist (product IDs)
  wishlist: mongoose.Types.ObjectId[]
  // Enrolled programs
  enrolledPrograms: Array<{
    programId: string
    enrolledAt: Date
    status: 'active' | 'completed' | 'cancelled'
    progress?: number
  }>
}

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' },
    avatar: { type: String },
    phone: { type: String },
    bio: { type: String },
    dateOfBirth: { type: Date },
    gender: { type: String },
    shippingAddress: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      zipCode: { type: String },
      country: { type: String, default: 'Sri Lanka' },
    },
    billingAddress: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      zipCode: { type: String },
      country: { type: String, default: 'Sri Lanka' },
    },
    notifications: {
      email: { type: Boolean, default: true },
      orderUpdates: { type: Boolean, default: true },
      programAlerts: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true },
    },
    wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    enrolledPrograms: [{
      programId: { type: String, required: true },
      enrolledAt: { type: Date, default: Date.now },
      status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
      progress: { type: Number, default: 0 },
    }],
  },
  { timestamps: true }
)

export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema)
