/**
 * Digital Heroes Draw Engine
 * Handles prize draw logic - both random and algorithmic
 */

import { supabase } from './supabase'

/**
 * Generate 5 unique random numbers between 1-45 (Stableford range)
 */
export const generateRandomNumbers = () => {
  const numbers = new Set()
  while (numbers.size < 5) {
    numbers.add(Math.floor(Math.random() * 45) + 1)
  }
  return Array.from(numbers).sort((a, b) => a - b)
}

/**
 * Generate weighted numbers based on score frequency
 * More common scores have higher probability
 */
export const generateAlgorithmicNumbers = async () => {
  try {
    // Get all recent scores from active subscribers
    const { data: scores, error } = await supabase
      .from('golf_scores')
      .select(`
        score,
        user_id,
        profiles!inner(subscription:subscriptions!inner(status))
      `)
      .eq('profiles.subscription.status', 'active')

    if (error) throw error

    // Count frequency of each score
    const frequency = {}
    scores.forEach(item => {
      const score = item.score
      frequency[score] = (frequency[score] || 0) + 1
    })

    // Create weighted array
    const weightedScores = []
    Object.entries(frequency).forEach(([score, count]) => {
      // Add score multiple times based on frequency
      for (let i = 0; i < count; i++) {
        weightedScores.push(parseInt(score))
      }
    })

    // If no scores exist, fall back to random
    if (weightedScores.length === 0) {
      return generateRandomNumbers()
    }

    // Select 5 unique weighted numbers
    const selected = new Set()
    let attempts = 0
    const maxAttempts = 100

    while (selected.size < 5 && attempts < maxAttempts) {
      const randomIndex = Math.floor(Math.random() * weightedScores.length)
      selected.add(weightedScores[randomIndex])
      attempts++
    }

    // Fill remaining with random if needed
    while (selected.size < 5) {
      selected.add(Math.floor(Math.random() * 45) + 1)
    }

    return Array.from(selected).sort((a, b) => a - b)
  } catch (error) {
    console.error('Error generating algorithmic numbers:', error)
    // Fall back to random on error
    return generateRandomNumbers()
  }
}

/**
 * Check how many numbers match between two arrays
 */
export const countMatches = (userNumbers, winningNumbers) => {
  const matches = userNumbers.filter(num => winningNumbers.includes(num))
  return {
    count: matches.length,
    matchedNumbers: matches
  }
}

/**
 * Determine match type from count
 */
export const getMatchType = (matchCount) => {
  if (matchCount === 5) return '5-match'
  if (matchCount === 4) return '4-match'
  if (matchCount === 3) return '3-match'
  return null
}

/**
 * Calculate prize amount based on match type and prize pool
 */
export const calculatePrizeAmount = (matchType, totalPrizePool, winnersInTier) => {
  const allocations = {
    '5-match': 0.40, // 40%
    '4-match': 0.35, // 35%
    '3-match': 0.25  // 25%
  }

  const allocation = allocations[matchType] || 0
  const tierPool = totalPrizePool * allocation
  
  // Split equally among winners in this tier
  return winnersInTier > 0 ? tierPool / winnersInTier : 0
}

/**
 * Get user's entry numbers (their 5 most recent scores)
 */
export const getUserEntryNumbers = async (userId) => {
  try {
    const { data: scores, error } = await supabase
      .from('golf_scores')
      .select('score')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(5)

    if (error) throw error

    // Must have exactly 5 scores to participate
    if (!scores || scores.length < 5) {
      return null
    }

    return scores.map(s => s.score).sort((a, b) => a - b)
  } catch (error) {
    console.error('Error getting user entry numbers:', error)
    return null
  }
}

/**
 * Create a new draw
 */
export const createDraw = async (drawType = 'random', drawDate = null) => {
  try {
    // Generate winning numbers
    const winningNumbers = drawType === 'algorithmic' 
      ? await generateAlgorithmicNumbers()
      : generateRandomNumbers()

    // Get active subscribers count
    const { count: activeSubscribers } = await supabase
      .from('subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active')

    // Calculate total prize pool (40% of monthly revenue)
    // Assuming £10 per monthly subscription
    const monthlyRevenue = (activeSubscribers || 0) * 10
    const totalPrizePool = monthlyRevenue * 0.40

    // Get previous draw's rollover if any
    const { data: previousDraw } = await supabase
      .from('draws')
      .select('jackpot_amount, rollover_amount')
      .eq('status', 'published')
      .order('draw_date', { ascending: false })
      .limit(1)
      .single()

    const rolloverAmount = previousDraw?.rollover_amount || 0

    // Create draw
    const { data: draw, error } = await supabase
      .from('draws')
      .insert({
        draw_date: drawDate || new Date().toISOString().split('T')[0],
        draw_type: drawType,
        status: 'pending',
        winning_numbers: winningNumbers,
        jackpot_amount: totalPrizePool * 0.40 + rolloverAmount,
        rollover_amount: rolloverAmount,
        total_prize_pool: totalPrizePool,
        active_subscribers_count: activeSubscribers || 0
      })
      .select()
      .single()

    if (error) throw error

    return { success: true, draw }
  } catch (error) {
    console.error('Error creating draw:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Simulate draw to find potential winners
 */
export const simulateDraw = async (drawId) => {
  try {
    // Get draw details
    const { data: draw, error: drawError } = await supabase
      .from('draws')
      .select('*')
      .eq('id', drawId)
      .single()

    if (drawError) throw drawError

    // Get all active subscribers
    const { data: activeUsers, error: usersError } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('status', 'active')

    if (usersError) throw usersError

    const simulation = {
      '5-match': [],
      '4-match': [],
      '3-match': []
    }

    // Check each user's numbers
    for (const user of activeUsers) {
      const userNumbers = await getUserEntryNumbers(user.user_id)
      
      if (userNumbers) {
        const { count, matchedNumbers } = countMatches(userNumbers, draw.winning_numbers)
        const matchType = getMatchType(count)

        if (matchType) {
          simulation[matchType].push({
            userId: user.user_id,
            matchedNumbers,
            userNumbers
          })
        }
      }
    }

    // Calculate prize amounts
    const results = {}
    Object.entries(simulation).forEach(([matchType, winners]) => {
      const prizeAmount = calculatePrizeAmount(
        matchType,
        draw.total_prize_pool,
        winners.length
      )
      results[matchType] = {
        winners: winners.length,
        prizePerWinner: prizeAmount,
        totalPrize: prizeAmount * winners.length,
        winnerIds: winners.map(w => w.userId)
      }
    })

    // Update draw status to simulated
    await supabase
      .from('draws')
      .update({ status: 'simulated' })
      .eq('id', drawId)

    return { success: true, simulation: results }
  } catch (error) {
    console.error('Error simulating draw:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Publish draw and create winner records
 */
export const publishDraw = async (drawId) => {
  try {
    // Get draw details
    const { data: draw, error: drawError } = await supabase
      .from('draws')
      .select('*')
      .eq('id', drawId)
      .single()

    if (drawError) throw drawError

    // Get all active subscribers with their entry numbers
    const { data: activeUsers, error: usersError } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('status', 'active')

    if (usersError) throw usersError

    const winners = {
      '5-match': [],
      '4-match': [],
      '3-match': []
    }

    // Find all winners
    for (const user of activeUsers) {
      const userNumbers = await getUserEntryNumbers(user.user_id)
      
      if (userNumbers) {
        // Create draw entry record
        await supabase
          .from('draw_entries')
          .insert({
            draw_id: drawId,
            user_id: user.user_id,
            entry_numbers: userNumbers
          })

        const { count, matchedNumbers } = countMatches(userNumbers, draw.winning_numbers)
        const matchType = getMatchType(count)

        if (matchType) {
          winners[matchType].push({
            userId: user.user_id,
            matchedNumbers
          })
        }
      }
    }

    // Create winner records and calculate prizes
    let rolloverAmount = 0

    for (const [matchType, winnerList] of Object.entries(winners)) {
      const prizeAmount = calculatePrizeAmount(
        matchType,
        draw.total_prize_pool,
        winnerList.length
      )

      if (winnerList.length === 0 && matchType === '5-match') {
        // Jackpot rolls over
        rolloverAmount = draw.total_prize_pool * 0.40
      } else {
        // Create winner records
        for (const winner of winnerList) {
          await supabase
            .from('winners')
            .insert({
              draw_id: drawId,
              user_id: winner.userId,
              match_type: matchType,
              matched_numbers: winner.matchedNumbers,
              prize_amount: prizeAmount,
              verification_status: 'pending',
              payment_status: 'pending'
            })
        }
      }
    }

    // Update draw status to published
    await supabase
      .from('draws')
      .update({
        status: 'published',
        published_at: new Date().toISOString(),
        rollover_amount: rolloverAmount
      })
      .eq('id', drawId)

    return { 
      success: true, 
      winners: {
        '5-match': winners['5-match'].length,
        '4-match': winners['4-match'].length,
        '3-match': winners['3-match'].length
      },
      rollover: rolloverAmount
    }
  } catch (error) {
    console.error('Error publishing draw:', error)
    return { success: false, error: error.message }
  }
}

export default {
  generateRandomNumbers,
  generateAlgorithmicNumbers,
  countMatches,
  getMatchType,
  calculatePrizeAmount,
  getUserEntryNumbers,
  createDraw,
  simulateDraw,
  publishDraw
}
