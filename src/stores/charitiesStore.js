import { create } from 'zustand'
import { supabase } from '@/lib/supabase'

export const useCharitiesStore = create((set, get) => ({
  charities: [],
  featuredCharities: [],
  userContribution: null,
  loading: false,

  loadCharities: async () => {
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('charities')
        .select('*')
        .eq('active', true)
        .order('featured', { ascending: false })
        .order('name')

      if (error) throw error

      const featured = data?.filter(c => c.featured) || []
      set({ charities: data || [], featuredCharities: featured })
    } catch (error) {
      console.error('Error loading charities:', error)
      throw error
    } finally {
      set({ loading: false })
    }
  },

  loadUserContribution: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('charity_contributions')
        .select(`
          *,
          charity:charities(*)
        `)
        .eq('user_id', userId)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      set({ userContribution: data })
    } catch (error) {
      console.error('Error loading user contribution:', error)
      throw error
    }
  },

  setUserContribution: async (userId, charityId, percentage = 10) => {
    if (percentage < 10 || percentage > 100) {
      throw new Error('Contribution percentage must be between 10% and 100%')
    }

    try {
      const { data, error } = await supabase
        .from('charity_contributions')
        .upsert({
          user_id: userId,
          charity_id: charityId,
          percentage
        })
        .select(`
          *,
          charity:charities(*)
        `)
        .single()

      if (error) throw error
      set({ userContribution: data })
      return data
    } catch (error) {
      console.error('Error setting user contribution:', error)
      throw error
    }
  },

  updateContributionPercentage: async (userId, percentage) => {
    if (percentage < 10 || percentage > 100) {
      throw new Error('Contribution percentage must be between 10% and 100%')
    }

    try {
      const { data, error } = await supabase
        .from('charity_contributions')
        .update({ percentage })
        .eq('user_id', userId)
        .select(`
          *,
          charity:charities(*)
        `)
        .single()

      if (error) throw error
      set({ userContribution: data })
      return data
    } catch (error) {
      console.error('Error updating contribution percentage:', error)
      throw error
    }
  }
}))
