/**
 * Digital Heroes Winner Verification System
 * Handles winner verification workflow
 */

import { supabase } from './supabase'

/**
 * Upload winner proof image
 */
export const uploadProof = async (winnerId, userId, file) => {
  try {
    // Validate file
    if (!file) {
      throw new Error('No file provided')
    }

    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      throw new Error('File size must be less than 5MB')
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      throw new Error('File must be a JPEG, PNG, or WebP image')
    }

    // Create unique filename
    const timestamp = Date.now()
    const fileName = `${userId}/${winnerId}_${timestamp}.${file.name.split('.').pop()}`

    // Upload to Supabase Storage (if configured)
    // For now, we'll use a placeholder URL
    // In production, implement actual file upload:
    /*
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('winner-proofs')
      .upload(fileName, file)

    if (uploadError) throw uploadError
    
    const { data: urlData } = supabase.storage
      .from('winner-proofs')
      .getPublicUrl(fileName)
    
    const proofUrl = urlData.publicUrl
    */

    // Placeholder URL for demo
    const proofUrl = `https://placeholder-storage.com/${fileName}`

    // Update winner record with proof URL
    const { data, error } = await supabase
      .from('winners')
      .update({
        proof_image_url: proofUrl,
        verification_status: 'pending'
      })
      .eq('id', winnerId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error

    return { success: true, proofUrl, winner: data }
  } catch (error) {
    console.error('Error uploading proof:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get user's winnings
 */
export const getUserWinnings = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('winners')
      .select(`
        *,
        draw:draws(
          draw_date,
          winning_numbers,
          total_prize_pool
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error

    // Calculate totals
    const totals = {
      totalWon: 0,
      pending: 0,
      paid: 0,
      needsVerification: 0
    }

    data.forEach(winner => {
      totals.totalWon += parseFloat(winner.prize_amount)
      
      if (winner.payment_status === 'paid') {
        totals.paid += parseFloat(winner.prize_amount)
      } else {
        totals.pending += parseFloat(winner.prize_amount)
      }

      if (winner.verification_status === 'pending' && !winner.proof_image_url) {
        totals.needsVerification++
      }
    })

    return { success: true, winners: data, totals }
  } catch (error) {
    console.error('Error getting user winnings:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Admin: Verify winner (approve or reject)
 */
export const verifyWinner = async (winnerId, approved, adminNote = '') => {
  try {
    const status = approved ? 'approved' : 'rejected'

    const { data, error } = await supabase
      .from('winners')
      .update({
        verification_status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', winnerId)
      .select()
      .single()

    if (error) throw error

    return { success: true, winner: data }
  } catch (error) {
    console.error('Error verifying winner:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Admin: Mark payment as completed
 */
export const markPaymentCompleted = async (winnerId, paymentDate = null) => {
  try {
    const { data, error } = await supabase
      .from('winners')
      .update({
        payment_status: 'paid',
        payment_date: paymentDate || new Date().toISOString()
      })
      .eq('id', winnerId)
      .select()
      .single()

    if (error) throw error

    return { success: true, winner: data }
  } catch (error) {
    console.error('Error marking payment completed:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Admin: Get all winners for verification
 */
export const getAllWinners = async (filters = {}) => {
  try {
    let query = supabase
      .from('winners')
      .select(`
        *,
        user:profiles(
          id,
          full_name,
          email
        ),
        draw:draws(
          draw_date,
          winning_numbers,
          total_prize_pool
        )
      `)
      .order('created_at', { ascending: false })

    // Apply filters
    if (filters.verificationStatus) {
      query = query.eq('verification_status', filters.verificationStatus)
    }

    if (filters.paymentStatus) {
      query = query.eq('payment_status', filters.paymentStatus)
    }

    if (filters.matchType) {
      query = query.eq('match_type', filters.matchType)
    }

    const { data, error } = await query

    if (error) throw error

    // Calculate statistics
    const stats = {
      total: data.length,
      pendingVerification: data.filter(w => w.verification_status === 'pending').length,
      approved: data.filter(w => w.verification_status === 'approved').length,
      rejected: data.filter(w => w.verification_status === 'rejected').length,
      pendingPayment: data.filter(w => w.payment_status === 'pending').length,
      paid: data.filter(w => w.payment_status === 'paid').length,
      totalPrizeAmount: data.reduce((sum, w) => sum + parseFloat(w.prize_amount), 0),
      paidAmount: data
        .filter(w => w.payment_status === 'paid')
        .reduce((sum, w) => sum + parseFloat(w.prize_amount), 0)
    }

    return { success: true, winners: data, stats }
  } catch (error) {
    console.error('Error getting all winners:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Check if user needs to submit proof for any winnings
 */
export const checkPendingVerifications = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('winners')
      .select('id, prize_amount, match_type')
      .eq('user_id', userId)
      .eq('verification_status', 'pending')
      .is('proof_image_url', null)

    if (error) throw error

    return { success: true, pending: data || [] }
  } catch (error) {
    console.error('Error checking pending verifications:', error)
    return { success: false, error: error.message }
  }
}

export default {
  uploadProof,
  getUserWinnings,
  verifyWinner,
  markPaymentCompleted,
  getAllWinners,
  checkPendingVerifications
}
