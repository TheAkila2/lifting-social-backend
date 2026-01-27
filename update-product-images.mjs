import { MongoClient } from 'mongodb'

const uri = 'mongodb+srv://akilanishan:Newpass@cluster0.lvwym.mongodb.net/lifting-social?retryWrites=true&w=majority&appName=Cluster0'

const productImageUrl = '/images/products/lifting-belt.jpg'

async function updateProductImages() {
  const client = new MongoClient(uri)
  
  try {
    await client.connect()
    console.log('Connected to MongoDB')
    
    const db = client.db('lifting-social')
    const products = db.collection('products')
    
    // Update all products with the new image
    const result = await products.updateMany(
      {},
      {
        $set: {
          image: productImageUrl,
          images: [productImageUrl]
        }
      }
    )
    
    console.log(`✅ Updated ${result.modifiedCount} products with the new image`)
    console.log(`   Image URL: ${productImageUrl}`)
    
    // Show updated products
    const updatedProducts = await products.find({}).toArray()
    console.log('\nUpdated Products:')
    updatedProducts.forEach(p => {
      console.log(`  - ${p.name}: ${p.image}`)
    })
    
  } catch (error) {
    console.error('Error updating products:', error)
  } finally {
    await client.close()
  }
}

updateProductImages()
