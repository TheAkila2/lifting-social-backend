import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://fahwbcprlefxhcraexyq.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhaHdiY3BybGVmeGhjcmFleHlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0ODIyODAsImV4cCI6MjA4NTA1ODI4MH0.3ySAtf7JRi4mETOsPLWavHeLnkU3rdcSz_6DxV6mDlk'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

const productImageUrl = '/images/products/lifting-belt.jpg'

async function updateProductImages() {
  try {
    console.log('Connecting to Supabase...')
    
    // Update all products with the new image
    const { data, error } = await supabase
      .from('products')
      .update({
        image: productImageUrl,
        images: [productImageUrl]
      })
      .neq('id', '00000000-0000-0000-0000-000000000000') // Update all rows
    
    if (error) {
      console.error('Error updating products:', error)
      return
    }
    
    console.log('✅ Updated all products with the new image')
    console.log(`   Image URL: ${productImageUrl}`)
    
    // Fetch and show updated products
    const { data: products, error: fetchError } = await supabase
      .from('products')
      .select('name, image')
    
    if (fetchError) {
      console.error('Error fetching products:', fetchError)
      return
    }
    
    console.log('\n📦 Updated Products:')
    products.forEach(p => {
      console.log(`  ✓ ${p.name}: ${p.image}`)
    })
    
    console.log(`\n✨ Total products updated: ${products.length}`)
    
  } catch (error) {
    console.error('Error:', error)
  }
}

updateProductImages()
