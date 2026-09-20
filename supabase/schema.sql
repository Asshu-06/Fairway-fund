-- Digital Heroes Platform Database Schema
-- Version 1.0 - March 2026

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Subscriptions table
CREATE TABLE public.subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('monthly', 'yearly')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'cancelled', 'lapsed')),
  stripe_subscription_id TEXT UNIQUE,
  stripe_customer_id TEXT,
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  cancel_at_period_end BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id)
);

-- Charities table
CREATE TABLE public.charities (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  website_url TEXT,
  upcoming_events TEXT[],
  featured BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Charity contributions table
CREATE TABLE public.charity_contributions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  charity_id UUID REFERENCES public.charities(id) ON DELETE CASCADE NOT NULL,
  percentage INTEGER DEFAULT 10 CHECK (percentage >= 10 AND percentage <= 100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id)
);

-- Golf scores table (max 5 scores per user)
CREATE TABLE public.golf_scores (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 45),
  date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, date)
);

-- Draws table
CREATE TABLE public.draws (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  draw_date DATE NOT NULL,
  draw_type TEXT NOT NULL CHECK (draw_type IN ('random', 'algorithmic')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'simulated', 'published')),
  winning_numbers INTEGER[] NOT NULL CHECK (array_length(winning_numbers, 1) = 5),
  jackpot_amount DECIMAL(10, 2) DEFAULT 0,
  rollover_amount DECIMAL(10, 2) DEFAULT 0,
  total_prize_pool DECIMAL(10, 2) NOT NULL,
  active_subscribers_count INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  published_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(draw_date)
);

-- Winners table
CREATE TABLE public.winners (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  draw_id UUID REFERENCES public.draws(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  match_type TEXT NOT NULL CHECK (match_type IN ('5-match', '4-match', '3-match')),
  matched_numbers INTEGER[] NOT NULL,
  prize_amount DECIMAL(10, 2) NOT NULL,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  proof_image_url TEXT,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  payment_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Draw entries table (tracks user participation in draws)
CREATE TABLE public.draw_entries (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  draw_id UUID REFERENCES public.draws(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  entry_numbers INTEGER[] NOT NULL CHECK (array_length(entry_numbers, 1) = 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(draw_id, user_id)
);

-- Create indexes for performance
CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON public.subscriptions(status);
CREATE INDEX idx_golf_scores_user_id ON public.golf_scores(user_id);
CREATE INDEX idx_golf_scores_date ON public.golf_scores(date DESC);
CREATE INDEX idx_charity_contributions_user_id ON public.charity_contributions(user_id);
CREATE INDEX idx_charity_contributions_charity_id ON public.charity_contributions(charity_id);
CREATE INDEX idx_draws_status ON public.draws(status);
CREATE INDEX idx_draws_date ON public.draws(draw_date DESC);
CREATE INDEX idx_winners_draw_id ON public.winners(draw_id);
CREATE INDEX idx_winners_user_id ON public.winners(user_id);
CREATE INDEX idx_winners_verification_status ON public.winners(verification_status);
CREATE INDEX idx_draw_entries_draw_id ON public.draw_entries(draw_id);
CREATE INDEX idx_draw_entries_user_id ON public.draw_entries(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.charities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.charity_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.golf_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.draw_entries ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for subscriptions
CREATE POLICY "Users can view own subscription" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own subscription" ON public.subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscription" ON public.subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all subscriptions" ON public.subscriptions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for charities
CREATE POLICY "Charities are viewable by everyone" ON public.charities
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage charities" ON public.charities
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for charity_contributions
CREATE POLICY "Users can view own contributions" ON public.charity_contributions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own contributions" ON public.charity_contributions
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for golf_scores
CREATE POLICY "Users can view own scores" ON public.golf_scores
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own scores" ON public.golf_scores
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all scores" ON public.golf_scores
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for draws
CREATE POLICY "Published draws are viewable by everyone" ON public.draws
  FOR SELECT USING (status = 'published' OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Admins can manage draws" ON public.draws
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for winners
CREATE POLICY "Users can view own winnings" ON public.winners
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own verification proof" ON public.winners
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all winners" ON public.winners
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- RLS Policies for draw_entries
CREATE POLICY "Users can view own entries" ON public.draw_entries
  FOR SELECT USING (auth.uid() = user_id);

-- Functions and Triggers

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_charities_updated_at BEFORE UPDATE ON public.charities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_charity_contributions_updated_at BEFORE UPDATE ON public.charity_contributions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_golf_scores_updated_at BEFORE UPDATE ON public.golf_scores
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_winners_updated_at BEFORE UPDATE ON public.winners
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to enforce max 5 scores per user
CREATE OR REPLACE FUNCTION enforce_max_scores()
RETURNS TRIGGER AS $$
DECLARE
  score_count INTEGER;
  oldest_score_id UUID;
BEGIN
  -- Count current scores for this user
  SELECT COUNT(*) INTO score_count
  FROM public.golf_scores
  WHERE user_id = NEW.user_id;
  
  -- If we have 5 scores, delete the oldest one
  IF score_count >= 5 THEN
    SELECT id INTO oldest_score_id
    FROM public.golf_scores
    WHERE user_id = NEW.user_id
    ORDER BY date ASC, created_at ASC
    LIMIT 1;
    
    DELETE FROM public.golf_scores WHERE id = oldest_score_id;
  END IF;
  
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER enforce_max_scores_trigger
  BEFORE INSERT ON public.golf_scores
  FOR EACH ROW
  EXECUTE FUNCTION enforce_max_scores();

-- Function to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample charities
INSERT INTO public.charities (name, description, image_url, website_url, featured, upcoming_events) VALUES
('Children''s Health Foundation', 'Supporting children''s health and wellness programs across the country', 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800', 'https://example.com/childrens-health', true, ARRAY['Golf Day - June 2026', 'Annual Gala - September 2026']),
('Environmental Conservation Trust', 'Protecting natural habitats and promoting sustainable practices', 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800', 'https://example.com/environment', true, ARRAY['Tree Planting Day - April 2026']),
('Community Education Fund', 'Providing educational resources to underserved communities', 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800', 'https://example.com/education', false, ARRAY['Scholarship Awards - May 2026']),
('Senior Care Initiative', 'Enhancing quality of life for elderly citizens', 'https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?w=800', 'https://example.com/senior-care', false, ARRAY['Community Golf Tournament - July 2026']),
('Youth Sports Development', 'Promoting physical fitness and sportsmanship among youth', 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800', 'https://example.com/youth-sports', false, ARRAY['Summer Camp - August 2026']);
