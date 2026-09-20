# Digital Heroes - Deployment Guide

This guide walks you through deploying the Digital Heroes platform to production using Vercel and Supabase.

## Prerequisites

- GitHub account
- Vercel account (free tier works)
- Supabase account (free tier works)
- Stripe account (for payment processing)

## Part 1: Supabase Setup

### 1.1 Create New Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Fill in:
   - **Name**: digital-heroes (or your preference)
   - **Database Password**: Generate a strong password (save it!)
   - **Region**: Choose closest to your users
   - **Plan**: Free tier is sufficient for testing
4. Click "Create new project"
5. Wait 2-3 minutes for project to be ready

### 1.2 Run Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy the entire contents of `supabase/schema.sql`
4. Paste into the SQL editor
5. Click "Run" to execute
6. Verify success - you should see tables created in the **Table Editor**

### 1.3 Get API Keys

1. Go to **Settings** > **API**
2. Copy these values (you'll need them later):
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon/public key** (the `anon` key under "Project API keys")

### 1.4 Configure Authentication

1. Go to **Authentication** > **Providers**
2. Enable **Email** provider
3. Disable email confirmation (for testing):
   - Go to **Authentication** > **Settings**
   - Uncheck "Enable email confirmations"
4. Customize email templates (optional):
   - Go to **Authentication** > **Email Templates**
   - Customize confirmation and reset templates

### 1.5 Configure Storage (Optional)

If you want to enable winner proof uploads:

1. Go to **Storage**
2. Create a new bucket named `winner-proofs`
3. Set bucket to public or private based on requirements
4. Configure RLS policies for the bucket

## Part 2: Stripe Setup

### 2.1 Create Stripe Account

1. Go to [stripe.com](https://stripe.com) and sign up
2. Verify your email
3. Complete business profile (can skip for testing)

### 2.2 Get API Keys

1. Go to **Developers** > **API Keys**
2. Toggle **Test mode** ON (top right)
3. Copy your **Publishable key** (starts with `pk_test_`)

### 2.3 Create Products

1. Go to **Products** > **Add product**
2. Create two products:

**Monthly Plan**
- Name: Digital Heroes Monthly
- Description: Monthly subscription to Digital Heroes
- Price: £10.00/month
- Recurring: Monthly
- Save product

**Yearly Plan**
- Name: Digital Heroes Yearly
- Description: Yearly subscription to Digital Heroes
- Price: £100.00/year
- Recurring: Yearly
- Save product

### 2.4 Configure Webhooks (Production Only)

1. Go to **Developers** > **Webhooks**
2. Add endpoint: `https://your-domain.vercel.app/api/webhook`
3. Select events to listen for:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

## Part 3: GitHub Setup

### 3.1 Create Repository

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Digital Heroes platform"

# Create GitHub repository and push
# Go to github.com and create a new repository
# Then run:
git remote add origin https://github.com/yourusername/digital-heroes.git
git branch -M main
git push -u origin main
```

## Part 4: Vercel Deployment

### 4.1 Import Project

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New..." > "Project"
3. Import your GitHub repository
4. Vercel will auto-detect Vite configuration

### 4.2 Configure Environment Variables

Before deploying, add environment variables:

1. In Vercel project settings, go to **Settings** > **Environment Variables**
2. Add the following variables:

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_STRIPE_PUBLIC_KEY=pk_test_xxxxx
VITE_APP_URL=https://your-app.vercel.app
```

3. Set environment for: **Production**, **Preview**, **Development**

### 4.3 Deploy

1. Click "Deploy"
2. Wait 1-2 minutes for build to complete
3. Your site will be live at `https://your-app.vercel.app`

### 4.4 Configure Custom Domain (Optional)

1. Go to **Settings** > **Domains**
2. Add your custom domain
3. Configure DNS records as shown
4. Wait for DNS propagation (up to 48 hours)
5. Update `VITE_APP_URL` environment variable

## Part 5: Post-Deployment Setup

### 5.1 Create Admin User

1. Go to your deployed site
2. Sign up with your email
3. Go to Supabase dashboard
4. Navigate to **Authentication** > **Users**
5. Find your user
6. Click to edit
7. Go to **Table Editor** > **profiles**
8. Find your profile row
9. Edit the `role` field from `user` to `admin`
10. Save changes
11. Sign out and sign in again
12. You now have admin access at `/admin`

### 5.2 Add Test Charities

Sample charities are already seeded via the schema. To add more:

1. Sign in as admin
2. Go to `/admin/charities`
3. Click "Add Charity"
4. Fill in charity details
5. Upload image (use Unsplash for free images)

### 5.3 Test Full User Flow

1. **Sign Up**
   - Create new user account
   - Select charity
   - Choose subscription plan
   
2. **Enter Scores**
   - Go to dashboard
   - Add 5 golf scores
   - Verify oldest score is replaced on 6th entry
   
3. **Test Draw System**
   - Sign in as admin
   - Go to `/admin/draws`
   - Create and simulate a draw
   - Verify winners are calculated
   
4. **Verify Winner Flow**
   - As user, upload winner proof
   - As admin, verify submission
   - Mark payment as completed

## Part 6: Monitoring and Maintenance

### 6.1 Monitor Supabase

- **Database**: Check Table Editor for data integrity
- **Auth**: Monitor user sign-ups and activity
- **Logs**: Review logs for errors
- **Usage**: Monitor API calls and storage usage

### 6.2 Monitor Vercel

- **Analytics**: View page visits and performance
- **Logs**: Check function logs for errors
- **Deployments**: Monitor build status
- **Usage**: Track bandwidth and function executions

### 6.3 Monitor Stripe

- **Dashboard**: View subscription and payment activity
- **Logs**: Check webhook delivery status
- **Reports**: Generate revenue reports
- **Disputes**: Handle any payment issues

## Part 7: Common Issues

### Issue: Users can't sign up

**Solution:**
- Check email confirmation is disabled in Supabase
- Verify environment variables are set correctly
- Check Supabase logs for auth errors

### Issue: Database connection fails

**Solution:**
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
- Check Supabase project is active
- Verify RLS policies are configured correctly

### Issue: Scores not saving

**Solution:**
- Check RLS policies on `golf_scores` table
- Verify user is authenticated
- Check browser console for errors

### Issue: Admin panel not accessible

**Solution:**
- Verify user role is set to `admin` in profiles table
- Clear browser cache and cookies
- Check AdminRoute component logic

### Issue: Build fails on Vercel

**Solution:**
- Check for TypeScript/ESLint errors
- Verify all dependencies are in package.json
- Check build logs for specific error messages
- Ensure Node version is compatible (18+)

## Part 8: Security Checklist

Before going live:

- [ ] Enable email confirmation in Supabase
- [ ] Review and test all RLS policies
- [ ] Disable Supabase Studio access to production DB
- [ ] Use Stripe test mode initially
- [ ] Set up webhook signature verification
- [ ] Enable CORS only for your domain
- [ ] Add rate limiting to API routes
- [ ] Review and rotate API keys regularly
- [ ] Enable 2FA on all service accounts
- [ ] Set up monitoring and alerts
- [ ] Create backup strategy for database
- [ ] Document admin procedures

## Part 9: Performance Optimization

### 9.1 Database Optimization

- Indexes are already created in schema
- Monitor slow queries in Supabase
- Consider adding composite indexes for complex queries
- Enable query caching where appropriate

### 9.2 Frontend Optimization

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

- Images are lazy loaded
- Code splitting via React Router
- Tailwind CSS purged in production
- Minimize bundle size

### 9.3 CDN and Caching

Vercel automatically handles:
- Edge caching
- Automatic compression
- Global CDN distribution
- Image optimization

## Part 10: Backup Strategy

### 10.1 Database Backups

Supabase Free Tier:
- Daily automatic backups (7 days retention)
- Manual backups via Dashboard

For production:
- Upgrade to Pro for Point-in-Time Recovery
- Set up automated backup scripts
- Store backups in secure location

### 10.2 Code Backups

- GitHub repository serves as code backup
- Tag releases for version control
- Maintain changelog

## Support

For deployment issues:
- Vercel: https://vercel.com/support
- Supabase: https://supabase.com/support
- Stripe: https://support.stripe.com

---

## Quick Reference

### Supabase Dashboard
```
Tables: Table Editor
Auth: Authentication > Users
SQL: SQL Editor
API Keys: Settings > API
```

### Vercel Dashboard
```
Deployments: Main view
Settings: Settings tab
Env Vars: Settings > Environment Variables
Domains: Settings > Domains
```

### Stripe Dashboard
```
Products: Products
Subscriptions: Billing > Subscriptions
Webhooks: Developers > Webhooks
Test Mode: Toggle in top right
```

---

**Last Updated**: March 2026
**Version**: 1.0
