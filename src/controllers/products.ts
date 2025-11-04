import { Request, Response } from 'express'
import { Product } from '../models/product'

export async function listProducts(req: Request, res: Response) {
  try {
    const products = await Product.find().limit(50)
    return res.json(products)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function getProduct(req: Request, res: Response) {
  try {
    const { id } = req.params
    const product = await Product.findOne({ _id: id })
    if (!product) return res.status(404).json({ message: 'Not found' })
    return res.json(product)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function createProduct(req: Request, res: Response) {
  try {
    const { name, slug, price, comparePrice, image, description, category, inventory, inStock, featured } = req.body
    
    if (!name || !slug || !price) {
      return res.status(400).json({ message: 'Name, slug, and price are required' })
    }

    // Check if slug already exists
    const existing = await Product.findOne({ slug })
    if (existing) {
      return res.status(400).json({ message: 'Product with this slug already exists' })
    }

    const product = await Product.create({
      name,
      slug,
      price,
      comparePrice,
      image,
      description,
      category,
      inventory: inventory || 0,
      inStock: inStock !== undefined ? inStock : true,
      featured: featured || false,
    })

    return res.status(201).json(product)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function updateProduct(req: Request, res: Response) {
  try {
    const { id } = req.params
    const updates = req.body

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )

    if (!product) {
      return res.status(404).json({ message: 'Product not found' })
    }

    return res.json(product)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const { id } = req.params
    console.log('Attempting to delete product with ID:', id)
    
    const product = await Product.findByIdAndDelete(id)

    if (!product) {
      console.log('Product not found:', id)
      return res.status(404).json({ message: 'Product not found' })
    }

    console.log('Product deleted successfully:', product.name)
    return res.json({ message: 'Product deleted successfully', product })
  } catch (err) {
    console.error('Delete error:', err)
    return res.status(500).json({ message: 'Server error', error: String(err) })
  }
}
