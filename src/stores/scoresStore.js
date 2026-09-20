import { create } from 'zustand'
import { supabase } from '@/lib/supabase'

export const useScoresStore = create((set, get) => ({
  scores: [],
  loading: false,

  loadScores: async (userId) => {
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('golf_scores')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(5)

      if (error) throw error
      set({ scores: data || [] })
    } catch (error) {
      console.error('Error loading scores:', error)
      throw error
    } finally {
      set({ loading: false })
    }
  },

  addScore: async (userId, score, date) => {
    // Validate score range
    if (score < 1 || score > 45) {
      throw new Error('Score must be between 1 and 45 (Stableford format)')
    }

    try {
      const { data, error } = await supabase
        .from('golf_scores')
        .insert({
          user_id: userId,
          score,
          date
        })
        .select()
        .single()

      if (error) {
        if (error.code === '23505') {
          throw new Error('A score already exists for this date. Please edit the existing score.')
        }
        throw error
      }

      await get().loadScores(userId)
      return data
    } catch (error) {
      console.error('Error adding score:', error)
      throw error
    }
  },

  updateScore: async (scoreId, userId, updates) => {
    if (updates.score && (updates.score < 1 || updates.score > 45)) {
      throw new Error('Score must be between 1 and 45 (Stableford format)')
    }

    try {
      const { data, error } = await supabase
        .from('golf_scores')
        .update(updates)
        .eq('id', scoreId)
        .eq('user_id', userId)
        .select()
        .single()

      if (error) throw error

      await get().loadScores(userId)
      return data
    } catch (error) {
      console.error('Error updating score:', error)
      throw error
    }
  },

  deleteScore: async (scoreId, userId) => {
    try {
      const { error } = await supabase
        .from('golf_scores')
        .delete()
        .eq('id', scoreId)
        .eq('user_id', userId)

      if (error) throw error

      await get().loadScores(userId)
    } catch (error) {
      console.error('Error deleting score:', error)
      throw error
    }
  },

  getScoreNumbers: () => {
    const { scores } = get()
    // Return the 5 most recent scores as numbers array
    return scores.slice(0, 5).map(s => s.score)
  }
}))
