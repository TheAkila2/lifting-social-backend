const { createClient } = require('@supabase/supabase-js')

const supabase = createClient(
  'https://axhbgtkdvghjxtrcvbkc.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4aGJndGtkdmdoanh0cmN2YmtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MTcxMDAsImV4cCI6MjA4Mzk5MzEwMH0.QOasxtbJNFtMhz_hlBukrsNi4kWSqIhMVKnEvXZcQuI'
)

async function fixProducts() {
  try {
    console.log('📊 Checking products...')
    const { data: products } = await supabase
      .from('products')
      .select('id, name, in_stock', { count: 'exact' })
    
    const outOfStock = products.filter(p => !p.in_stock).length
    console.log(`Total: ${products.length}, Out of Stock: ${outOfStock}`)
    
    if (outOfStock === 0) {
      console.log('✅ All products already in stock!')
      return
    }
    
    console.log('🔧 Updating all products...')
    const { error } = await supabase
      .from('products')
      .update({ in_stock: true, inventory: 100 })
      .gte('id', '00000000-0000-0000-0000-000000000000')
    
    if (error) {
      console.error('❌ Error:', error.message)
    } else {
      console.log('✅ Updated! All products now in stock with inventory=100')
    }
  } catch (e) {
    console.error('Error:', e.message)
  }
}

fixProducts()
