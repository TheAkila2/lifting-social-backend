import mongoose from 'mongoose';

export interface ICoach extends mongoose.Document {
  name: string;
  title: string;
  bio: string;
  specializations: string[];
  certifications: string[];
  experience: number;
  availability: string;
  email: string;
  phone: string;
  image?: string;
  featured: boolean;
  championsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const coachSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  bio: {
    type: String,
    required: true
  },
  specializations: {
    type: [String],
    default: []
  },
  certifications: {
    type: [String],
    default: []
  },
  experience: {
    type: Number,
    required: true,
    min: 0
  },
  availability: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  image: {
    type: String,
    default: ''
  },
  featured: {
    type: Boolean,
    default: false
  },
  championsCount: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

export default mongoose.model<ICoach>('Coach', coachSchema);
