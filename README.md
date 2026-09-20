# Digital Heroes Platform

A golf performance and charity draw platform built with React, Vite, and Supabase. This platform combines golf score tracking, monthly prize draws, and charitable giving into one seamless experience.

## 🎯 Project Overview

Digital Heroes is a subscription-driven web application that allows golfers to:
- Track their golf scores in Stableford format
- Participate in monthly prize draws
- Support charities of their choice
- Win cash prizes based on draw results

### Key Features

- **Subscription System**: Monthly and yearly plans with Stripe integration
- **Score Management**: Track up to 5 golf scores with automatic rotation
- **Draw Engine**: Random or algorithmic prize draws with multiple prize tiers
- **Charity Integration**: Select and support partner charities
- **Winner Verification**: Upload proof and admin verification workflow
- **User Dashboard**: Comprehensive overview of scores, contributions, and winnings
- **Admin Dashboard**: Full platform management and reporting

## 🛠️ Tech Stack

- **Frontend**: React 18 + Vite
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **State Management**: Zustand
- **Backend**: Supabase (PostgreSQL + Auth)
- **Payment**: Stripe
- **Icons**: Lucide React
- **Date Handling**: date-fns

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Supabase account
- Stripe account (for payments)

## 🚀 Getting Started

### 1. Clone and Install

```bash
# Navigate to project directory
cd digital

# Install dependencies
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the schema from `supabase/schema.sql`
3. This will create all necessary tables, indexes, RLS policies, and seed data
4. Copy your project URL and anon key from Settings > API

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Stripe Configuration
VITE_STRIPE_PUBLIC_KEY=your_stripe_public_key

# App Configuration
VITE_APP_URL=http://localhost:5173
```

### 4. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## 📁 Project Structure

```
digital/
├── src/
│   ├── components/          # Reusable components
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── DashboardLayout.jsx
│   │   ├── AdminLayout.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── AdminRoute.jsx
│   │   ├── LoadingSpinner.jsx
│   │   ├── ScoreEntryModal.jsx
│   │   └── CharitySelectionModal.jsx
│   ├── pages/               # Page components
│   │   ├── HomePage.jsx
│   │   ├── SignInPage.jsx
│   │   ├── SignUpPage.jsx
│   │   ├── CharitiesPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── admin/
│   │       ├── AdminDashboard.jsx
│   │       ├── AdminUsers.jsx
│   │       ├── AdminDraws.jsx
│   │       ├── AdminCharities.jsx
│   │       ├── AdminWinners.jsx
│   │       └── AdminReports.jsx
│   ├── stores/              # Zustand state management
│   │   ├── authStore.js
│   │   ├── scoresStore.js
│   │   └── charitiesStore.js
│   ├── lib/                 # Utilities and configs
│   │   └── supabase.js
│   ├── App.jsx              # Main app component
│   ├── main.jsx            # Entry point
│   └── index.css           # Global styles
├── supabase/
│   └── schema.sql          # Database schema
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

## 🗄️ Database Schema

### Core Tables

- **profiles**: User profiles (extends Supabase auth)
- **subscriptions**: User subscription management
- **charities**: Partner charity directory
- **charity_contributions**: User charity selections
- **golf_scores**: Golf score tracking (max 5 per user)
- **draws**: Monthly prize draw data
- **winners**: Prize winner records
- **draw_entries**: User participation in draws

### Key Features

- Row Level Security (RLS) enabled on all tables
- Automatic timestamp updates
- Enforced 5-score maximum per user
- Foreign key relationships
- Indexed for performance

## 👤 User Roles

### Public Visitor
- View platform overview
- Explore charities
- Sign up for account

### Registered Subscriber
- Manage profile and subscription
- Enter and track golf scores
- Select charity recipient
- View participation and winnings
- Upload winner verification

### Administrator
- Manage users and subscriptions
- Configure and run draws
- Manage charity listings
- Verify winners and payouts
- Access reports and analytics

## 🎮 Usage Guide

### For Users

1. **Sign Up**
   - Choose monthly (£10) or yearly (£100) plan
   - Select your preferred charity
   - Set contribution percentage (min 10%)

2. **Enter Scores**
   - Navigate to dashboard
   - Click "Add Score"
   - Enter Stableford score (1-45) and date
   - Maximum 5 scores kept automatically

3. **Participate in Draws**
   - Automatic entry with active subscription
   - Monthly draws on the 1st of each month
   - Check dashboard for results

4. **If You Win**
   - Upload proof screenshot
   - Wait for admin verification
   - Receive prize payment

### For Administrators

1. **User Management**
   - View all users and subscriptions
   - Edit user details
   - Manage subscription status

2. **Run Draws**
   - Configure draw type (random/algorithmic)
   - Set draw date
   - Simulate before publishing
   - Publish results

3. **Verify Winners**
   - Review uploaded proofs
   - Approve or reject submissions
   - Mark payments as completed

4. **Manage Charities**
   - Add/edit charity details
   - Set featured charities
   - Update images and events

## 🎨 Design Philosophy

The platform deliberately avoids traditional golf website aesthetics. Instead, it focuses on:

- **Modern, Clean Interface**: Minimal design with ample whitespace
- **Emotion-Driven**: Leading with charitable impact and community
- **Smooth Animations**: Framer Motion for polished interactions
- **Accessible Colors**: Primary green and accent orange palette
- **Mobile-First**: Fully responsive design

## 🔒 Security

- Row Level Security (RLS) on all Supabase tables
- Role-based access control
- Protected routes for authenticated users
- Admin-only routes for administrative functions
- Secure password requirements
- Environment variable protection

## 🚢 Deployment

### Vercel Deployment

1. Push code to GitHub repository
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Supabase Configuration

- Already configured with schema
- Enable email auth in Supabase dashboard
- Configure email templates
- Set up storage buckets for images (if needed)

## 📊 Prize Pool Logic

### Distribution

- 40% → 5-match winners (Jackpot, rolls over if unclaimed)
- 35% → 4-match winners
- 25% → 3-match winners

### Calculation

- Based on active subscriber count
- Contribution per subscription: varies by plan
- Automatic calculation and distribution
- Multiple winners split prize equally

## ❤️ Charity System

### Features

- Minimum 10% contribution required
- Users can increase up to 100%
- Independent of draw participation
- Featured charity spotlight
- Charity directory with search

## 🧪 Testing Checklist

- [ ] User signup and login
- [ ] Subscription flow (monthly and yearly)
- [ ] Score entry with validation
- [ ] 5-score rolling logic
- [ ] Draw system logic and simulation
- [ ] Charity selection and contribution
- [ ] Winner verification workflow
- [ ] User dashboard functionality
- [ ] Admin panel operations
- [ ] Data accuracy across modules
- [ ] Responsive design
- [ ] Error handling and edge cases

## 📝 Environment Variables

Required environment variables:

```
VITE_SUPABASE_URL          # Your Supabase project URL
VITE_SUPABASE_ANON_KEY     # Your Supabase anonymous key
VITE_STRIPE_PUBLIC_KEY     # Your Stripe publishable key
VITE_APP_URL               # Application URL
```

## 🤝 Contributing

This is a sample assignment project for the Digital Heroes selection process.

## 📄 License

This project is created for evaluation purposes only.

## 🔗 Links

- **Website**: [digitalheroes.co.in](https://digitalheroes.co.in)
- **Supabase**: [supabase.com](https://supabase.com)
- **Stripe**: [stripe.com](https://stripe.com)

## 📞 Support

For questions or issues, contact: support@digitalheroes.co.in

---

**Note**: This is a sample assignment document for full-stack development trainees during the selection process.

Version 1.0 · March 2026
