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
      if (session?.user) await get().loadUserData(session.user)

      supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT') {
          set({ user: null, profile: null, subscription: null, loading: false })
          return
        }
        if (session?.user) await get().loadUserData(session.user)
      })
    } catch (e) {
      console.error('Auth init:', e)
    } finally {
      set({ loading: false })
    }
  },

  loadUserData: async (user) => {
    try {
      // Retry profile load — DB trigger may take a moment
      let profile = null
      for (let i = 0; i < 5; i++) {
        const { data } = await supabase
          .from('profiles').select('*').eq('id', user.id).single()
        if (data) { profile = data; break }
        await new Promise(r => setTimeout(r, 600))
      }

      const { data: subscription } = await supabase
        .from('subscriptions').select('*').eq('user_id', user.id).maybeSingle()

      set({ user, profile, subscription, loading: false })
    } catch (e) {
      console.error('loadUserData:', e)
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

  saveCharitySelection: async (userId, charityId, percentage) => {
    const { error } = await supabase
      .from('charity_contributions')
      .upsert(
        { user_id: userId, charity_id: charityId, percentage },
        { onConflict: 'user_id' }
      )
    if (error) throw error
  },

  // Called after Razorpay payment success
  activateSubscription: async (userId, planType, razorpayOrderId, razorpayPaymentId, amountPaid) => {
    const now = new Date()
    const periodEnd = new Date(now)
    planType === 'yearly'
      ? periodEnd.setFullYear(periodEnd.getFullYear() + 1)
      : periodEnd.setMonth(periodEnd.getMonth() + 1)

    // Check if subscription already exists
    const { data: existing } = await supabase
      .from('subscriptions').select('id').eq('user_id', userId).maybeSingle()

    let error
    if (existing) {
      // UPDATE — only set columns we know exist for sure
      // Razorpay columns added by schema_update.sql
      const updatePayload = {
        plan_type: planType,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: false,
      }
      // Try to add razorpay fields — will fail silently if columns missing
      try {
        updatePayload.razorpay_order_id = razorpayOrderId || `order_${Date.now()}`
        updatePayload.razorpay_payment_id = razorpayPaymentId
        updatePayload.amount_paid = amountPaid
      } catch (_) {}

      const res = await supabase
        .from('subscriptions').update(updatePayload).eq('user_id', userId)
      error = res.error
    } else {
      // INSERT
      const insertPayload = {
        user_id: userId,
        plan_type: planType,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: false,
      }
      try {
        insertPayload.razorpay_order_id = razorpayOrderId || `order_${Date.now()}`
        insertPayload.razorpay_payment_id = razorpayPaymentId
        insertPayload.amount_paid = amountPaid
      } catch (_) {}

      const res = await supabase.from('subscriptions').insert(insertPayload)
      error = res.error
    }

    if (error) {
      console.error('activateSubscription DB error:', JSON.stringify(error))
      // If it failed because razorpay columns don't exist, retry without them
      if (error.code === 'PGRST204' || error.message?.includes('column')) {
        const fallback = {
          user_id: userId,
          plan_type: planType,
          status: 'active',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          cancel_at_period_end: false,
        }
        const res2 = existing
          ? await supabase.from('subscriptions').update(fallback).eq('user_id', userId)
          : await supabase.from('subscriptions').insert(fallback)
        if (res2.error) throw new Error(res2.error.message)
      } else {
        throw new Error(error.message || 'Subscription activation failed')
      }
    }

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
