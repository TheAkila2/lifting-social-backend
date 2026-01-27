# MongoDB to Supabase Migration Notes

## Setup Instructions

### 1. Supabase Setup
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be provisioned
3. Go to Settings > API to find your:
   - Project URL (SUPABASE_URL)
   - anon/public key (SUPABASE_KEY)

### 2. Database Schema
1. Go to SQL Editor in your Supabase dashboard
2. Copy and paste the contents of `supabase-schema.sql`
3. Run the SQL to create all tables

### 3. Environment Variables
Update your `.env` file:
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key
JWT_SECRET=your_jwt_secret
PORT=5000
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

## Database Column Name Changes

PostgreSQL uses snake_case while MongoDB/Mongoose used camelCase:

- `cleanAndJerk` → `clean_and_jerk`
- `goldMedals` → `gold_medals`
- `silverMedals` → `silver_medals`
- `bronzeMedals` → `bronze_medals`
- `comparePrice` → `compare_price`
- `inStock` → `in_stock`
- `dateOfBirth` → `date_of_birth`
- `shippingAddress` → `shipping_address`
- `billingAddress` → `billing_address`
- `enrolledPrograms` → `enrolled_programs`
- `championsCount` → `champions_count`
- `coverImage` → `cover_image`
- `categoryColor` → `category_color`
- `readTime` → `read_time`
- `videoId` → `video_id`
- `publishedAt` → `published_at`
- `eventType` → `event_type`
- `startDate` → `start_date`
- `endDate` → `end_date`
- `registrationDeadline` → `registration_deadline`
- `registrationLink` → `registration_link`
- `contactEmail` → `contact_email`
- `contactPhone` → `contact_phone`
- `isFeatured` → `is_featured`
- `isPublished` → `is_published`
- `maxParticipants` → `max_participants`
- `currentParticipants` → `current_participants`
- `entryFee` → `entry_fee`
- `orderNumber` → `order_number`
- `userId` → `user_id`
- `shippingFee` → `shipping_fee`
- `paymentMethod` → `payment_method`
- `paymentStatus` → `payment_status`
- `orderStatus` → `order_status`
- `paymentId` → `payment_id`
- `trackingNumber` → `tracking_number`

## Migration Completed

✅ Dependencies updated (mongoose removed, @supabase/supabase-js installed)
✅ Database client (utils/db.ts) migrated to Supabase
✅ Configuration (config.ts) updated
✅ Main server (index.ts) updated
✅ SQL schema file created
✅ Auth controller updated
✅ Athletes controller updated
✅ Products controller updated
✅ Profile controller updated
⏳ Coaches controller (needs update)
⏳ Stories controller (needs update)
⏳ Events controller (needs update)
⏳ Orders controller (needs update)
⏳ Stats controller (needs update)
⏳ Programs controller (needs update)

## Testing

After migration:
1. Run the SQL schema in Supabase
2. Update your .env file
3. Start the backend: `npm run dev`
4. Test each endpoint to ensure they work correctly
5. You may need to recreate test data in Supabase
