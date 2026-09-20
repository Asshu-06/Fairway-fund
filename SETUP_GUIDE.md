# Digital Heroes - Setup Guide

This guide will walk you through setting up the Digital Heroes platform from scratch.

## Step-by-Step Setup

### Step 1: Install Dependencies

```bash
# Make sure you're in the project directory
cd digital

# Install all dependencies
npm install
```

This will install:
- React 18
- Vite
- Tailwind CSS
- Framer Motion
- Supabase client
- Stripe libraries
- Zustand
- React Router
- Lucide icons
- date-fns

### Step 2: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Choose organization or create one
4. Fill in project details:
   - **Name**: `digital-heroes` (or your choice)
   - **Database Password**: Generate and save securely
   - **Region**: Choose closest to you
5. Wait 2-3 minutes for setup

### Step 3: Set Up Database

1. In Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Open `supabase/schema.sql` from this project
4. Copy **entire** contents
5. Paste into SQL Editor
6. Click "Run" (or press Ctrl/Cmd + Enter)
7. Wait for completion (should see "Success")

**What this creates:**
- 8 database tables with proper relationships
- Row Level Security policies
- Indexes for performance
- Triggers for auto-updates
- 5 sample charities

### Step 4: Get API Keys

1. In Supabase, go to **Settings** → **API**
2. Copy these two values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

### Step 5: Configure Environment

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Open `.env` and fill in your values:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_STRIPE_PUBLIC_KEY=pk_test_... (optional for now)
VITE_APP_URL=http://localhost:5173
```

### Step 6: Configure Supabase Auth

1. Go to **Authentication** → **Providers**
2. Make sure **Email** is enabled
3. For testing, disable email confirmation:
   - Go to **Authentication** → **Settings**
   - Uncheck "Enable email confirmations"
   - Save

### Step 7: Run Development Server

```bash
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open http://localhost:5173 in your browser!

### Step 8: Create Your Admin Account

1. Click "Get Started" or "Sign Up"
2. Fill in:
   - Full Name: Your name
   - Email: Your email
   - Password: At least 6 characters
   - Confirm Password
3. Click "Continue to Charity Selection"
4. Select any charity
5. Adjust contribution percentage (optional)
6. Choose subscription plan
7. Click "Create Account"

**Note**: You'll be redirected to sign in. Since we disabled email confirmation, you can sign in immediately.

### Step 9: Make Yourself Admin

1. Sign in with your account
2. Open Supabase dashboard
3. Go to **Table Editor** → **profiles**
4. Find your profile row (match your email)
5. Click on the row to edit
6. Change `role` from `user` to `admin`
7. Click "Save"
8. In the app, sign out and sign in again
9. You should now see "Admin" in the navigation

### Step 10: Test the Platform

#### As a User:
- ✓ Go to Dashboard
- ✓ Click "Add Score"
- ✓ Enter a score between 1-45
- ✓ Select today's date
- ✓ Add 5 scores total
- ✓ Try adding a 6th score (oldest should be replaced)

#### As Admin:
- ✓ Go to `/admin`
- ✓ View dashboard statistics
- ✓ Check **Users** section
- ✓ Check **Charities** section
- ✓ Try creating a draw in **Draws** section

---

## Verification Checklist

Use this to verify everything works:

### Frontend
- [ ] Site loads at http://localhost:5173
- [ ] Homepage displays correctly
- [ ] Animations work smoothly
- [ ] Navigation menu functions
- [ ] Sign up page loads
- [ ] Sign in page loads
- [ ] Charities page shows 5 charities

### Authentication
- [ ] Can create account
- [ ] Can sign in
- [ ] Can sign out
- [ ] Protected routes work
- [ ] Admin routes work for admin users
- [ ] Regular users can't access /admin

### Database
- [ ] Profile created on signup
- [ ] Scores save correctly
- [ ] Only 5 scores kept
- [ ] Charities load from database
- [ ] Admin can view all users

### Features
- [ ] Score entry modal opens
- [ ] Score validation works (1-45)
- [ ] Date validation works (no duplicates)
- [ ] Charity selection works
- [ ] Dashboard shows correct data
- [ ] Admin panel accessible

---

## Common Setup Issues

### Issue: npm install fails

**Solution:**
```bash
# Clear cache and retry
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Issue: "Missing Supabase environment variables"

**Solution:**
- Check `.env` file exists
- Verify values are correct
- Restart dev server after changing .env
- Environment variable names must start with `VITE_`

### Issue: Can't sign up - "Email not confirmed"

**Solution:**
- Go to Supabase → Authentication → Settings
- Uncheck "Enable email confirmations"
- Try signing up again

### Issue: Database queries fail

**Solution:**
- Verify schema.sql ran successfully
- Check Supabase logs for errors
- Ensure RLS policies are created
- Try running schema again (it will skip existing tables)

### Issue: "No profiles table"

**Solution:**
- The trigger should create profile automatically
- If not, run this SQL manually:
```sql
INSERT INTO public.profiles (id, email, full_name)
SELECT id, email, raw_user_meta_data->>'full_name'
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles);
```

### Issue: Admin panel shows 403 or redirects

**Solution:**
- Verify your profile role is set to `admin` in database
- Sign out and sign in again
- Check browser console for errors
- Clear browser cache/cookies

### Issue: Scores not saving

**Solution:**
- Check you're signed in
- Verify subscription status (if enforced)
- Check browser console for errors
- Verify RLS policies on golf_scores table

---

## Optional: Stripe Setup (For Payments)

If you want to test subscription payments:

### 1. Create Stripe Account
- Go to [stripe.com](https://stripe.com)
- Sign up (free)
- Verify email

### 2. Get Test API Key
- Go to Developers → API Keys
- Toggle "Test mode" ON
- Copy **Publishable key** (starts with `pk_test_`)
- Add to `.env`:
```env
VITE_STRIPE_PUBLIC_KEY=pk_test_xxxxx
```

### 3. Create Products
- Go to Products
- Click "Add product"
- Create:
  1. Monthly Plan: £10/month recurring
  2. Yearly Plan: £100/year recurring

### Note:
Full payment integration requires additional backend work (webhooks, subscription management). The current implementation structure is ready but needs Stripe configuration to process real payments.

---

## File Structure Reference

```
digital/
├── .env                    # Your environment variables (create this)
├── .env.example           # Template
├── package.json           # Dependencies
├── vite.config.js        # Vite configuration
├── tailwind.config.js    # Tailwind configuration
├── index.html            # HTML entry point
│
├── src/
│   ├── main.jsx          # React entry point
│   ├── App.jsx           # Main app component
│   ├── index.css         # Global styles
│   │
│   ├── components/       # Reusable components
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── DashboardLayout.jsx
│   │   ├── AdminLayout.jsx
│   │   └── ...
│   │
│   ├── pages/            # Page components
│   │   ├── HomePage.jsx
│   │   ├── SignInPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── admin/
│   │
│   ├── stores/           # State management
│   │   ├── authStore.js
│   │   ├── scoresStore.js
│   │   └── charitiesStore.js
│   │
│   └── lib/              # Utilities
│       ├── supabase.js
│       ├── drawEngine.js
│       └── winnerVerification.js
│
├── supabase/
│   └── schema.sql        # Database schema
│
├── README.md             # Project overview
├── DEPLOYMENT.md         # Deployment guide
├── PROJECT_SUMMARY.md    # Complete feature list
└── SETUP_GUIDE.md        # This file
```

---

## Next Steps

After setup is complete:

1. **Explore the Platform**
   - Browse charities
   - Add scores
   - Check dashboard
   - Test admin features

2. **Read Documentation**
   - `README.md` - Project overview
   - `DEPLOYMENT.md` - Deploy to production
   - `PROJECT_SUMMARY.md` - All features

3. **Customize**
   - Update charity data
   - Modify color scheme in `tailwind.config.js`
   - Adjust prize pool percentages
   - Add your branding

4. **Deploy**
   - Follow `DEPLOYMENT.md`
   - Deploy to Vercel
   - Set up production Supabase
   - Configure custom domain

---

## Getting Help

### Resources
- **Supabase Docs**: https://supabase.com/docs
- **Vite Docs**: https://vitejs.dev
- **React Docs**: https://react.dev
- **Tailwind Docs**: https://tailwindcss.com

### Check Logs
- **Browser Console**: F12 → Console tab
- **Network Tab**: F12 → Network tab
- **Supabase Logs**: Dashboard → Logs

### Common Commands
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Clear cache
rm -rf node_modules .vite
npm install
```

---

## Success! 🎉

If you've completed all steps and everything works, you now have:

✅ Fully functional Digital Heroes platform  
✅ User authentication system  
✅ Score management  
✅ Charity integration  
✅ Admin dashboard  
✅ Modern, responsive UI  
✅ Production-ready codebase  

**Time to deploy**: Follow `DEPLOYMENT.md`  
**Questions?**: Check documentation or Supabase support

---

Happy coding! 🚀

Built for Digital Heroes  
Version 1.0 · March 2026
