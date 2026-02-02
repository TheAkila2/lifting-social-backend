"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./utils/db");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function seed() {
    const supabase = (0, db_1.getSupabaseClient)();
    console.log('🌱 Seeding database...');
    try {
        // Clear existing data (in reverse order of dependencies)
        console.log('Clearing existing data...');
        await supabase.from('orders').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('stories').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('athletes').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('coaches').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('website_users').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        // Create users
        console.log('Creating users...');
        const hashedPassword = await bcryptjs_1.default.hash('password123', 10);
        const { data: users, error: userError } = await supabase
            .from('website_users')
            .insert([
            {
                name: 'Admin User',
                email: 'admin@lift.social',
                password: hashedPassword,
                role: 'admin'
            },
            {
                name: 'Demo User',
                email: 'demo@lift.social',
                password: hashedPassword,
                role: 'user'
            },
            {
                name: 'John Athlete',
                email: 'athlete@lift.social',
                password: hashedPassword,
                role: 'user'
            }
        ])
            .select();
        if (userError) {
            console.error('Error creating users:', userError);
        }
        else {
            console.log(`✓ Created ${users?.length || 0} users`);
        }
        // Create products
        console.log('Creating products...');
        const { data: products, error: productError } = await supabase
            .from('products')
            .insert([
            {
                name: 'Lifting Social Performance Tee',
                slug: 'performance-tee',
                price: 2500,
                compare_price: 3000,
                image: '/images/products/tee-1.jpg',
                images: ['/images/products/tee-1.jpg', '/images/products/tee-2.jpg'],
                description: 'Premium moisture-wicking performance tee designed for serious lifters. Made with breathable fabric that keeps you cool during intense training sessions.',
                category: 'Apparel',
                inventory: 100,
                in_stock: true,
                featured: true,
                sizes: ['S', 'M', 'L', 'XL', 'XXL'],
                colors: ['Black', 'Navy', 'Gray'],
                material: '90% Polyester, 10% Spandex',
                care: 'Machine wash cold, tumble dry low',
                features: [
                    'Moisture-wicking fabric',
                    'Athletic fit for full range of motion',
                    'Reinforced stitching at stress points',
                    'Lifting Social logo print'
                ]
            },
            {
                name: 'Lifting Social Hoodie',
                slug: 'ls-hoodie',
                price: 4200,
                image: '/images/products/hoodie-1.jpg',
                images: ['/images/products/hoodie-1.jpg'],
                description: 'Comfortable heavyweight hoodie perfect for warmups and casual wear. Features a modern athletic fit with quality construction.',
                category: 'Apparel',
                inventory: 50,
                in_stock: true,
                featured: true,
                sizes: ['M', 'L', 'XL', 'XXL'],
                colors: ['Black', 'Charcoal', 'Navy'],
                material: '80% Cotton, 20% Polyester',
                care: 'Machine wash cold, hang dry',
                features: [
                    'Heavyweight 320gsm fabric',
                    'Kangaroo pocket',
                    'Adjustable drawstring hood',
                    'Ribbed cuffs and waistband'
                ]
            },
            {
                name: 'Training Wrist Wraps',
                slug: 'wrist-wraps',
                price: 1500,
                image: '/images/products/wraps.jpg',
                description: 'Professional-grade wrist wraps providing maximum support during heavy pressing movements.',
                category: 'Accessories',
                inventory: 75,
                in_stock: true,
                featured: false,
                sizes: ['18 inch', '24 inch'],
                colors: ['Black/Red', 'Black/White'],
                material: 'Elastic cotton blend',
                care: 'Hand wash, air dry',
                features: [
                    'Maximum wrist support',
                    'Thumb loop for secure fit',
                    'Velcro closure',
                    'Competition approved'
                ]
            },
            {
                name: 'Lifting Straps Pro',
                slug: 'lifting-straps-pro',
                price: 1800,
                compare_price: 2200,
                image: '/images/products/straps.jpg',
                description: 'Durable heavy-duty lifting straps designed for deadlifts, rows, and pull exercises.',
                category: 'Accessories',
                inventory: 60,
                in_stock: true,
                featured: false,
                sizes: ['Standard'],
                colors: ['Black', 'Gray', 'Camo'],
                material: 'Heavy-duty cotton canvas',
                care: 'Hand wash, air dry',
                features: [
                    'Extra thick for durability',
                    'Non-slip grip surface',
                    'Reinforced stitching',
                    'Suitable for max lifts'
                ]
            },
            {
                name: 'Olympic Weightlifting Belt',
                slug: 'olympic-belt',
                price: 5500,
                image: '/images/products/belt.jpg',
                description: 'Competition-grade Olympic weightlifting belt meeting IWF specifications.',
                category: 'Accessories',
                inventory: 30,
                in_stock: true,
                featured: true,
                sizes: ['S (26-30")', 'M (30-34")', 'L (34-38")', 'XL (38-42")'],
                colors: ['Black', 'Brown'],
                material: 'Genuine leather with suede lining',
                care: 'Wipe clean, condition regularly',
                features: [
                    'IWF approved design',
                    '10cm tapered width',
                    'Premium leather construction',
                    'Double prong buckle'
                ]
            },
            {
                name: 'Performance Training Shorts',
                slug: 'training-shorts',
                price: 3200,
                image: '/images/products/shorts.jpg',
                description: 'Breathable and flexible training shorts designed for full range of motion.',
                category: 'Apparel',
                inventory: 0,
                in_stock: false,
                featured: false,
                sizes: ['S', 'M', 'L', 'XL'],
                colors: ['Black', 'Navy', 'Gray'],
                material: '88% Polyester, 12% Spandex',
                care: 'Machine wash cold',
                features: [
                    'Four-way stretch fabric',
                    'Moisture-wicking technology',
                    'Elastic waistband with drawstring',
                    'Deep side pockets'
                ]
            },
            {
                name: 'Lifting Social Tank Top',
                slug: 'tank-top',
                price: 2000,
                image: '/images/products/tank.jpg',
                description: 'Breathable tank top perfect for intense training sessions.',
                category: 'Apparel',
                inventory: 80,
                in_stock: true,
                featured: false,
                sizes: ['S', 'M', 'L', 'XL'],
                colors: ['Black', 'White', 'Navy'],
                material: '95% Cotton, 5% Spandex',
                care: 'Machine wash cold',
                features: [
                    'Lightweight fabric',
                    'Athletic cut',
                    'Moisture management',
                    'Lifting Social branding'
                ]
            },
            {
                name: 'Knee Sleeves',
                slug: 'knee-sleeves',
                price: 3500,
                image: '/images/products/knee-sleeves.jpg',
                description: 'Premium knee sleeves for support and compression during squats.',
                category: 'Accessories',
                inventory: 45,
                in_stock: true,
                featured: true,
                sizes: ['S', 'M', 'L', 'XL'],
                colors: ['Black', 'Blue'],
                material: 'Neoprene 7mm',
                care: 'Hand wash, air dry',
                features: [
                    '7mm thick neoprene',
                    'Superior compression',
                    'Reinforced stitching',
                    'IPF approved'
                ]
            }
        ])
            .select();
        if (productError) {
            console.error('Error creating products:', productError);
        }
        else {
            console.log(`✓ Created ${products?.length || 0} products`);
        }
        // Create stories
        console.log('Creating stories...');
        const { data: stories, error: storyError } = await supabase
            .from('stories')
            .insert([
            {
                title: "From Village Gym to National Stage: Dilanka's Journey",
                slug: 'from-village-to-victory',
                excerpt: "How a young lifter from rural Sri Lanka overcame obstacles to become a national champion through dedication and perseverance.",
                content: `# Dilanka's Incredible Journey

From a small village gym in Weligama to the national stage, Dilanka Isuru's story is one of determination, sacrifice, and triumph.

## Humble Beginnings

Growing up in a rural village, Dilanka had limited access to proper training equipment. His first "barbell" was made from concrete-filled paint cans welded to a steel pipe. But what he lacked in equipment, he made up for in dedication.

## The Turning Point

At age 16, Dilanka attended a weightlifting seminar in Colombo. It was there that Coach Pradeep Fernando recognized his raw talent and potential. "I saw something special in his eyes," recalls Coach Pradeep. "A hunger that can't be taught."

## Training and Sacrifice

For three years, Dilanka traveled 4 hours each way to train at Lifting Social's facility in Colombo. He would wake up at 3 AM to catch the first bus, train for 3 hours, then head to work at a local factory.

## Championship Victory

In 2024, all his sacrifices paid off. Competing in the 73kg category, Dilanka lifted a total of 320kg (145kg snatch, 175kg clean & jerk) to claim the national title. The crowd erupted as he stood on the podium, his family watching proudly.

## Looking Forward

Today, Dilanka trains full-time at Lifting Social and mentors young lifters from rural areas. "If I can do it, anyone can," he says. "You just need to believe and work harder than everyone else."`,
                author: 'Lifting Social Team',
                image: '/images/stories/story-1.jpg',
                category: 'Athlete Story',
                read_time: '5 min read',
                views: 1250,
                featured: true,
                tags: ['athlete', 'inspiration', 'national-championship'],
                published_at: new Date('2024-11-15').toISOString()
            },
            {
                title: 'The Science of the Snatch: Biomechanics Explained',
                slug: 'science-of-snatch',
                excerpt: "Breaking down the technical aspects of Olympic weightlifting's most challenging lift with expert analysis.",
                content: `# The Science Behind the Snatch

The snatch is widely considered the most technical lift in weightlifting. Let's break down the biomechanics and key positions.

## Phase 1: The Start Position

The setup is crucial. Bar over the midfoot, shoulders slightly ahead of the bar, back tight and flat. This position creates optimal leverage for the initial pull.

## Phase 2: First Pull

The bar moves slowly from the ground to the knee. This is about positioning, not speed. The goal is to maintain the same back angle while extending the knees.

## Phase 3: Transition (Scoop)

As the bar passes the knees, the torso becomes more vertical and the knees re-bend slightly. This "scoop" positions the body for maximum power generation.

## Phase 4: Second Pull (Power Position)

This is where the magic happens. Triple extension - ankles, knees, and hips all extend explosively. The bar accelerates vertically with maximum force.

## Phase 5: Turnover and Catch

The lifter quickly pulls themselves under the bar while simultaneously locking out the arms. The catch happens in a full overhead squat position.

## Key Technical Points

- Bar path should be close to the body, nearly vertical
- Weight should remain on the full foot until the second pull
- Arms stay straight until the bar reaches hip height
- Speed under the bar is crucial - don't wait for the bar to slow down

## Common Mistakes

1. Starting with hips too high or too low
2. Pulling with the arms too early
3. Not finishing the pull completely
4. Poor overhead positioning in the catch

Master these fundamentals and watch your snatch numbers soar!`,
                author: 'Coach Pradeep Fernando',
                image: '/images/stories/story-2.jpg',
                category: 'Training',
                read_time: '8 min read',
                views: 980,
                featured: false,
                tags: ['technique', 'coaching', 'snatch'],
                published_at: new Date('2024-10-20').toISOString()
            },
            {
                title: 'National Championship 2024: Record-Breaking Performances',
                slug: 'championship-2024-highlights',
                excerpt: "Relive the most exciting moments from this year's competition with highlights and athlete interviews.",
                content: `# 2024 National Championships Recap

The 2024 National Weightlifting Championship delivered unforgettable moments and record-breaking performances.

## Day 1 Highlights

The women's categories kicked off with intense competition. Sanduni Fernando set a new national record in the 55kg category with a 164kg total.

## Day 2: Men's Light Categories

Dilanka Isuru dominated the 73kg class, winning by a 15kg margin. His 145kg snatch was the highlight of the day.

## Day 3: Heavyweight Battle

The super heavyweight category saw an epic battle between Kasun Rajitha and challenger Nuwan Silva. Kasun prevailed with a 345kg total.

## New Records Set

- 5 National Records broken
- 12 Junior Records established
- Record attendance of over 2,000 spectators

## What's Next

Qualifiers for the South Asian Games begin in January. Many of our champions will represent Sri Lanka on the regional stage.`,
                author: 'Kasun Rajapaksa',
                image: '/images/stories/story-3.jpg',
                category: 'Events',
                read_time: '3 min read',
                views: 2100,
                featured: true,
                video_id: 'dQw4w9WgXcQ',
                tags: ['competition', 'championship', 'records'],
                published_at: new Date('2024-12-18').toISOString()
            },
            {
                title: 'Nutrition Guide for Weightlifters',
                slug: 'nutrition-for-lifters',
                excerpt: "Essential dietary strategies for building strength and maintaining optimal weight class.",
                content: `# Nutrition for Weightlifters

Proper nutrition is just as important as training. Here's how to fuel your performance.

## Protein Intake

Aim for 1.6-2.2g per kg of bodyweight daily. Prioritize quality sources:
- Chicken breast
- Fish
- Eggs
- Lean beef
- Greek yogurt

## Carbohydrates for Energy

Don't fear carbs! They fuel intense training:
- Rice
- Oats
- Sweet potatoes
- Bananas
- Whole grain bread

## Healthy Fats

Essential for hormone production:
- Avocados
- Nuts and seeds
- Olive oil
- Fatty fish

## Meal Timing

**Pre-Training (2-3 hours before):**
- Complex carbs + lean protein
- Example: Rice with chicken

**Post-Training (within 1 hour):**
- Fast-digesting protein + carbs
- Example: Protein shake with banana

## Hydration

Drink at least 3-4 liters of water daily. More during training days.

## Supplements

Basic stack:
- Whey protein
- Creatine monohydrate
- Vitamin D
- Omega-3s

## Weight Management

For those making weight:
- Start cutting 8-12 weeks out
- Aim to lose no more than 0.5kg per week
- Never cut more than 5% of bodyweight

Remember: nutrition is individual. These are guidelines - adjust based on your response!`,
                author: 'Dr. Chamari Silva',
                image: '/images/stories/story-4.jpg',
                category: 'Training',
                read_time: '6 min read',
                views: 1450,
                featured: false,
                tags: ['nutrition', 'diet', 'performance'],
                published_at: new Date('2024-09-10').toISOString()
            },
            {
                title: "The Rise of Women's Weightlifting in Sri Lanka",
                slug: 'womens-weightlifting-rise',
                excerpt: "How female athletes are breaking barriers and setting new standards in the sport.",
                content: `# Women Breaking Barriers

The last decade has seen remarkable growth in women's weightlifting in Sri Lanka.

## Historical Context

For years, weightlifting was seen as a male-only sport. Traditional attitudes and lack of facilities held back female participation.

## The Pioneers

Athletes like Chamodi Dilrukshi paved the way. Their success at international competitions inspired a new generation.

## Current State

Today, women make up 40% of competitive weightlifters in Sri Lanka - up from just 10% a decade ago.

## Key Success Stories

**Sanduni Fernando** - National record holder, 55kg
**Chamodi Dilrukshi** - South Asian Games medalist
**Nadeesha Gunasekara** - Coach and former athlete

## Challenges Remaining

- Limited sponsorship opportunities
- Fewer competition slots
- Need for more female coaches

## The Future is Bright

With increased support from Lifting Social and the federation, the future of women's weightlifting in Sri Lanka looks promising.

Young girls across the country are now seeing role models they can aspire to be. The barriers are falling, one lift at a time.`,
                author: 'Nadeesha Perera',
                image: '/images/stories/story-5.jpg',
                category: 'News',
                read_time: '7 min read',
                views: 1680,
                featured: true,
                tags: ['womens-lifting', 'equality', 'inspiration'],
                published_at: new Date('2024-11-01').toISOString()
            },
            {
                title: 'Interview: Coach Pradeep on Building Champions',
                slug: 'coach-pradeep-interview',
                excerpt: "An in-depth conversation with Sri Lanka's most successful weightlifting coach.",
                content: `# Building Champions: A Conversation with Coach Pradeep

Coach Pradeep Fernando has trained 12 national champions. Here's his philosophy.

**Q: What's the most important quality in a champion?**

"Mental toughness. Anyone can lift heavy for one day. Champions do it consistently under pressure."

**Q: How do you identify talent?**

"I look for coachability and work ethic more than initial strength. A willing student with average genetics will beat a lazy athlete with great genetics every time."

**Q: What's your training philosophy?**

"We focus on perfect technique first. Strength without technique is useless. Once the movement pattern is solid, we progressively add load."

**Q: Advice for young lifters?**

"Be patient. This sport rewards those who think in years, not weeks. Build a strong foundation and the results will come."

**Q: What's next for you?**

"I'm working on a comprehensive youth development program. We need to catch kids young and teach them right from the start."`,
                author: 'Lifting Social Team',
                image: '/images/stories/coach-interview.jpg',
                category: 'Interviews',
                read_time: '4 min read',
                views: 890,
                featured: false,
                tags: ['coaching', 'interview', 'technique'],
                published_at: new Date('2024-10-05').toISOString()
            },
            {
                title: 'Recovery Strategies for Serious Lifters',
                slug: 'recovery-strategies',
                excerpt: "Optimize your recovery to train harder and perform better.",
                content: `# The Science of Recovery

Recovery is where gains are made. Here's how to optimize it.

## Sleep: The Foundation

7-9 hours per night is non-negotiable:
- Consistent sleep schedule
- Dark, cool room
- No screens 1 hour before bed
- Consider magnesium supplement

## Active Recovery

Light movement helps:
- Easy cycling or walking
- Yoga or mobility work
- Swimming
- Never completely sedentary

## Nutrition for Recovery

Post-training window matters:
- 20-40g protein within 1 hour
- Carbs to replenish glycogen
- Anti-inflammatory foods (berries, fatty fish)

## Stress Management

Training is stress. Manage other stressors:
- Meditation or breathing exercises
- Time in nature
- Proper work-life balance
- Social connections

## Recovery Tools

What works:
- Massage (weekly if possible)
- Foam rolling
- Contrast baths (hot/cold)
- Adequate hydration

What's overrated:
- Expensive compression gear
- Cryotherapy
- Most supplements

## Listen to Your Body

Warning signs you need more recovery:
- Persistent soreness lasting 3+ days
- Declining performance
- Poor sleep quality
- Irritability
- Elevated resting heart rate

Remember: you don't get stronger during training. You get stronger during recovery!`,
                author: 'Dr. Chamari Silva',
                image: '/images/stories/recovery.jpg',
                category: 'Training',
                read_time: '5 min read',
                views: 1120,
                featured: false,
                tags: ['recovery', 'performance', 'health'],
                published_at: new Date('2024-09-20').toISOString()
            },
            {
                title: 'Youth Development: Building Future Champions',
                slug: 'youth-development',
                excerpt: "How we're nurturing the next generation of Sri Lankan weightlifters.",
                content: `# Investing in the Future

The Lifting Social Youth Development Program is changing lives.

## Program Structure

**Ages 10-13: Movement Foundation**
- Basic athletic movements
- Bodyweight exercises
- Coordination and balance
- Introduction to barbell with PVC

**Ages 14-16: Technical Development**
- Empty barbell technique
- Light loading progressions
- Competition simulation
- Mental skills training

**Ages 17-19: Performance Phase**
- Structured periodization
- Competition preparation
- Strength development
- Advanced technique refinement

## Success Stories

In just 2 years, our youth program has produced:
- 8 Junior National Champions
- 15 Age Group Record Holders
- 100% high school graduation rate

## Parent Involvement

We require parent engagement:
- Monthly progress meetings
- Education on nutrition
- Understanding the long-term athlete development model
- Creating a supportive home environment

## Safety First

Every session includes:
- Qualified supervision (1 coach per 8 athletes)
- Age-appropriate programming
- Regular movement screens
- Injury prevention protocols

## The Long Game

We're not looking for quick results. We're building athletes who will compete at the highest levels in 10-15 years.

Many countries start weightlifting development at age 8-10. We're catching up, but with smart programming and dedicated coaches, Sri Lankan youth will compete with the world's best.`,
                author: 'Roshan Perera',
                image: '/images/stories/youth.jpg',
                category: 'Training',
                read_time: '6 min read',
                views: 780,
                featured: false,
                tags: ['youth', 'development', 'coaching'],
                published_at: new Date('2024-08-15').toISOString()
            }
        ])
            .select();
        if (storyError) {
            console.error('Error creating stories:', storyError);
        }
        else {
            console.log(`✓ Created ${stories?.length || 0} stories`);
        }
        // Create athletes
        console.log('Creating athletes...');
        const { data: athletes, error: athleteError } = await supabase
            .from('athletes')
            .insert([
            {
                name: 'Dilanka Isuru',
                slug: 'dilanka-isuru',
                bio: 'National champion from Weligama who rose from humble beginnings to dominate the 73kg category. Known for his explosive power and technical precision.',
                image: '/images/athletes/dilanka.jpg',
                category: '73kg',
                gender: 'male',
                snatch: 145,
                clean_and_jerk: 175,
                total: 320,
                achievements: ['National Champion 2024', 'South Asian Games Qualifier', '5x Regional Champion'],
                gold_medals: 5,
                silver_medals: 3,
                bronze_medals: 2,
                featured: true,
                instagram: '@dilanka_lifts',
                facebook: 'dilanka.isuru'
            },
            {
                name: 'Chamodi Dilrukshi',
                slug: 'chamodi-dilrukshi',
                bio: 'South Asian Games silver medalist and rising star in women\'s weightlifting. Represents the new generation of female Sri Lankan lifters.',
                image: '/images/athletes/chamodi.jpg',
                category: '64kg',
                gender: 'female',
                snatch: 85,
                clean_and_jerk: 110,
                total: 195,
                achievements: ['South Asian Games Silver 2023', 'National Champion 2023-2024', 'National Record Holder'],
                gold_medals: 3,
                silver_medals: 5,
                bronze_medals: 1,
                featured: true,
                instagram: '@chamodi_lifts'
            },
            {
                name: 'Kasun Rajitha',
                slug: 'kasun-rajitha',
                bio: 'Commonwealth Games qualifier with exceptional technique and power. One of Sri Lanka\'s strongest lifters in the 81kg category.',
                image: '/images/athletes/kasun.jpg',
                category: '81kg',
                gender: 'male',
                snatch: 155,
                clean_and_jerk: 190,
                total: 345,
                achievements: ['Commonwealth Games Qualifier 2024', 'National Champion 2022-2024', 'Multiple National Records'],
                gold_medals: 7,
                silver_medals: 2,
                bronze_medals: 3,
                featured: false,
                instagram: '@kasun_rajitha',
                facebook: 'kasun.rajitha'
            },
            {
                name: 'Sanduni Fernando',
                slug: 'sanduni-fernando',
                bio: 'National record holder in the 55kg category with explosive lifting style. Known for her lightning-fast turnover in the snatch.',
                image: '/images/athletes/sanduni.jpg',
                category: '55kg',
                gender: 'female',
                snatch: 72,
                clean_and_jerk: 92,
                total: 164,
                achievements: ['National Record Holder 2024', 'National Champion 2023-2024', 'Youth World Championships Participant'],
                gold_medals: 4,
                silver_medals: 2,
                bronze_medals: 1,
                featured: true,
                instagram: '@sanduni_lifts'
            },
            {
                name: 'Nuwan Silva',
                slug: 'nuwan-silva',
                bio: 'Veteran superheavyweight lifter with over 10 years of competition experience. Mentor to many young athletes.',
                image: '/images/athletes/nuwan.jpg',
                category: '+102kg',
                gender: 'male',
                snatch: 165,
                clean_and_jerk: 200,
                total: 365,
                achievements: ['5x National Champion', 'South Asian Games Bronze 2019', 'Commonwealth Championships Competitor'],
                gold_medals: 8,
                silver_medals: 4,
                bronze_medals: 3,
                featured: false,
                instagram: '@nuwan_strength',
                facebook: 'nuwan.silva.lifts'
            },
            {
                name: 'Rashmi Jayawardena',
                slug: 'rashmi-jayawardena',
                bio: 'Rising talent in the 59kg category. At just 19 years old, already making waves in international competitions.',
                image: '/images/athletes/rashmi.jpg',
                category: '59kg',
                gender: 'female',
                snatch: 78,
                clean_and_jerk: 98,
                total: 176,
                achievements: ['Junior National Champion 2024', 'Youth Asian Championships Bronze 2023', 'Junior National Record Holder'],
                gold_medals: 2,
                silver_medals: 3,
                bronze_medals: 2,
                featured: true,
                instagram: '@rashmi_lifting'
            }
        ])
            .select();
        if (athleteError) {
            console.error('Error creating athletes:', athleteError);
        }
        else {
            console.log(`✓ Created ${athletes?.length || 0} athletes`);
        }
        // Create coaches
        console.log('Creating coaches...');
        const { data: coaches, error: coachError } = await supabase
            .from('coaches')
            .insert([
            {
                name: 'Pradeep Fernando',
                title: 'Head Coach & Technical Director',
                bio: 'Former national champion with over 15 years of coaching experience. Specialized in Olympic weightlifting technique and competition preparation.',
                specializations: ['Olympic Weightlifting', 'Strength & Conditioning', 'Competition Preparation', 'Youth Development'],
                certifications: ['IWF Level 3 Coach', 'NSCA-CSCS', 'Sports Nutrition Specialist'],
                experience: 15,
                availability: 'Mon-Fri: 6AM-9AM, 4PM-8PM | Sat: 7AM-12PM',
                email: 'pradeep@liftingsocial.lk',
                phone: '+94 77 123 4567',
                image: '/images/coaches/pradeep.jpg',
                featured: true,
                champions_count: 12
            },
            {
                name: 'Dr. Chamari Silva',
                title: 'Sports Nutritionist & Performance Coach',
                bio: 'PhD in Sports Nutrition with focus on weight class athletes. Provides comprehensive nutrition planning for competitive lifters.',
                specializations: ['Sports Nutrition', 'Weight Management', 'Performance Optimization', 'Recovery Protocols'],
                certifications: ['PhD Sports Nutrition', 'Registered Dietitian', 'ISSN Sports Nutritionist'],
                experience: 10,
                availability: 'Tue-Thu: 2PM-7PM | Sat: 9AM-1PM | Online consultations available',
                email: 'chamari@liftingsocial.lk',
                phone: '+94 77 234 5678',
                image: '/images/coaches/chamari.jpg',
                featured: true,
                champions_count: 8
            },
            {
                name: 'Roshan Perera',
                title: 'Youth Development Coach',
                bio: 'Specialized in coaching young athletes aged 10-18. Focuses on building proper movement patterns and fostering love for the sport.',
                specializations: ['Youth Training', 'Beginner Programs', 'Technique Fundamentals', 'Athletic Development'],
                certifications: ['IWF Level 2 Coach', 'Youth Athletic Development Certificate', 'First Aid & CPR'],
                experience: 7,
                availability: 'Mon-Fri: 4PM-8PM | Sat-Sun: 8AM-12PM',
                email: 'roshan@liftingsocial.lk',
                phone: '+94 77 345 6789',
                image: '/images/coaches/roshan.jpg',
                featured: false,
                champions_count: 5
            },
            {
                name: 'Nadeesha Gunasekara',
                title: "Women's Weightlifting Specialist",
                bio: 'Former national team athlete turned coach. Passionate about developing female athletes and creating specialized programs.',
                specializations: ["Women's Training Programs", 'Competition Psychology', 'Technical Analysis', 'Long-term Athletic Development'],
                certifications: ['IWF Level 2 Coach', 'Mental Performance Consultant', 'Biomechanics Certificate'],
                experience: 9,
                availability: 'Mon-Wed-Fri: 6AM-10AM, 5PM-8PM | Sat: 7AM-11AM',
                email: 'nadeesha@liftingsocial.lk',
                phone: '+94 77 456 7890',
                image: '/images/coaches/nadeesha.jpg',
                featured: true,
                champions_count: 10
            }
        ])
            .select();
        if (coachError) {
            console.error('Error creating coaches:', coachError);
        }
        else {
            console.log(`✓ Created ${coaches?.length || 0} coaches`);
        }
        // Create events
        console.log('Creating events...');
        const { data: events, error: eventError } = await supabase
            .from('events')
            .insert([
            {
                title: 'Sri Lanka National Weightlifting Championship 2025',
                slug: 'national-championship-2025',
                description: 'The premier weightlifting competition in Sri Lanka featuring top athletes competing for national titles.',
                event_type: 'competition',
                location: 'Colombo, Sri Lanka',
                venue: 'Sugathadasa Indoor Stadium',
                start_date: '2025-12-15',
                end_date: '2025-12-17',
                registration_deadline: '2025-11-30',
                registration_link: 'https://srilanka-weightlifting.org/register',
                cover_image: '/images/events/nationals.jpg',
                organizer: 'Sri Lanka Weightlifting Federation',
                contact_email: 'info@slwf.org',
                contact_phone: '+94 77 123 4567',
                is_featured: true,
                is_published: true,
                max_participants: 150,
                current_participants: 42,
                entry_fee: 2500,
                categories: ['Men 55kg', 'Men 61kg', 'Men 67kg', 'Men 73kg', 'Men 81kg', 'Men 89kg', 'Men 96kg', 'Men 102kg', 'Men +102kg', 'Women 45kg', 'Women 49kg', 'Women 55kg', 'Women 59kg', 'Women 64kg', 'Women 71kg', 'Women 76kg', 'Women 81kg', 'Women +81kg'],
                rules: 'IWF International Competition Rules apply. All athletes must have valid medical certificates.',
                schedule: 'Day 1: Women categories | Day 2: Men light categories | Day 3: Men heavy categories'
            },
            {
                title: 'Youth Development Training Camp',
                slug: 'youth-training-camp-jan-2026',
                description: 'Intensive 3-day training camp for young athletes aged 13-18. Learn from national coaches.',
                event_type: 'training',
                location: 'Kandy, Sri Lanka',
                venue: 'National Sports Training Center',
                start_date: '2026-02-10',
                end_date: '2026-02-12',
                registration_deadline: '2026-01-20',
                cover_image: '/images/events/youth-camp.jpg',
                organizer: 'Lifting Social Academy',
                contact_email: 'academy@liftingsocial.lk',
                contact_phone: '+94 77 234 5678',
                is_featured: true,
                is_published: true,
                max_participants: 40,
                current_participants: 15,
                entry_fee: 5000,
                categories: ['Youth 13-15', 'Youth 16-18'],
                schedule: 'Daily: 6AM-9AM Morning | 4PM-7PM Evening | Accommodation included'
            },
            {
                title: 'Olympic Lifting Seminar with Coach Pradeep',
                slug: 'olympic-lifting-seminar-feb-2026',
                description: 'Learn advanced Olympic lifting techniques from Sri Lanka\'s top coach.',
                event_type: 'seminar',
                location: 'Colombo, Sri Lanka',
                venue: 'Lifting Social HQ',
                start_date: '2026-02-01',
                end_date: '2026-02-01',
                registration_deadline: '2026-01-25',
                cover_image: '/images/events/seminar.jpg',
                organizer: 'Lifting Social',
                contact_email: 'events@liftingsocial.lk',
                is_featured: false,
                is_published: true,
                max_participants: 30,
                current_participants: 22,
                entry_fee: 3500,
                schedule: '9AM-12PM: Technique | 1PM-4PM: Practical Training'
            },
            {
                title: 'South Asian Championship 2026',
                slug: 'south-asian-championship-2026',
                description: 'Sri Lanka hosts the South Asian Weightlifting Championship.',
                event_type: 'competition',
                location: 'Colombo, Sri Lanka',
                start_date: '2026-03-20',
                end_date: '2026-03-25',
                cover_image: '/images/events/south-asian.jpg',
                organizer: 'South Asian Weightlifting Federation',
                contact_email: 'info@sawf.org',
                is_featured: true,
                is_published: true
            },
            {
                title: 'Inter-Club Team Championship',
                slug: 'inter-club-championship-2026',
                description: 'Team competition where clubs compete for the national team title.',
                event_type: 'competition',
                location: 'Negombo, Sri Lanka',
                venue: 'Negombo Sports Complex',
                start_date: '2026-02-14',
                registration_deadline: '2026-01-31',
                cover_image: '/images/events/team-championship.jpg',
                organizer: 'Sri Lanka Weightlifting Federation',
                contact_email: 'teams@slwf.org',
                is_featured: false,
                is_published: true,
                max_participants: 20,
                current_participants: 8,
                entry_fee: 15000,
                categories: ['Team Competition'],
                rules: 'Teams register by club. Total team score determines winner.'
            }
        ])
            .select();
        if (eventError) {
            console.error('Error creating events:', eventError);
        }
        else {
            console.log(`✓ Created ${events?.length || 0} events`);
        }
        console.log('\n✅ Database seeding completed successfully!');
        console.log('\nSample login credentials:');
        console.log('Admin: admin@lift.social / password123');
        console.log('User: demo@lift.social / password123');
    }
    catch (error) {
        console.error('❌ Seeding failed:', error);
        throw error;
    }
}
seed()
    .then(() => process.exit(0))
    .catch((err) => {
    console.error(err);
    process.exit(1);
});
