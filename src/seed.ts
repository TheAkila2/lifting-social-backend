import { connectDB } from './utils/db'
import { Product } from './models/product'
import { User } from './models/user'
import bcrypt from 'bcryptjs'

async function seed() {
  await connectDB()

  console.log('Seeding database...')

  // Products
  await Product.deleteMany({})
  const products = [
    {
      name: 'Lifting Social Performance Tee',
      slug: 'performance-tee',
      price: 2500,
      comparePrice: 3000,
      image: '/images/products/tee-1.jpg',
      description: 'High-quality performance tee for training',
      category: 'Apparel',
      inventory: 100,
      inStock: true,
      featured: true,
    },
    {
      name: 'Lifting Social Hoodie',
      slug: 'ls-hoodie',
      price: 4200,
      image: '/images/products/hoodie-1.jpg',
      description: 'Comfortable hoodie for warmups',
      category: 'Apparel',
      inventory: 50,
      inStock: true,
      featured: true,
    },
    {
      name: 'Training Wrist Wraps',
      slug: 'wrist-wraps',
      price: 1500,
      image: '/images/products/wraps.jpg',
      description: 'Professional wrist wraps for heavy lifts',
      category: 'Accessories',
      inventory: 75,
      inStock: true,
      featured: false,
    },
    {
      name: 'Lifting Straps Pro',
      slug: 'lifting-straps-pro',
      price: 1800,
      comparePrice: 2200,
      image: '/images/products/straps.jpg',
      description: 'Durable lifting straps for deadlifts and pulls',
      category: 'Accessories',
      inventory: 60,
      inStock: true,
      featured: false,
    },
    {
      name: 'Olympic Weightlifting Belt',
      slug: 'olympic-belt',
      price: 5500,
      image: '/images/products/belt.jpg',
      description: 'Competition-grade lifting belt',
      category: 'Accessories',
      inventory: 30,
      inStock: true,
      featured: true,
    },
    {
      name: 'Performance Training Shorts',
      slug: 'training-shorts',
      price: 3200,
      image: '/images/products/shorts.jpg',
      description: 'Breathable and flexible training shorts',
      category: 'Apparel',
      inventory: 0,
      inStock: false,
      featured: false,
    },
  ]
  await Product.create(products)

  // Users
  await User.deleteMany({})
  const hashed = await bcrypt.hash('password123', 10)
  // Create admin user
  await User.create({ 
    name: 'Admin User', 
    email: 'admin@lift.social', 
    password: hashed,
    role: 'admin'
  })
  // Create regular user
  await User.create({ 
    name: 'Demo User', 
    email: 'demo@lift.social', 
    password: hashed,
    role: 'user'
  })

  // Stories
  const { Story } = await import('./models/story')
  await Story.deleteMany({})
  await Story.create([
    {
      title: "From Village Gym to National Stage: Dilanka's Journey",
      slug: 'from-village-to-victory',
      excerpt: "How a young lifter from rural Sri Lanka overcame obstacles to become a national champion through dedication and perseverance.",
      content: "Full story content here...",
      author: 'Lifting Social Team',
      coverImage: '/images/stories/story-1.jpg',
      category: 'Athlete Story',
      readTime: '5 min read',
      views: 1250,
      featured: true,
    },
    {
      title: 'The Science of the Snatch: Biomechanics Explained',
      slug: 'science-of-snatch',
      excerpt: "Breaking down the technical aspects of Olympic weightlifting's most challenging lift with expert analysis.",
      content: "Detailed technical breakdown...",
      author: 'Coach Pradeep Fernando',
      coverImage: '/images/stories/story-2.jpg',
      category: 'Training',
      readTime: '8 min read',
      views: 980,
      featured: false,
    },
    {
      title: 'National Championship 2024: Record-Breaking Performances',
      slug: 'championship-2024-highlights',
      excerpt: "Relive the most exciting moments from this year's competition with highlights and athlete interviews.",
      content: "Championship recap...",
      author: 'Kasun Rajapaksa',
      coverImage: '/images/stories/story-3.jpg',
      category: 'Events',
      readTime: '3 min read',
      views: 2100,
      videoId: 'dQw4w9WgXcQ',
      featured: true,
    },
    {
      title: 'Nutrition Guide for Serious Lifters',
      slug: 'nutrition-for-lifters',
      excerpt: "Essential dietary strategies for building strength and maintaining optimal weight class.",
      content: "Nutrition tips and meal plans...",
      author: 'Dr. Chamari Silva',
      coverImage: '/images/stories/story-4.jpg',
      category: 'Training',
      readTime: '6 min read',
      views: 1450,
      featured: false,
    },
    {
      title: "The Rise of Women's Weightlifting in Sri Lanka",
      slug: 'womens-weightlifting-rise',
      excerpt: "How female athletes are breaking barriers and setting new standards in the sport.",
      content: "Women's weightlifting feature...",
      author: 'Nadeesha Perera',
      coverImage: '/images/stories/story-5.jpg',
      category: 'News',
      readTime: '7 min read',
      views: 1680,
      featured: true,
    },
  ])

  // Athletes
  const { Athlete } = await import('./models/athlete')
  await Athlete.deleteMany({})
  await Athlete.create([
    {
      name: 'Dilanka Isuru',
      slug: 'dilanka-isuru',
      bio: 'National champion from Weligama who rose from humble beginnings to dominate the 73kg category.',
      image: '/images/athletes/dilanka.jpg',
      category: '73kg',
      gender: 'Male',
      snatch: 145,
      cleanAndJerk: 175,
      total: 320,
      achievements: 'National Champion 2024',
      medals: { gold: 5, silver: 3, bronze: 2 },
      featured: true,
      socialMedia: {
        instagram: '@dilanka_lifts',
        facebook: 'dilanka.isuru',
      },
    },
    {
      name: 'Chamodi Dilrukshi',
      slug: 'chamodi-dilrukshi',
      bio: 'South Asian Games silver medalist and rising star in women\'s weightlifting.',
      image: '/images/athletes/chamodi.jpg',
      category: '64kg',
      gender: 'Female',
      snatch: 85,
      cleanAndJerk: 110,
      total: 195,
      achievements: 'South Asian Games Silver Medalist',
      medals: { gold: 3, silver: 5, bronze: 1 },
      featured: true,
      socialMedia: {
        instagram: '@chamodi_lifts',
      },
    },
    {
      name: 'Kasun Rajitha',
      slug: 'kasun-rajitha',
      bio: 'Commonwealth Games qualifier with exceptional technique and power.',
      image: '/images/athletes/kasun.jpg',
      category: '81kg',
      gender: 'Male',
      snatch: 155,
      cleanAndJerk: 190,
      total: 345,
      achievements: 'Commonwealth Games Qualifier',
      medals: { gold: 7, silver: 2, bronze: 3 },
      featured: false,
      socialMedia: {
        instagram: '@kasun_rajitha',
        facebook: 'kasun.rajitha',
      },
    },
    {
      name: 'Sanduni Fernando',
      slug: 'sanduni-fernando',
      bio: 'National record holder in the 55kg category with explosive lifting style.',
      image: '/images/athletes/sanduni.jpg',
      category: '55kg',
      gender: 'Female',
      snatch: 72,
      cleanAndJerk: 92,
      total: 164,
      achievements: 'National Record Holder',
      medals: { gold: 4, silver: 2, bronze: 1 },
      featured: true,
      socialMedia: {
        instagram: '@sanduni_lifts',
      },
    },
  ])

  console.log('Seeding completed')
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
