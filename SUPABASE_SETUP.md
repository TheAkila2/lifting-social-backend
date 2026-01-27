# Supabase Migration Complete! 🎉

## What Was Changed

### 1. Dependencies
- ✅ Removed: `mongoose`, `mongodb`, `@types/mongoose`
- ✅ Added: `@supabase/supabase-js`

### 2. Database Connection
- ✅ [src/utils/db.ts](src/utils/db.ts) - Now uses Supabase client instead of Mongoose
- ✅ [src/config.ts](src/config.ts) - Updated to use `SUPABASE_URL` and `SUPABASE_KEY`
- ✅ [src/index.ts](src/index.ts) - Updated startup connection test

### 3. Controllers Updated
- ✅ [src/controllers/auth.ts](src/controllers/auth.ts) - Login & signup
- ✅ [src/controllers/athletes.ts](src/controllers/athletes.ts) - Athlete CRUD operations
- ✅ [src/controllers/products.ts](src/controllers/products.ts) - Product management
- ✅ [src/controllers/profile.ts](src/controllers/profile.ts) - User profile & wishlist
- ✅ [src/controllers/coaches.ts](src/controllers/coaches.ts) - Coach management
- ✅ [src/controllers/stories.ts](src/controllers/stories.ts) - Story management
- ✅ [src/controllers/events.ts](src/controllers/events.ts) - Event management

### 4. Schema Migration File
- ✅ [supabase-schema.sql](supabase-schema.sql) - Complete PostgreSQL schema with all tables

## Next Steps

### Step 1: Create Supabase Project
1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - **Name**: lifting-social (or your choice)
   - **Database Password**: Create a strong password (save it!)
   - **Region**: Choose closest to your users
5. Click "Create new project" and wait 2-3 minutes

### Step 2: Get Your Credentials
1. Once created, go to **Settings** > **API**
2. Copy these values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon/public key** (long string starting with `eyJ...`)

### Step 3: Run the Schema Migration
1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New query"
3. Open `supabase-schema.sql` from your backend folder
4. Copy ALL the SQL code
5. Paste it into the Supabase SQL editor
6. Click "Run" (or press Cmd/Ctrl + Enter)
7. You should see: "Success. No rows returned"

### Step 4: Update Environment Variables
Create or update `.env` file in `lifting-social-backend`:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_anon_key_here

# JWT Configuration
JWT_SECRET=your_secret_key_change_this_in_production

# Server Configuration
PORT=5000

# Cloudinary (if using)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### Step 5: Start Your Backend
```bash
cd lifting-social-backend
npm run dev
```

You should see:
```
Connected to Supabase
API listening on http://localhost:5000
```

## Testing the Migration

### 1. Test User Registration
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 2. Test User Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 3. Verify in Supabase
1. Go to **Table Editor** in Supabase
2. Click on the `users` table
3. You should see your test user!

## Important Database Differences

PostgreSQL (Supabase) uses **snake_case** instead of **camelCase**:

| MongoDB/Mongoose | PostgreSQL/Supabase |
|------------------|---------------------|
| `cleanAndJerk` | `clean_and_jerk` |
| `comparePrice` | `compare_price` |
| `shippingAddress` | `shipping_address` |
| `dateOfBirth` | `date_of_birth` |
| `startDate` | `start_date` |

The controllers handle this conversion automatically.

## Troubleshooting

### "Failed to fetch" error
- Check that SUPABASE_URL and SUPABASE_KEY are correct in `.env`
- Make sure you're using the **anon/public key**, not the service_role key

### "PGRST116" or "relation does not exist"
- You haven't run the schema migration SQL yet
- Go back to Step 3 and run the SQL

### Port 5000 already in use
- Stop any other backend instances
- Or change PORT in `.env` to another number (e.g., 5001)

## What About Existing Data?

If you had data in MongoDB that you want to migrate:
1. Export data from MongoDB using `mongoexport`
2. Transform the JSON to match PostgreSQL format (camelCase → snake_case)
3. Import using Supabase SQL INSERT statements or the Table Editor

## Benefits of Supabase

✅ **Built-in Auth** - Can use Supabase Auth instead of custom JWT
✅ **Real-time subscriptions** - Live data updates
✅ **Row Level Security** - Database-level permissions
✅ **Auto-generated APIs** - REST and GraphQL
✅ **Storage** - File uploads and CDN
✅ **Free tier** - 500MB database, 1GB file storage, 2GB bandwidth

## Need Help?

- Supabase Docs: https://supabase.com/docs
- PostgreSQL Docs: https://www.postgresql.org/docs/
- Check Supabase logs in dashboard for errors
