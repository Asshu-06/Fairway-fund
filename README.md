# ⛳ Fairway Fund

> **Golf. Prizes. Purpose.**
> A subscription platform where golfers track scores, compete in monthly prize draws, and give back to charities they care about.

---

## 🌟 What is Fairway Fund?

Fairway Fund is a full-stack web application that turns every round of golf into an opportunity to win prizes and support charity. Subscribers enter their Stableford scores each month, get entered into a prize draw, and direct a portion of every subscription to a charity of their choice.

No raffle tickets. No manual entries. Just golf — with a purpose.

---

## ✨ Core Features

### 🏌️ Score Tracking
- Enter up to **5 Stableford scores** (range: 1–45) per month
- One score per date — no duplicates
- Oldest score auto-replaced when the 5-score limit is reached
- Full edit and delete support

### 🎰 Monthly Prize Draws
- **Two draw modes**: Pure random lottery or algorithmic (score-weighted)
- **Three prize tiers**: 5-match (Jackpot), 4-match, 3-match
- **Prize split**: 40% / 35% / 25% across tiers
- Jackpot rolls over automatically if unclaimed
- Multiple winners share the prize pool equally
- Admin simulates draws before publishing results

### ❤️ Charity System
- Choose a charity at sign-up from a curated directory
- Set your contribution percentage — minimum 10%, up to 100%
- Charity contributions are independent of draw participation
- Featured charity spotlight on the homepage

### 🏆 Winner Verification
- Winners upload proof screenshots directly in the app
- Admin reviews, approves or rejects submissions
- Payment tracked through `pending → paid` workflow
- Full winnings history on the user dashboard

### 👤 User Dashboard
- Live subscription status
- Score entry and management panel
- Charity selection and contribution overview
- Draw participation summary
- Winnings history

### 🔧 Admin Dashboard
- Platform-wide statistics at a glance
- User and subscription management
- Draw creation, simulation, and publishing
- Charity CRUD operations
- Winner verification queue
- Reports and analytics

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| State Management | Zustand |
| Backend / Database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth |
| Payments | Razorpay |
| Icons | Lucide React |
| Date Utilities | date-fns |

---

## 🗄️ Database Schema

| Table | Purpose |
|---|---|
| `profiles` | User profiles extending Supabase Auth |
| `subscriptions` | Subscription plans, status, payment refs |
| `golf_scores` | User scores (max 5 per user) |
| `charities` | Partner charity directory |
| `charity_contributions` | User → charity selections |
| `draws` | Monthly draw configurations and results |
| `draw_entries` | User participation records per draw |
| `winners` | Prize winner records and verification state |

All tables have **Row Level Security (RLS)** enabled.

---

## 🚀 Getting Started

### Prerequisites

- Node.js v18+
- npm or yarn
- A [Supabase](https://supabase.com) project
- A [Razorpay](https://razorpay.com) account (test keys work fine)

### 1. Clone the repository

```bash
git clone https://github.com/Asshu-06/Fairway-fund.git
cd Fairway-fund
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example file and fill in your keys:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
VITE_APP_URL=http://localhost:5173
```

### 4. Set up the database

1. Open your Supabase project → **SQL Editor**
2. Run `supabase/schema.sql` — creates all tables, indexes, RLS policies, and seed data
3. If needed, also run `supabase/schema_update.sql` for any additional migrations

### 5. Start the development server

```bash
npm run dev
```

App runs at **http://localhost:5173**

---

## 👑 First Admin User

1. Sign up through the app normally
2. Go to **Supabase Dashboard → Table Editor → profiles**
3. Find your user row and set `role` to `admin`
4. Access the admin panel at `/admin`

Alternatively, run this in the SQL Editor (replace the email):

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your@email.com';
```

---

## 📁 Project Structure

```
Fairway-fund/
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── DashboardLayout.jsx
│   │   ├── AdminLayout.jsx
│   │   ├── ScoreEntryModal.jsx
│   │   ├── CharitySelectionModal.jsx
│   │   ├── ContactWinnerModal.jsx
│   │   ├── RazorpayCheckout.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── AdminRoute.jsx
│   ├── pages/             # Page-level components
│   │   ├── HomePage.jsx
│   │   ├── SignInPage.jsx
│   │   ├── SignUpPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── CharitiesPage.jsx
│   │   ├── SubscribePage.jsx
│   │   ├── MessagesPage.jsx
│   │   └── admin/
│   │       ├── AdminDashboard.jsx
│   │       ├── AdminUsers.jsx
│   │       ├── AdminDraws.jsx
│   │       ├── AdminCharities.jsx
│   │       ├── AdminWinners.jsx
│   │       └── AdminReports.jsx
│   ├── stores/            # Zustand global state
│   │   ├── authStore.js
│   │   ├── scoresStore.js
│   │   └── charitiesStore.js
│   ├── lib/               # Core utilities
│   │   ├── supabase.js        # Supabase client
│   │   ├── drawEngine.js      # Draw logic and algorithms
│   │   └── winnerVerification.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── supabase/              # SQL migration files
│   ├── schema.sql
│   ├── schema_update.sql
│   └── ...
├── public/
├── .env.example
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

---

## 🎨 Design

Fairway Fund deliberately avoids traditional golf website clichés — no fairways, no plaid, no country-club green. Instead the UI leads with community and charitable impact.

- **Color palette**: Growth green (#22c55e) + energetic orange (#f97316)
- **Typography**: Clean sans-serif, ample whitespace
- **Animations**: Smooth Framer Motion transitions, hover micro-interactions
- **Layout**: Mobile-first, fully responsive across all breakpoints

---

## 🔒 Security

- Row Level Security on every Supabase table
- Users can only read and write their own data
- Admin role verified server-side on every privileged query
- Protected and admin-only routes enforced on the frontend
- Input validation on all score and payment fields
- Secrets stored in environment variables — never in code

---

## 💰 Prize Pool Logic

```
Active subscribers → Prize pool
  ├── 40% → 5-match Jackpot  (rolls over if no winner)
  ├── 35% → 4-match prize
  └── 25% → 3-match prize

Multiple winners at the same tier split the prize equally.
```

---

## 🚢 Deployment

### Vercel (recommended)

1. Push to GitHub
2. Import the repo in [Vercel](https://vercel.com)
3. Add all environment variables from `.env`
4. Deploy — Vercel handles the build automatically

A `vercel.json` is included for SPA routing configuration.

---

## 🤝 Contributing

Pull requests are welcome. For major changes, open an issue first to discuss what you'd like to change.

---

## 📄 License

This project is for portfolio and evaluation purposes.

---

*Built with ❤️ — where every swing counts for something bigger.*
