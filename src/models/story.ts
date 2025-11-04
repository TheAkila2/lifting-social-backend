import mongoose, { Schema, Document } from 'mongoose'

export interface IStory extends Document {
  title: string
  slug: string
  excerpt?: string
  content?: string
  author?: string
  coverImage?: string
  featured?: boolean
  publishedAt?: Date
}

const StorySchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: { type: String },
    content: { type: String },
    author: { type: String },
    coverImage: { type: String },
    featured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

export const Story = mongoose.models.Story || mongoose.model<IStory>('Story', StorySchema)
