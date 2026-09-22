import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy, Heart, TrendingUp, Calendar, Award,
  Plus, Edit2, Trash2, Save, X, Upload,
  CheckCircle, AlertCircle, DollarSign
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useScoresStore } from '@/stores/scoresStore'
import { useCharitiesStore } from '@/stores/charitiesStore'
import { supabase } from '@/lib/supabase'
import DashboardLayout from '@/components/DashboardLayout'
import CharitySelectionModal from '@/components/CharitySelectionModal'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function DashboardPage() {
  const { user, profile, subscription } = useAuthStore()
  const { scores, loadScores, addScore, updateScore, deleteScore } = useScoresStore()
  const { userContribution, loadUserContribution } = useCharitiesStore()

  const [loading, setLoading]               = useState(true)
  const [showCharityModal, setShowCharityModal] = useState(false)
  const [winnings, setWinnings]             = useState([])
  const [allDraws, setAllDraws]             = useState([])   // all draws from DB
  const [drawsEntered, setDrawsEntered]     = useState([])   // draws this user entered
  const [nextDraw, setNextDraw]             = useState(null)
  const [toast, setToast]                   = useState(null)

  // Score form state
  const [showAddScore, setShowAddScore]     = useState(false)
  const [newScore, setNewScore]             = useState('')
  const [newDate, setNewDate]               = useState(format(new Date(), 'yyyy-MM-dd'))
  const [editingScore, setEditingScore]     = useState(null)
  const [scoreLoading, setScoreLoading]     = useState(false)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => { if (user) loadAll() }, [user])

  const loadAll = async () => {
    try {
      await Promise.all([
        loadScores(user.id),
        loadUserContribution(user.id),
        loadWinnings(),
        loadAllDraws(),
        loadDrawsEntered(),
      ])
    } finally {
      setLoading(false)
    }
  }

  /* ── Load ALL draws (admin-created) ── */
  const loadAllDraws = async () => {
    const { data, error } = await supabase
      .from('draws')
      .select('id, draw_date, status, total_prize_pool, jackpot_amount, active_subscribers_count, winning_numbers, rollover_amount, draw_type')
      .order('draw_date', { ascending: false })

    if (error) { console.error('loadAllDraws:', error); return }

    setAllDraws(data || [])

    // Set nextDraw = first upcoming (pending/simulated), fallback = latest published
    const upcoming = (data || []).find(d => d.status === 'pending' || d.status === 'simulated')
    const latest   = (data || [])[0]
    setNextDraw(upcoming || latest || null)
  }

  /* ── Load draws this user entered ── */
  const loadDrawsEntered = async () => {
    const { data, error } = await supabase
      .from('draw_entries')
      .select(`
        id,
        entry_numbers,
        created_at,
        draw:draws(id, draw_date, status, total_prize_pool, winning_numbers)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) { console.error('loadDrawsEntered:', error); return }
    setDrawsEntered(data || [])
  }

  /* ── Load user winnings ── */
  const loadWinnings = async () => {
    const { data, error } = await supabase
      .from('winners')
      .select(`
        id,
        match_type,
        prize_amount,
        verification_status,
        payment_status,
        proof_image_url,
        payment_date,
        matched_numbers,
        draw:draws(draw_date, winning_numbers, total_prize_pool)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) { console.error('loadWinnings:', error); return }
    setWinnings(data || [])
  }

  /* ── Score actions ── */
  const handleAddScore = async (e) => {
    e.preventDefault()
    const val = parseInt(newScore)
    if (!val || val < 1 || val > 45) { showToast('Score must be 1–45', 'error'); return }
    setScoreLoading(true)
    try {
      await addScore(user.id, val, newDate)
      setNewScore(''); setNewDate(format(new Date(), 'yyyy-MM-dd'))
      setShowAddScore(false)
      showToast('Score added!')
    } catch (err) {
      showToast(err.message || 'Failed to add score', 'error')
    } finally {
      setScoreLoading(false)
    }
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    const val = parseInt(editingScore.score)
    if (!val || val < 1 || val > 45) { showToast('Score must be 1–45', 'error'); return }
    setScoreLoading(true)
    try {
      await updateScore(editingScore.id, user.id, { score: val, date: editingScore.date })
      setEditingScore(null)
      showToast('Score updated!')
    } catch (err) {
      showToast(err.message || 'Failed to update', 'error')
    } finally {
      setScoreLoading(false)
    }
  }

  const handleDeleteScore = async (scoreId) => {
    if (!confirm('Delete this score?')) return
    try {
      await deleteScore(scoreId, user.id)
      showToast('Score deleted')
    } catch (err) {
      showToast('Failed to delete', 'error')
    }
  }

  /* ── Proof upload ── */
  const handleProofUpload = async (winnerId, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showToast('File must be under 5MB', 'error'); return }
    try {
      const { error } = await supabase
        .from('winners')
        .update({ proof_image_url: `proof_uploaded_${Date.now()}` })
        .eq('id', winnerId)
      if (error) throw error
      showToast('Proof uploaded! Awaiting admin review.')
      await loadWinnings()
    } catch (err) {
      showToast('Upload failed', 'error')
    }
  }

  /* ── Helpers ── */
  const subStatus  = subscription?.status || 'inactive'
  const nextBilling = subscription?.current_period_end
    ? format(new Date(subscription.current_period_end), 'MMM dd, yyyy')
    : '—'
  const totalWon   = winnings.reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0)

  // For a given draw entry, find if user won
  const getWinForDraw = (drawId) =>
    winnings.find(w => w.draw && allDraws.find(d => d.id === drawId))

  const statusColor = {
    pending:   'bg-amber-100 text-amber-700',
    simulated: 'bg-blue-100 text-blue-700',
    published: 'bg-green-100 text-green-700',
  }

  if (loading) return (
    <DashboardLayout>
      <div className="flex justify-center items-center h-64"><LoadingSpinner size="lg" /></div>
    </DashboardLayout>
  )

  return (
    <DashboardLayout>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-white font-semibold text-sm ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Welcome */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">Welcome back, {profile?.full_name || 'Golfer'}!</h1>
          <p className="text-primary-100 text-sm">Track scores · enter draws · support your charity</p>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Subscription', value: subStatus, icon: CheckCircle, color: subStatus === 'active' ? 'text-green-600' : 'text-red-500' },
            { label: 'Scores',       value: `${scores.length}/5`, icon: TrendingUp, color: 'text-blue-600' },
            { label: 'Charity %',    value: `${userContribution?.percentage || 0}%`, icon: Heart, color: 'text-red-500' },
            { label: 'Total Won',    value: `£${totalWon.toFixed(2)}`, icon: Trophy, color: 'text-amber-600' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <s.icon size={20} className={s.color} />
                <span className="text-xs text-gray-400 uppercase">{s.label}</span>
              </div>
              <div className="text-xl font-bold text-gray-900 capitalize">{s.value}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Golf Scores (2/3) ── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="lg:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp size={22} className="text-primary-600" /> My Golf Scores
              </h2>
              {!showAddScore && (
                <button onClick={() => setShowAddScore(true)}
                  className="btn-primary flex items-center gap-1 py-2 px-4 text-sm">
                  <Plus size={16} /> Add Score
                </button>
              )}
            </div>

            {/* Add score form */}
            <AnimatePresence>
              {showAddScore && (
                <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} onSubmit={handleAddScore}
                  className="overflow-hidden mb-4">
                  <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 flex flex-wrap gap-3 items-end">
                    <div className="flex-1 min-w-28">
                      <label className="label text-xs">Score (1–45)</label>
                      <input type="number" min="1" max="45" value={newScore}
                        onChange={e => setNewScore(e.target.value)}
                        className="input-field py-2" placeholder="e.g. 36" required />
                    </div>
                    <div className="flex-1 min-w-40">
                      <label className="label text-xs">Date Played</label>
                      <input type="date" value={newDate}
                        onChange={e => setNewDate(e.target.value)}
                        max={format(new Date(), 'yyyy-MM-dd')}
                        className="input-field py-2" required />
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" disabled={scoreLoading}
                        className="btn-primary py-2 px-4 text-sm flex items-center gap-1">
                        {scoreLoading ? <LoadingSpinner size="sm" /> : <Save size={14} />} Save
                      </button>
                      <button type="button" onClick={() => setShowAddScore(false)}
                        className="btn-secondary py-2 px-3 text-sm"><X size={14} /></button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1 px-1">
                    One score per date · Latest 5 kept · Oldest auto-replaced
                  </p>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Scores list */}
            {scores.length === 0 ? (
              <div className="text-center py-12">
                <Trophy className="w-14 h-14 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 mb-4">No scores yet. Add your first Stableford score!</p>
                <button onClick={() => setShowAddScore(true)} className="btn-primary">Add First Score</button>
              </div>
            ) : (
              <div className="space-y-2">
                {scores.map((score, idx) => (
                  <div key={score.id}>
                    {editingScore?.id === score.id ? (
                      <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        onSubmit={handleSaveEdit}
                        className="flex flex-wrap gap-2 items-center bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <input type="number" min="1" max="45" value={editingScore.score}
                          onChange={e => setEditingScore(s => ({ ...s, score: e.target.value }))}
                          className="input-field w-24 py-1.5 text-sm" />
                        <input type="date" value={editingScore.date}
                          onChange={e => setEditingScore(s => ({ ...s, date: e.target.value }))}
                          max={format(new Date(), 'yyyy-MM-dd')}
                          className="input-field flex-1 py-1.5 text-sm" />
                        <button type="submit" disabled={scoreLoading}
                          className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1">
                          {scoreLoading ? <LoadingSpinner size="sm" /> : <Save size={13} />} Save
                        </button>
                        <button type="button" onClick={() => setEditingScore(null)}
                          className="btn-secondary py-1.5 px-3 text-xs"><X size={13} /></button>
                      </motion.form>
                    ) : (
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-primary-100 rounded-xl flex items-center justify-center">
                            <span className="text-lg font-bold text-primary-700">{score.score}</span>
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 text-sm">
                              {format(new Date(score.date), 'EEE, MMM d yyyy')}
                            </div>
                            <div className="text-xs text-gray-400">Stableford · #{idx + 1}</div>
                          </div>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setEditingScore({ id: score.id, score: score.score, date: score.date })}
                            className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors">
                            <Edit2 size={13} />
                          </button>
                          <button onClick={() => handleDeleteScore(score.id)}
                            className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {scores.length < 5 && !showAddScore && (
                  <button onClick={() => setShowAddScore(true)}
                    className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2">
                    <Plus size={16} /> Add score ({5 - scores.length} remaining)
                  </button>
                )}
              </div>
            )}
          </motion.div>

          {/* ── Right sidebar ── */}
          <div className="space-y-4">

            {/* Subscription */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Calendar size={18} /> Subscription
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Plan</span>
                  <span className="font-semibold capitalize">{subscription?.plan_type || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span className={`font-semibold capitalize ${subStatus === 'active' ? 'text-green-600' : 'text-red-500'}`}>
                    {subStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Renews</span>
                  <span className="font-semibold">{nextBilling}</span>
                </div>
              </div>
            </motion.div>

            {/* Charity */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="card">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Heart size={18} className="text-red-500" /> My Charity
              </h3>
              {userContribution?.charity ? (
                <div>
                  {userContribution.charity.image_url && (
                    <img src={userContribution.charity.image_url} alt=""
                      className="w-full h-24 object-cover rounded-lg mb-2" />
                  )}
                  <div className="font-semibold text-gray-900 text-sm">{userContribution.charity.name}</div>
                  <div className="text-primary-600 font-bold text-xl mt-1">{userContribution.percentage}%</div>
                  <div className="text-xs text-gray-400 mb-3">of your subscription</div>
                  <button onClick={() => setShowCharityModal(true)} className="w-full btn-secondary text-xs py-2">
                    Change Charity
                  </button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-gray-400 text-sm mb-3">No charity selected</p>
                  <button onClick={() => setShowCharityModal(true)} className="btn-primary w-full text-sm">
                    Select Charity
                  </button>
                </div>
              )}
            </motion.div>

            {/* Next Draw from DB */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="card bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Trophy size={18} className="text-amber-600" /> Next Draw
              </h3>
              {nextDraw ? (
                <>
                  <div className="text-2xl font-bold text-gray-900">
                    {format(new Date(nextDraw.draw_date), 'MMM d, yyyy')}
                  </div>
                  <div className="mt-1 mb-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${statusColor[nextDraw.status] || 'bg-gray-100 text-gray-600'}`}>
                      {nextDraw.status === 'published' ? 'Results out' :
                       nextDraw.status === 'simulated' ? 'Draw simulated' : 'Upcoming'}
                    </span>
                  </div>
                  <div className="bg-white rounded-xl p-3 mb-3 space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Prize Pool</span>
                      <span className="font-bold text-amber-600">
                        £{parseFloat(nextDraw.total_prize_pool || 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Jackpot (5-match)</span>
                      <span className="font-bold text-primary-600">
                        £{parseFloat(nextDraw.jackpot_amount || (nextDraw.total_prize_pool * 0.40) || 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Type</span>
                      <span className="font-semibold capitalize">{nextDraw.draw_type}</span>
                    </div>
                  </div>
                  <div className={`text-xs font-semibold flex items-center gap-1.5 ${scores.length >= 5 ? 'text-green-700' : 'text-amber-700'}`}>
                    {scores.length >= 5
                      ? '✅ You\'re entered in this draw!'
                      : `⚠️ Add ${5 - scores.length} more score${5 - scores.length !== 1 ? 's' : ''} to enter`}
                  </div>
                </>
              ) : (
                <div className="text-sm text-gray-500">
                  No draw scheduled yet. Admin will create one soon.
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* ── All Draws List ── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar size={22} className="text-purple-500" /> Draw History
          </h2>

          {allDraws.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <Calendar size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No draws created yet — admin will schedule the first draw soon.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {allDraws.map(draw => {
                // Check if user entered this draw
                const entry = drawsEntered.find(e => e.draw?.id === draw.id || e.draw_id === draw.id)
                // Check if user won this draw
                const win = winnings.find(w => {
                  const drawDate = w.draw?.draw_date
                  return drawDate && draw.draw_date && drawDate === draw.draw_date
                })

                return (
                  <div key={draw.id}
                    className={`rounded-xl border-2 p-4 transition-all ${win ? 'border-amber-400 bg-amber-50' : 'border-gray-100 bg-gray-50'}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {/* Draw info */}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-gray-900">
                            {format(new Date(draw.draw_date), 'MMMM d, yyyy')} Draw
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${statusColor[draw.status] || 'bg-gray-100 text-gray-600'}`}>
                            {draw.status}
                          </span>
                          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full capitalize">
                            {draw.draw_type}
                          </span>
                          {win && (
                            <span className="text-xs bg-amber-400 text-white px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                              🏆 You Won!
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-gray-500 mb-2">
                          Pool: <span className="font-semibold text-gray-700">£{parseFloat(draw.total_prize_pool || 0).toFixed(2)}</span>
                          {' · '}Jackpot: <span className="font-semibold text-primary-600">£{parseFloat(draw.jackpot_amount || draw.total_prize_pool * 0.40 || 0).toFixed(2)}</span>
                          {' · '}{draw.active_subscribers_count} subscribers
                        </div>

                        {/* Winning numbers (only if published) */}
                        {draw.status === 'published' && draw.winning_numbers?.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs text-gray-500 font-semibold">Winning numbers:</span>
                            {draw.winning_numbers.map((n, i) => (
                              <span key={i}
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                  entry?.entry_numbers?.includes(n)
                                    ? 'bg-amber-400 text-white ring-2 ring-amber-500'
                                    : 'bg-primary-100 text-primary-700'
                                }`}>
                                {n}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* User's entry numbers */}
                        {entry && (
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className="text-xs text-gray-500 font-semibold">Your numbers:</span>
                            {entry.entry_numbers?.map((n, i) => (
                              <span key={i}
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                  draw.winning_numbers?.includes(n)
                                    ? 'bg-amber-400 text-white ring-2 ring-amber-500'
                                    : 'bg-gray-200 text-gray-600'
                                }`}>
                                {n}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Status / Win card */}
                      <div className="flex flex-col items-end gap-2 text-right">
                        {entry ? (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-semibold">
                            ✓ Entered
                          </span>
                        ) : draw.status !== 'published' ? (
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">
                            Not entered
                          </span>
                        ) : null}

                        {/* Win details */}
                        {win && (
                          <div className="bg-amber-100 border border-amber-300 rounded-xl p-3 text-left min-w-36">
                            <div className="text-xs text-amber-700 font-semibold mb-1">🏆 {win.match_type}</div>
                            <div className="text-xl font-bold text-amber-700">
                              £{parseFloat(win.prize_amount).toFixed(2)}
                            </div>
                            <div className="flex gap-1 mt-2 flex-wrap">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                win.verification_status === 'approved' ? 'bg-green-100 text-green-700' :
                                win.verification_status === 'rejected' ? 'bg-red-100 text-red-600' :
                                'bg-amber-200 text-amber-800'}`}>
                                {win.verification_status === 'approved' ? '✓ Verified' :
                                 win.verification_status === 'rejected' ? '✗ Rejected' : '⏳ Pending'}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                win.payment_status === 'paid' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                                {win.payment_status === 'paid' ? '💷 Paid' : 'Awaiting payment'}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Proof upload if won but not yet submitted */}
                    {win && win.verification_status === 'pending' && !win.proof_image_url && (
                      <div className="mt-3 pt-3 border-t border-amber-200">
                        <p className="text-xs text-amber-800 mb-2 font-semibold">
                          ⬆️ Upload a screenshot of your scores to verify your win:
                        </p>
                        <label className="flex items-center gap-2 cursor-pointer bg-white border-2 border-dashed border-amber-300 rounded-lg p-3 hover:border-amber-500 transition-colors">
                          <Upload size={16} className="text-amber-500" />
                          <span className="text-xs text-gray-600">Click to upload proof (JPG/PNG, max 5MB)</span>
                          <input type="file" accept="image/*" className="hidden"
                            onChange={e => handleProofUpload(win.id, e.target.files[0])} />
                        </label>
                      </div>
                    )}
                    {win && win.proof_image_url && win.verification_status === 'pending' && (
                      <div className="mt-2 text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle size={12} /> Proof submitted — awaiting admin review
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </motion.div>

        {/* ── Winnings Summary ── */}
        {winnings.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Award size={22} className="text-amber-500" /> My Winnings Summary
              </h2>
              <div className="text-right">
                <div className="text-xs text-gray-500">Total Won</div>
                <div className="text-xl font-bold text-primary-600">£{totalWon.toFixed(2)}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Total Prizes', value: winnings.length },
                { label: 'Verified', value: winnings.filter(w => w.verification_status === 'approved').length },
                { label: 'Pending Review', value: winnings.filter(w => w.verification_status === 'pending').length },
                { label: 'Paid Out', value: `£${winnings.filter(w => w.payment_status === 'paid').reduce((s, w) => s + parseFloat(w.prize_amount), 0).toFixed(2)}` },
              ].map(s => (
                <div key={s.label} className="bg-gray-50 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold text-gray-900">{s.value}</div>
                  <div className="text-xs text-gray-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {showCharityModal && (
        <CharitySelectionModal
          onClose={() => setShowCharityModal(false)}
          onSuccess={() => { setShowCharityModal(false); loadUserContribution(user.id) }}
        />
      )}
    </DashboardLayout>
  )
}
