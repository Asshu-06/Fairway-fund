-- ============================================================
-- Winner Messages Table
-- Run this in Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.winner_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  winner_id UUID REFERENCES public.winners(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  read_by_user BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_winner_messages_winner_id ON public.winner_messages(winner_id);
CREATE INDEX IF NOT EXISTS idx_winner_messages_user_id ON public.winner_messages(user_id);

-- RLS
ALTER TABLE public.winner_messages ENABLE ROW LEVEL SECURITY;

-- Users can read their own messages
CREATE POLICY "Users can read own messages" ON public.winner_messages
  FOR SELECT USING (auth.uid() = user_id);

-- Users can mark as read
CREATE POLICY "Users can update own messages" ON public.winner_messages
  FOR UPDATE USING (auth.uid() = user_id);

-- Admins can do everything
CREATE POLICY "Admins full access messages" ON public.winner_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Verify
SELECT table_name FROM information_schema.tables
WHERE table_name = 'winner_messages';
