import { create } from 'zustand'
import { supabase } from '@/lib/supabase'

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  subscription: null,
  loading: true,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (session?.user) {
        await get().loadUserData(session.user)
      }

      supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT') {
          set({ user: null, profile: null, subscription: null, loading: false })
          return
        }
        if (session?.user) {
          await get().loadUserData(session.user)
        }
      })
    } catch (error) {
      console.error('Auth initialization error:', error)
    } finally {
      set({ loading: false })
    }
  },

  loadUserData: async (user) => {
    try {
      // Load profile — wait briefly if not yet created by the trigger
      let profile = null
      for (let i = 0; i < 3; i++) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        if (data) { profile = data; break }
        await new Promise(r => setTimeout(r, 600))
      }

      // Load subscription (may not exist yet — that's fine)
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      set({ user, profile, subscription, loading: false })
    } catch (error) {
      console.error('Error loading user data:', error)
      set({ user, profile: null, subscription: null, loading: false })
    }
  },

  signUp: async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    })
    if (error) throw error
    return data
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    if (error) throw error
    return data
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    set({ user: null, profile: null, subscription: null })
  },

  // Called after sign-up to create subscription + charity contribution
  setupNewUser: async (userId, charityId, contributionPercentage, planType) => {
    try {
      // Create subscription (active for now — payment handled later)
      const now = new Date()
      const periodEnd = new Date(now)
      if (planType === 'yearly') {
        periodEnd.setFullYear(periodEnd.getFullYear() + 1)
      } else {
        periodEnd.setMonth(periodEnd.getMonth() + 1)
      }

      const { error: subError } = await supabase
        .from('subscriptions')
        .insert({
          user_id: userId,
          plan_type: planType,
          status: 'active',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString()
        })

      if (subError) throw subError

      // Save charity contribution
      if (charityId) {
        const { error: charityError } = await supabase
          .from('charity_contributions')
          .insert({
            user_id: userId,
            charity_id: charityId,
            percentage: contributionPercentage
          })
        if (charityError) throw charityError
      }

      // Reload user data
      const { user } = get()
      if (user) await get().loadUserData(user)
    } catch (error) {
      console.error('Error setting up new user:', error)
      throw error
    }
  },

  updateProfile: async (updates) => {
    const { user } = get()
    if (!user) throw new Error('No user logged in')
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single()
    if (error) throw error
    set({ profile: data })
    return data
  },

  refreshSubscription: async () => {
    const { user } = get()
    if (!user) return
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
    set({ subscription })
  },

  isAdmin: () => {
    const { profile } = get()
    return profile?.role === 'admin'
  },

  hasActiveSubscription: () => {
    const { subscription } = get()
    return subscription?.status === 'active'
  }
}))
