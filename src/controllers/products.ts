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
