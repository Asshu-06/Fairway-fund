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
      console.error('Auth init error:', error)
    } finally {
      set({ loading: false })
    }
  },

  loadUserData: async (user) => {
    try {
      // Retry profile load (trigger may be slow)
      let profile = null
      for (let i = 0; i < 4; i++) {
        const { data } = await supabase
          .from('profiles').select('*').eq('id', user.id).single()
        if (data) { profile = data; break }
        await new Promise(r => setTimeout(r, 700))
      }

      // Load subscription — may not exist yet
      const { data: subscription } = await supabase
        .from('subscriptions').select('*').eq('user_id', user.id).maybeSingle()

      set({ user, profile, subscription, loading: false })
    } catch (error) {
      console.error('loadUserData error:', error)
      set({ user, profile: null, subscription: null, loading: false })
    }
  },

  signUp: async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: fullName } }
    })
    if (error) throw error
    return data
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    set({ user: null, profile: null, subscription: null })
  },

  // Save charity selection — called during signup before payment
  saveCharitySelection: async (userId, charityId, percentage) => {
    const { error } = await supabase
      .from('charity_contributions')
      .upsert({ user_id: userId, charity_id: charityId, percentage })
    if (error) throw error
  },

  // Called after successful Razorpay payment
  activateSubscription: async (userId, planType, razorpayOrderId, razorpayPaymentId, amountPaid) => {
    const now = new Date()
    const periodEnd = new Date(now)
    planType === 'yearly'
      ? periodEnd.setFullYear(periodEnd.getFullYear() + 1)
      : periodEnd.setMonth(periodEnd.getMonth() + 1)

    const payload = {
      user_id: userId,
      plan_type: planType,
      status: 'active',
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      amount_paid: amountPaid,
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      cancel_at_period_end: false,
    }

    const { error } = await supabase
      .from('subscriptions')
      .upsert(payload, { onConflict: 'user_id' })

    if (error) throw error

    // Refresh subscription in state
    await get().refreshSubscription()
  },

  refreshSubscription: async () => {
    const { user } = get()
    if (!user) return
    const { data } = await supabase
      .from('subscriptions').select('*').eq('user_id', user.id).maybeSingle()
    set({ subscription: data })
  },

  updateProfile: async (updates) => {
    const { user } = get()
    if (!user) throw new Error('Not logged in')
    const { data, error } = await supabase
      .from('profiles').update(updates).eq('id', user.id).select().single()
    if (error) throw error
    set({ profile: data })
    return data
  },

  isAdmin: () => get().profile?.role === 'admin',
  hasActiveSubscription: () => get().subscription?.status === 'active',
}))
