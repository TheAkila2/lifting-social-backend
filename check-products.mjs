import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
)

const { data: products, error } = await supabase
  .from('products')
  .select('id, name, category, price')

if (error) {
  console.error('Error:', error)
} else {
  console.log('Total products:', products?.length || 0)
  console.log('\nProducts by category:')
  const byCategory = {}
  products?.forEach(p => {
    if (!byCategory[p.category]) byCategory[p.category] = []
    byCategory[p.category].push(p.name)
  })
  Object.keys(byCategory).sort().forEach(cat => {
    console.log(`\n${cat}: ${byCategory[cat].length} products`)
    byCategory[cat].forEach(name => console.log(`  - ${name}`))
  })
}
