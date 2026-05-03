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
        await supabase.from('events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('athletes').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('coaches').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        // NOTE: Do NOT delete products - preserve existing products!
        // await supabase.from('products').delete().neq('id', '00000000-0000-0000-0000-000000000000')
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
        // Add/Update products (preserve existing, don't add new ones)
        console.log('Preserving existing products...');
        console.log('✓ Existing products preserved');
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
