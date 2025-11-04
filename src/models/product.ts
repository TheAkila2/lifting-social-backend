import mongoose, { Schema, Document } from 'mongoose'

export interface IProduct extends Document {
  name: string
  slug: string
  price: number
  comparePrice?: number
  image?: string
  images?: string[]
  description?: string
  category?: string
  inventory?: number
  inStock?: boolean
  featured?: boolean
  sizes?: string[]
  colors?: string[]
  material?: string
  care?: string
  features?: string[]
}

const ProductSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    price: { type: Number, required: true },
    comparePrice: { type: Number },
    image: { type: String },
    images: [{ type: String }],
    description: { type: String },
    category: { type: String },
    inventory: { type: Number, default: 0 },
    inStock: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    sizes: [{ type: String }],
    colors: [{ type: String }],
    material: { type: String },
    care: { type: String },
    features: [{ type: String }],
  },
  { timestamps: true }
)

export const Product = mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema)
