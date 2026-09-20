import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Debug: log in dev so we can confirm env vars are loaded
if (import.meta.env.DEV) {
  console.log('[Supabase] URL:', supabaseUrl ? supabaseUrl : '❌ MISSING')
  console.log('[Supabase] Key:', supabaseAnonKey ? '✅ loaded' : '❌ MISSING')
}

if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co') {
  console.error('⚠️  VITE_SUPABASE_URL is not set. Stop the dev server, set it in .env, then restart.')
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
)
