"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./utils/db");
const product_1 = require("./models/product");
const user_1 = require("./models/user");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function seed() {
    await (0, db_1.connectDB)();
    console.log('Seeding database...');
    // Products
    await product_1.Product.deleteMany({});
    const products = [
        {
            name: 'Lifting Social Performance Tee',
            slug: 'performance-tee',
            price: 2500,
            comparePrice: 3000,
            image: '/images/products/tee-1.jpg',
            images: ['/images/products/tee-1.jpg', '/images/products/tee-2.jpg', '/images/products/tee-3.jpg'],
            description: 'Premium moisture-wicking performance tee designed for serious lifters. Made with breathable fabric that keeps you cool during intense training sessions. Features reinforced stitching and a comfortable athletic fit.',
            category: 'Apparel',
            inventory: 100,
            inStock: true,
            featured: true,
            sizes: ['S', 'M', 'L', 'XL', 'XXL'],
            colors: ['Black', 'Navy', 'Gray'],
            material: '90% Polyester, 10% Spandex',
            care: 'Machine wash cold, tumble dry low',
            features: [
                'Moisture-wicking fabric',
                'Athletic fit for full range of motion',
                'Reinforced stitching at stress points',
                'Lifting Social logo print',
                'Lightweight and breathable'
            ],
        },
        {
            name: 'Lifting Social Hoodie',
            slug: 'ls-hoodie',
            price: 4200,
            image: '/images/products/hoodie-1.jpg',
            images: ['/images/products/hoodie-1.jpg', '/images/products/hoodie-2.jpg'],
            description: 'Comfortable heavyweight hoodie perfect for warmups and casual wear. Features a modern athletic fit with quality construction that lasts.',
            category: 'Apparel',
            inventory: 50,
            inStock: true,
            featured: true,
            sizes: ['M', 'L', 'XL', 'XXL'],
            colors: ['Black', 'Charcoal', 'Navy'],
            material: '80% Cotton, 20% Polyester',
            care: 'Machine wash cold, hang dry recommended',
            features: [
                'Heavyweight 320gsm fabric',
                'Kangaroo pocket',
                'Adjustable drawstring hood',
                'Ribbed cuffs and waistband',
                'Embroidered logo'
            ],
        },
        {
            name: 'Training Wrist Wraps',
            slug: 'wrist-wraps',
            price: 1500,
            image: '/images/products/wraps.jpg',
            description: 'Professional-grade wrist wraps providing maximum support during heavy pressing and overhead movements. Features thumb loop for secure fit and quick adjustment.',
            category: 'Accessories',
            inventory: 75,
            inStock: true,
            featured: false,
            sizes: ['18 inch', '24 inch'],
            colors: ['Black/Red', 'Black/White', 'Navy/Yellow'],
            material: 'Elastic cotton blend with reinforced stitching',
            care: 'Hand wash, air dry',
            features: [
                'Maximum wrist support',
                'Thumb loop for secure fit',
                'Velcro closure',
                'Available in multiple lengths',
                'Competition approved'
            ],
        },
        {
            name: 'Lifting Straps Pro',
            slug: 'lifting-straps-pro',
            price: 1800,
            comparePrice: 2200,
            image: '/images/products/straps.jpg',
            description: 'Durable heavy-duty lifting straps designed for deadlifts, rows, and pull exercises. Made from premium materials that won\'t tear or stretch during max attempts.',
            category: 'Accessories',
            inventory: 60,
            inStock: true,
            featured: false,
            sizes: ['Standard'],
            colors: ['Black', 'Gray', 'Camo'],
            material: 'Heavy-duty cotton canvas',
            care: 'Hand wash recommended, air dry',
            features: [
                'Extra thick for durability',
                'Non-slip grip surface',
                'Reinforced stitching',
                'Comfortable padded wrist area',
                'Suitable for max lifts'
            ],
        },
        {
            name: 'Olympic Weightlifting Belt',
            slug: 'olympic-belt',
            price: 5500,
            image: '/images/products/belt.jpg',
            description: 'Competition-grade Olympic weightlifting belt meeting IWF specifications. Provides superior core support for heavy lifts while maintaining flexibility for dynamic movements.',
            category: 'Accessories',
            inventory: 30,
            inStock: true,
            featured: true,
            sizes: ['S (26-30")', 'M (30-34")', 'L (34-38")', 'XL (38-42")'],
            colors: ['Black', 'Brown'],
            material: 'Genuine leather with suede lining',
            care: 'Wipe clean with damp cloth, condition leather regularly',
            features: [
                'IWF approved design',
                '10cm tapered width',
                'Premium leather construction',
                'Double prong buckle',
                'Suede interior lining',
                'Break-in period: 2-3 weeks'
            ],
        },
        {
            name: 'Performance Training Shorts',
            slug: 'training-shorts',
            price: 3200,
            image: '/images/products/shorts.jpg',
            description: 'Breathable and flexible training shorts designed for full range of motion. Perfect for squats, Olympic lifts, and intense training sessions.',
            category: 'Apparel',
            inventory: 0,
            inStock: false,
            featured: false,
            sizes: ['S', 'M', 'L', 'XL'],
            colors: ['Black', 'Navy', 'Gray'],
            material: '88% Polyester, 12% Spandex',
            care: 'Machine wash cold, tumble dry low',
            features: [
                'Four-way stretch fabric',
                'Moisture-wicking technology',
                'Elastic waistband with drawstring',
                'Deep side pockets',
                'Anti-odor treatment'
            ],
        },
    ];
    await product_1.Product.create(products);
    // Users
    await user_1.User.deleteMany({});
    const hashed = await bcryptjs_1.default.hash('password123', 10);
    // Create admin user
    await user_1.User.create({
        name: 'Admin User',
        email: 'admin@lift.social',
        password: hashed,
        role: 'admin'
    });
    // Create regular user
    await user_1.User.create({
        name: 'Demo User',
        email: 'demo@lift.social',
        password: hashed,
        role: 'user'
    });
    // Stories
    const { Story } = await Promise.resolve().then(() => __importStar(require('./models/story')));
    await Story.deleteMany({});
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
    ]);
    // Athletes
    const { Athlete } = await Promise.resolve().then(() => __importStar(require('./models/athlete')));
    await Athlete.deleteMany({});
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
    ]);
    // Events
    const { Event } = await Promise.resolve().then(() => __importStar(require('./models/event')));
    await Event.deleteMany({});
    await Event.create([
        {
            title: 'Sri Lanka National Weightlifting Championship 2025',
            slug: 'national-championship-2025',
            description: 'The premier weightlifting competition in Sri Lanka featuring top athletes from across the country competing for national titles.',
            eventType: 'competition',
            location: 'Colombo, Sri Lanka',
            venue: 'Sugathadasa Indoor Stadium',
            startDate: new Date('2025-12-15'),
            endDate: new Date('2025-12-17'),
            registrationDeadline: new Date('2025-11-30'),
            registrationLink: 'https://srilanka-weightlifting.org/register',
            coverImage: '/images/events/nationals.jpg',
            organizer: 'Sri Lanka Weightlifting Federation',
            contactEmail: 'info@slwf.org',
            contactPhone: '+94 77 123 4567',
            isFeatured: true,
            isPublished: true,
            maxParticipants: 150,
            currentParticipants: 42,
            entryFee: 2500,
            categories: ['Men 55kg', 'Men 61kg', 'Men 67kg', 'Men 73kg', 'Men 81kg', 'Men 89kg', 'Men 96kg', 'Men 102kg', 'Men +102kg', 'Women 45kg', 'Women 49kg', 'Women 55kg', 'Women 59kg', 'Women 64kg', 'Women 71kg', 'Women 76kg', 'Women 81kg', 'Women +81kg'],
            rules: 'IWF International Competition Rules apply. All athletes must have valid medical certificates.',
            schedule: 'Day 1: Women categories | Day 2: Men light categories | Day 3: Men heavy categories',
        },
        {
            title: 'Youth Development Training Camp',
            slug: 'youth-training-camp-jan-2026',
            description: 'Intensive 3-day training camp for young athletes aged 13-18. Learn proper technique and strength fundamentals from national coaches.',
            eventType: 'training',
            location: 'Kandy, Sri Lanka',
            venue: 'National Sports Training Center',
            startDate: new Date('2026-01-10'),
            endDate: new Date('2026-01-12'),
            registrationDeadline: new Date('2025-12-20'),
            coverImage: '/images/events/youth-camp.jpg',
            organizer: 'Lifting Social Academy',
            contactEmail: 'academy@liftingsocial.lk',
            contactPhone: '+94 77 234 5678',
            isFeatured: true,
            isPublished: true,
            maxParticipants: 40,
            currentParticipants: 15,
            entryFee: 5000,
            categories: ['Youth 13-15', 'Youth 16-18'],
            schedule: 'Daily sessions: 6AM-9AM Morning Training | 4PM-7PM Evening Training | Accommodation and meals included',
        },
        {
            title: 'Olympic Lifting Seminar with Coach Rajitha',
            slug: 'olympic-lifting-seminar-dec-2025',
            description: 'Learn advanced Olympic lifting techniques from Sri Lanka\'s top coach. Covers snatch progression, clean & jerk biomechanics, and competition strategies.',
            eventType: 'seminar',
            location: 'Colombo, Sri Lanka',
            venue: 'Lifting Social HQ',
            startDate: new Date('2025-12-01'),
            endDate: new Date('2025-12-01'),
            registrationDeadline: new Date('2025-11-25'),
            coverImage: '/images/events/seminar.jpg',
            organizer: 'Lifting Social',
            contactEmail: 'events@liftingsocial.lk',
            isFeatured: false,
            isPublished: true,
            maxParticipants: 30,
            currentParticipants: 22,
            entryFee: 3500,
            schedule: '9AM-12PM: Technique Workshop | 1PM-4PM: Practical Training Session',
        },
        {
            title: 'South Asian Weightlifting Championship Announced',
            slug: 'south-asian-championship-announcement',
            description: 'Sri Lanka to host the South Asian Weightlifting Championship in March 2026. Qualification trials will be held in January.',
            eventType: 'news',
            location: 'Colombo, Sri Lanka',
            startDate: new Date('2026-03-20'),
            endDate: new Date('2026-03-25'),
            coverImage: '/images/events/south-asian.jpg',
            organizer: 'South Asian Weightlifting Federation',
            contactEmail: 'info@sawf.org',
            isFeatured: true,
            isPublished: true,
        },
        {
            title: 'New Training Facility Opening',
            slug: 'new-facility-opening',
            description: 'Lifting Social is excited to announce the opening of our new state-of-the-art training facility in Galle featuring Olympic platforms, competition bars, and strength equipment.',
            eventType: 'announcement',
            location: 'Galle, Sri Lanka',
            venue: 'Lifting Social Galle Branch',
            startDate: new Date('2025-11-20'),
            coverImage: '/images/events/facility.jpg',
            organizer: 'Lifting Social',
            contactEmail: 'info@liftingsocial.lk',
            contactPhone: '+94 77 345 6789',
            isFeatured: false,
            isPublished: true,
        },
        {
            title: 'Inter-Club Team Championship',
            slug: 'inter-club-championship-2026',
            description: 'Team-based competition where clubs compete for the national team title. Each club fields 6 athletes (3 men, 3 women).',
            eventType: 'meet',
            location: 'Negombo, Sri Lanka',
            venue: 'Negombo Sports Complex',
            startDate: new Date('2026-02-14'),
            registrationDeadline: new Date('2026-01-31'),
            coverImage: '/images/events/team-championship.jpg',
            organizer: 'Sri Lanka Weightlifting Federation',
            contactEmail: 'teams@slwf.org',
            isFeatured: false,
            isPublished: true,
            maxParticipants: 20,
            currentParticipants: 8,
            entryFee: 15000,
            categories: ['Team Competition'],
            rules: 'Teams must register by club. Total team score determines winner.',
        },
    ]);
    // Coaches
    const Coach = (await Promise.resolve().then(() => __importStar(require('./models/coach')))).default;
    await Coach.deleteMany({});
    await Coach.create([
        {
            name: 'Pradeep Fernando',
            title: 'Head Coach & Technical Director',
            bio: 'Former national champion with over 15 years of coaching experience. Pradeep has trained multiple national record holders and specializes in Olympic weightlifting technique development. His systematic approach combines traditional coaching methods with modern sports science.',
            specializations: ['Olympic Weightlifting', 'Strength & Conditioning', 'Competition Preparation', 'Youth Development'],
            certifications: ['IWF Level 3 Coach', 'NSCA-CSCS', 'Sports Nutrition Specialist'],
            experience: 15,
            availability: 'Mon-Fri: 6AM-9AM, 4PM-8PM | Sat: 7AM-12PM',
            email: 'pradeep@liftingsocial.lk',
            phone: '+94 77 123 4567',
            image: '/images/coaches/pradeep.jpg',
            featured: true,
            championsCount: 12,
        },
        {
            name: 'Dr. Chamari Silva',
            title: 'Sports Nutritionist & Performance Coach',
            bio: 'PhD in Sports Nutrition with a focus on weight class athletes. Dr. Silva provides comprehensive nutrition planning for competitive lifters, helping them optimize performance while maintaining their weight categories. She has worked with national teams across South Asia.',
            specializations: ['Sports Nutrition', 'Weight Management', 'Performance Optimization', 'Recovery Protocols'],
            certifications: ['PhD Sports Nutrition', 'Registered Dietitian', 'ISSN Sports Nutritionist'],
            experience: 10,
            availability: 'Tue-Thu: 2PM-7PM | Sat: 9AM-1PM | Online consultations available',
            email: 'chamari@liftingsocial.lk',
            phone: '+94 77 234 5678',
            image: '/images/coaches/chamari.jpg',
            featured: true,
            championsCount: 8,
        },
        {
            name: 'Roshan Perera',
            title: 'Youth Development Coach',
            bio: 'Specialized in coaching young athletes aged 10-18. Roshan focuses on building proper movement patterns, developing athletic foundations, and fostering a love for the sport. His patient teaching style and emphasis on safety make him ideal for beginners and youth athletes.',
            specializations: ['Youth Training', 'Beginner Programs', 'Technique Fundamentals', 'Athletic Development'],
            certifications: ['IWF Level 2 Coach', 'Youth Athletic Development Certificate', 'First Aid & CPR'],
            experience: 7,
            availability: 'Mon-Fri: 4PM-8PM | Sat-Sun: 8AM-12PM',
            email: 'roshan@liftingsocial.lk',
            phone: '+94 77 345 6789',
            image: '/images/coaches/roshan.jpg',
            featured: false,
            championsCount: 5,
        },
        {
            name: 'Nadeesha Gunasekara',
            title: "Women's Weightlifting Specialist",
            bio: 'Former national team athlete turned coach, Nadeesha brings firsthand competition experience to her coaching. She is passionate about developing female athletes and has created specialized programs addressing the unique needs of women in strength sports.',
            specializations: ["Women's Training Programs", 'Competition Psychology', 'Technical Analysis', 'Long-term Athletic Development'],
            certifications: ['IWF Level 2 Coach', 'Mental Performance Consultant', 'Biomechanics Certificate'],
            experience: 9,
            availability: 'Mon-Wed-Fri: 6AM-10AM, 5PM-8PM | Sat: 7AM-11AM',
            email: 'nadeesha@liftingsocial.lk',
            phone: '+94 77 456 7890',
            image: '/images/coaches/nadeesha.jpg',
            featured: true,
            championsCount: 10,
        },
    ]);
    console.log('Seeding completed');
    process.exit(0);
}
seed().catch((err) => {
    console.error(err);
    process.exit(1);
});
