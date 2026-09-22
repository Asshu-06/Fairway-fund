import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy, Heart, TrendingUp, Calendar, Award,
  Plus, Edit2, Trash2, Save, X, Upload,
  CheckCircle, AlertCircle, ChevronDown, ChevronUp, Zap
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useScoresStore } from '@/stores/scoresStore'
import { useCharitiesStore } from '@/stores/charitiesStore'
import { supabase } from '@/lib/supabase'
import DashboardLayout from '@/components/DashboardLayout'
import CharitySelectionModal from '@/components/CharitySelectionModal'
import PaymentDetailsForm from '@/components/PaymentDetailsForm'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function DashboardPage() {
  const { user, profile, subscription } = useAuthStore()
  const { scores, loadScores, addScore, updateScore, deleteScore } = useScoresStore()
  const { userContribution, loadUserContribution } = useCharitiesStore()

  const [loading, setLoading]                 = useState(true)
  const [showCharityModal, setShowCharityModal] = useState(false)
  const [winnings, setWinnings]               = useState([])
  const [upcomingDraws, setUpcomingDraws]     = useState([])   // pending / simulated
  const [pastDraws, setPastDraws]             = useState([])   // published
  const [drawsEntered, setDrawsEntered]       = useState([])   // draw_entries for this user
  const [enteringDraw, setEnteringDraw]       = useState(null) // drawId being entered
  const [expandedDraw, setExpandedDraw]       = useState(null)
  const [winnerMessages, setWinnerMessages]   = useState([])   // messages from admin
  const [toast, setToast]                     = useState(null)

  // Score form
  const [showAddScore, setShowAddScore]   = useState(false)
  const [newScore, setNewScore]           = useState('')
  const [newDate, setNewDate]             = useState(format(new Date(), 'yyyy-MM-dd'))
  const [editingScore, setEditingScore]   = useState(null)
  const [scoreLoading, setScoreLoading]   = useState(false)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => { if (user) loadAll() }, [user])

  // Real-time listener — auto-refresh winnings + messages when admin updates them
  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel('user-updates')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'winners',
        filter: `user_id=eq.${user.id}`
      }, () => { loadWinnings() })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'winner_messages',
        filter: `user_id=eq.${user.id}`
      }, () => {
        loadMessages()
        showToast('📬 New message from Digital Heroes admin!')
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user])

  const loadAll = async () => {
    try {
      await Promise.all([
        loadScores(user.id),
        loadUserContribution(user.id),
        loadDraws(),
        loadDrawsEntered(),
        loadWinnings(),
        loadMessages(),
      ])
    } finally {
      setLoading(false)
    }
  }

  /* ── Fetch all draws, split into upcoming/past ── */
  const loadDraws = async () => {
    const { data, error } = await supabase
      .from('draws')
      .select('id, draw_date, status, total_prize_pool, jackpot_amount, rollover_amount, active_subscribers_count, winning_numbers, draw_type')
      .order('draw_date', { ascending: false })

    if (error) {
      console.error('loadDraws error:', JSON.stringify(error))
      showToast('Failed to load draws: ' + error.message, 'error')
      return
    }

    console.log('loadDraws result:', data?.length, 'draws', data?.map(d => `${d.draw_date}:${d.status}`))
    const all = data || []
    setUpcomingDraws(all.filter(d => d.status === 'pending' || d.status === 'simulated'))
    setPastDraws(all.filter(d => d.status === 'published'))
  }

  /* ── Fetch draw_entries for this user ── */
  const loadDrawsEntered = async () => {
    const { data, error } = await supabase
      .from('draw_entries')
      .select('id, draw_id, entry_numbers, created_at')
      .eq('user_id', user.id)

    if (error) { console.error('loadDrawsEntered:', error); return }
    setDrawsEntered(data || [])
  }

  /* ── Fetch winnings ── */
  const loadWinnings = async () => {
    const { data, error } = await supabase
      .from('winners')
      .select('id, draw_id, match_type, prize_amount, verification_status, payment_status, proof_image_url, matched_numbers, draw:draws(draw_date, winning_numbers)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) { console.error('loadWinnings:', error); return }
    setWinnings(data || [])
  }

  /* ── Fetch messages from admin ── */
  const loadMessages = async () => {
    const { data, error } = await supabase
      .from('winner_messages')
      .select('id, winner_id, subject, message, read_by_user, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) { console.error('loadMessages:', error); return }
    setWinnerMessages(data || [])
  }

  /* ── Mark message as read ── */
  const markMessageRead = async (messageId) => {
    await supabase
      .from('winner_messages')
      .update({ read_by_user: true })
      .eq('id', messageId)
    setWinnerMessages(prev =>
      prev.map(m => m.id === messageId ? { ...m, read_by_user: true } : m)
    )
  }

  /* ── Enter a draw (uses user's last 5 scores as entry numbers) ── */
  const enterDraw = async (drawId) => {
    if (scores.length < 5) {
      showToast('You need 5 scores to enter a draw. Add more scores first!', 'error')
      return
    }
    setEnteringDraw(drawId)
    try {
      const entryNumbers = scores
        .slice(0, 5)
        .map(s => s.score)
        .sort((a, b) => a - b)

      const { error } = await supabase
        .from('draw_entries')
        .insert({ draw_id: drawId, user_id: user.id, entry_numbers: entryNumbers })

      if (error) {
        if (error.code === '23505') {
          showToast('You are already entered in this draw!', 'error')
        } else {
          throw error
        }
        return
      }

      showToast('🎉 Successfully entered the draw!')
      await loadDrawsEntered()
    } catch (err) {
      showToast(err.message || 'Failed to enter draw', 'error')
    } finally {
      setEnteringDraw(null)
    }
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

  const handleDeleteScore = async (id) => {
    if (!confirm('Delete this score?')) return
    try {
      await deleteScore(id, user.id)
      showToast('Score deleted')
    } catch (err) {
      showToast('Failed to delete', 'error')
    }
  }

  /* ── Proof upload — uses Supabase Storage ── */
  const handleProofUpload = async (winnerId, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showToast('File must be under 5MB', 'error'); return }
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) { showToast('Only JPG, PNG or WebP allowed', 'error'); return }

    showToast('⏳ Uploading proof...', 'success')

    try {
      const ext = file.name.split('.').pop().toLowerCase()
      const filePath = `${user.id}/${winnerId}_${Date.now()}.${ext}`

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('winner-proofs')
        .upload(filePath, file, { upsert: true, contentType: file.type })

      if (uploadError) {
        console.error('Storage upload error:', uploadError)
        if (uploadError.message?.includes('Bucket not found') || uploadError.message?.includes('not found')) {
          showToast('Storage not set up. Please ask admin to run storage_setup.sql in Supabase.', 'error')
        } else {
          showToast('Upload failed: ' + uploadError.message, 'error')
        }
        return
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('winner-proofs')
        .getPublicUrl(filePath)

      const publicUrl = urlData?.publicUrl
      if (!publicUrl) { showToast('Failed to get image URL', 'error'); return }

      // Save URL to winner record
      const { error: updateError } = await supabase
        .from('winners')
        .update({ proof_image_url: publicUrl })
        .eq('id', winnerId)
      if (updateError) throw updateError

      showToast('✅ Proof uploaded successfully! Awaiting admin review.')
      await loadWinnings()
    } catch (err) {
      console.error('Upload error:', err)
      showToast(err.message || 'Upload failed', 'error')
    }
  }

  /* ── Helpers ── */
  const subStatus   = subscription?.status || 'inactive'
  const nextBilling = subscription?.current_period_end
    ? format(new Date(subscription.current_period_end), 'MMM dd, yyyy') : '—'
  const totalWon    = winnings.reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0)

  const isEntered = (drawId) => drawsEntered.some(e => e.draw_id === drawId)
  const getEntry  = (drawId) => drawsEntered.find(e => e.draw_id === drawId)
  const getWin    = (drawId) => winnings.find(w => w.draw_id === drawId)

  const verBadge = (s) => ({
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-600',
    pending:  'bg-amber-100 text-amber-700',
  }[s] || 'bg-gray-100 text-gray-600')

  if (loading) return (
    <DashboardLayout>
      <div className="flex justify-center items-center h-64"><LoadingSpinner size="lg" /></div>
    </DashboardLayout>
  )

  /* ─────────────────────────────── RENDER ─────────────────────────────── */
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

        {/* Welcome banner */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">Welcome back, {profile?.full_name || 'Golfer'}!</h1>
          <p className="text-primary-100 text-sm">Track scores · enter draws · support your charity</p>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Subscription', value: subStatus,                 icon: CheckCircle, color: subStatus === 'active' ? 'text-green-600' : 'text-red-500' },
            { label: 'Scores',       value: `${scores.length}/5`,      icon: TrendingUp,  color: 'text-blue-600' },
            { label: 'Charity %',    value: `${userContribution?.percentage || 0}%`, icon: Heart, color: 'text-red-500' },
            { label: 'Total Won',    value: `£${totalWon.toFixed(2)}`, icon: Trophy,      color: 'text-amber-600' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <s.icon size={20} className={s.color} />
                <span className="text-xs text-gray-400 uppercase tracking-wide">{s.label}</span>
              </div>
              <div className="text-xl font-bold text-gray-900 capitalize">{s.value}</div>
            </motion.div>
          ))}
        </div>

        {/* ═══ Main grid ═══ */}
        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Golf Scores (2/3) ── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }} className="lg:col-span-2 card">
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

            {/* Add score inline form */}
            <AnimatePresence>
              {showAddScore && (
                <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} onSubmit={handleAddScore} className="overflow-hidden mb-4">
                  <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 flex flex-wrap gap-3 items-end">
                    <div className="flex-1 min-w-28">
                      <label className="label text-xs">Score (1–45)</label>
                      <input type="number" min="1" max="45" value={newScore}
                        onChange={e => setNewScore(e.target.value)}
                        className="input-field py-2" placeholder="e.g. 36" required />
                    </div>
                    <div className="flex-1 min-w-40">
                      <label className="label text-xs">Date Played</label>
                      <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)}
                        max={format(new Date(), 'yyyy-MM-dd')} className="input-field py-2" required />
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
                  <p className="text-xs text-gray-400 mt-1 px-1">One per date · Latest 5 kept · Oldest auto-replaced</p>
                </motion.form>
              )}
            </AnimatePresence>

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
                      <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={handleSaveEdit}
                        className="flex flex-wrap gap-2 items-center bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <input type="number" min="1" max="45" value={editingScore.score}
                          onChange={e => setEditingScore(s => ({ ...s, score: e.target.value }))}
                          className="input-field w-24 py-1.5 text-sm" />
                        <input type="date" value={editingScore.date}
                          onChange={e => setEditingScore(s => ({ ...s, date: e.target.value }))}
                          max={format(new Date(), 'yyyy-MM-dd')} className="input-field flex-1 py-1.5 text-sm" />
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

          {/* ── Sidebar ── */}
          <div className="space-y-4">

            {/* Subscription */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Calendar size={18} /> Subscription
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Plan</span>
                  <span className="font-semibold capitalize">{subscription?.plan_type || '—'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Status</span>
                  <span className={`font-semibold capitalize ${subStatus === 'active' ? 'text-green-600' : 'text-red-500'}`}>{subStatus}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Renews</span>
                  <span className="font-semibold">{nextBilling}</span></div>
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
                    <img src={userContribution.charity.image_url} alt="" className="w-full h-24 object-cover rounded-lg mb-2" />
                  )}
                  <div className="font-semibold text-gray-900 text-sm">{userContribution.charity.name}</div>
                  <div className="text-primary-600 font-bold text-xl mt-1">{userContribution.percentage}%</div>
                  <div className="text-xs text-gray-400 mb-3">of your subscription</div>
                  <button onClick={() => setShowCharityModal(true)} className="w-full btn-secondary text-xs py-2">Change Charity</button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-gray-400 text-sm mb-3">No charity selected</p>
                  <button onClick={() => setShowCharityModal(true)} className="btn-primary w-full text-sm">Select Charity</button>
                </div>
              )}
            </motion.div>

            {/* ── Messages from Admin ── */}
            {winnerMessages.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}
                className="card border-l-4 border-l-blue-400">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="text-lg">📬</span> Messages from Digital Heroes
                  {winnerMessages.filter(m => !m.read_by_user).length > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {winnerMessages.filter(m => !m.read_by_user).length} new
                    </span>
                  )}
                </h3>
                <div className="space-y-4">
                  {winnerMessages.map(msg => {
                    // Find the winner this message is for
                    const relatedWinner = winnings.find(w => w.id === msg.winner_id)

                    return (
                      <div key={msg.id}
                        className={`rounded-xl border p-4 transition-all ${
                          !msg.read_by_user ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-gray-50'
                        }`}>
                        {/* Message header */}
                        <div
                          className="flex items-start justify-between gap-3 mb-2 cursor-pointer"
                          onClick={() => !msg.read_by_user && markMessageRead(msg.id)}
                        >
                          <div className="flex items-center gap-2">
                            {!msg.read_by_user && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />
                            )}
                            <span className="font-bold text-gray-900 text-sm">{msg.subject}</span>
                          </div>
                          <span className="text-xs text-gray-400 flex-shrink-0">
                            {format(new Date(msg.created_at), 'MMM d, yyyy')}
                          </span>
                        </div>

                        {/* Message body */}
                        <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed mb-3">
                          {msg.message}
                        </pre>

                        {!msg.read_by_user && (
                          <div
                            className="text-xs text-blue-500 mb-2 cursor-pointer"
                            onClick={() => markMessageRead(msg.id)}
                          >
                            Click to mark as read
                          </div>
                        )}

                        {/* Payment details form — show if message is about payment */}
                        {relatedWinner &&
                         relatedWinner.verification_status === 'approved' &&
                         relatedWinner.payment_status === 'pending' && (
                          <PaymentDetailsForm
                            winnerId={relatedWinner.id}
                            messageId={msg.id}
                            onSubmitted={() => {
                              markMessageRead(msg.id)
                              showToast('✅ Payment details submitted! Admin will process within 3–5 days.')
                            }}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* Winnings summary */}
            {winnings.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                className="card bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Award size={18} className="text-amber-600" /> My Winnings
                </h3>
                <div className="text-3xl font-bold text-amber-700 mb-1">£{totalWon.toFixed(2)}</div>
                <div className="text-xs text-gray-600 mb-2">{winnings.length} prize{winnings.length !== 1 ? 's' : ''} won</div>
                <div className="space-y-1">
                  {winnings.slice(0, 3).map(w => (
                    <div key={w.id} className="flex justify-between text-xs">
                      <span className="text-gray-600">{w.match_type}</span>
                      <span className={`font-semibold px-2 py-0.5 rounded-full ${verBadge(w.verification_status)}`}>
                        {w.verification_status}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* ═══ UPCOMING DRAWS ═══ */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Zap size={22} className="text-amber-500" /> Upcoming Draws
              {upcomingDraws.length > 0 && (
                <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  {upcomingDraws.length}
                </span>
              )}
            </h2>
            <button
              onClick={async () => { await loadDraws(); await loadDrawsEntered() }}
              className="text-sm text-primary-600 hover:underline flex items-center gap-1"
            >
              ↻ Refresh
            </button>
          </div>

          {upcomingDraws.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <Calendar size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No upcoming draws scheduled yet.</p>
              <p className="text-xs mt-1">The admin will create new draws soon — check back later!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingDraws.map(draw => {
                const entered = isEntered(draw.id)
                const entry   = getEntry(draw.id)
                const canEnter = scores.length >= 5 && !entered

                return (
                  <div key={draw.id}
                    className={`rounded-2xl border-2 p-5 transition-all ${entered ? 'border-green-300 bg-green-50' : 'border-primary-200 bg-primary-50'}`}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex-1">
                        {/* Header */}
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <h3 className="text-lg font-bold text-gray-900">
                            {format(new Date(draw.draw_date), 'MMMM d, yyyy')}
                          </h3>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            draw.status === 'simulated' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {draw.status === 'simulated' ? '🔵 Simulated' : '⏳ Upcoming'}
                          </span>
                          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full capitalize">
                            {draw.draw_type}
                          </span>
                          {draw.rollover_amount > 0 && (
                            <span className="text-xs bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                              🔄 Rollover £{parseFloat(draw.rollover_amount).toFixed(2)}
                            </span>
                          )}
                        </div>

                        {/* Prize info */}
                        <div className="grid grid-cols-3 gap-3 mb-3">
                          {[
                            { label: 'Total Pool', value: `£${parseFloat(draw.total_prize_pool || 0).toFixed(2)}`, color: 'text-amber-700' },
                            { label: 'Jackpot (5-match)', value: `£${parseFloat(draw.jackpot_amount || draw.total_prize_pool * 0.40 || 0).toFixed(2)}`, color: 'text-primary-600' },
                            { label: 'Subscribers', value: draw.active_subscribers_count, color: 'text-gray-700' },
                          ].map(item => (
                            <div key={item.label} className="bg-white rounded-xl p-3 text-center shadow-sm">
                              <div className={`text-lg font-bold ${item.color}`}>{item.value}</div>
                              <div className="text-xs text-gray-400 mt-0.5">{item.label}</div>
                            </div>
                          ))}
                        </div>

                        {/* Prize breakdown */}
                        <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                          <span className="bg-white px-2 py-1 rounded-lg">5-match: £{(draw.total_prize_pool * 0.40).toFixed(2)}</span>
                          <span className="bg-white px-2 py-1 rounded-lg">4-match: £{(draw.total_prize_pool * 0.35).toFixed(2)}</span>
                          <span className="bg-white px-2 py-1 rounded-lg">3-match: £{(draw.total_prize_pool * 0.25).toFixed(2)}</span>
                        </div>

                        {/* User's entry numbers */}
                        {entered && entry?.entry_numbers && (
                          <div className="mt-3 p-3 bg-green-100 rounded-xl">
                            <div className="text-xs font-semibold text-green-700 mb-2">
                              Your Entry Numbers (snapshot at time of entry):
                            </div>
                            <div className="text-xs text-green-600 mb-2">
                              ⚠️ These are locked in — editing your scores now won't change this entry
                            </div>
                            <div className="flex gap-1 flex-wrap">
                              {entry.entry_numbers?.map((n, i) => (
                                <span key={i} className="w-8 h-8 bg-green-200 text-green-800 rounded-full flex items-center justify-center text-xs font-bold">
                                  {n}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Enter / Entered button */}
                      <div className="flex flex-col items-end gap-2">
                        {entered ? (
                          <div className="flex flex-col items-end gap-1">
                            <span className="inline-flex items-center gap-1.5 bg-green-600 text-white px-4 py-2 rounded-xl font-semibold text-sm">
                              <CheckCircle size={16} /> Entered!
                            </span>
                            <span className="text-xs text-green-600">Good luck! 🍀</span>
                          </div>
                        ) : scores.length < 5 ? (
                          <div className="text-right">
                            <span className="inline-flex items-center gap-1.5 bg-gray-200 text-gray-500 px-4 py-2 rounded-xl font-semibold text-sm cursor-not-allowed">
                              Need 5 Scores
                            </span>
                            <div className="text-xs text-amber-600 mt-1">
                              Add {5 - scores.length} more score{5 - scores.length !== 1 ? 's' : ''}
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => enterDraw(draw.id)}
                            disabled={enteringDraw === draw.id}
                            className="btn-primary flex items-center gap-2 py-2.5 px-5 disabled:opacity-60"
                          >
                            {enteringDraw === draw.id
                              ? <><LoadingSpinner size="sm" /> Entering...</>
                              : <><Trophy size={16} /> Enter Draw</>}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </motion.div>

        {/* ═══ PAST DRAWS / RESULTS ═══ */}
        {pastDraws.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Trophy size={22} className="text-gray-400" /> Past Draw Results
            </h2>

            <div className="space-y-3">
              {pastDraws.map(draw => {
                const entry   = getEntry(draw.id)
                const win     = getWin(draw.id)
                const isOpen  = expandedDraw === draw.id

                return (
                  <div key={draw.id}
                    className={`rounded-xl border-2 overflow-hidden transition-all ${win ? 'border-amber-300' : 'border-gray-200'}`}>
                    {/* Row header */}
                    <div
                      className={`flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors ${win ? 'bg-amber-50' : 'bg-white'}`}
                      onClick={() => setExpandedDraw(isOpen ? null : draw.id)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-900">
                          {format(new Date(draw.draw_date), 'MMM d, yyyy')}
                        </span>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">
                          Published
                        </span>
                        {win && (
                          <span className="text-xs bg-amber-400 text-white px-2 py-0.5 rounded-full font-bold">
                            🏆 {win.match_type} — £{parseFloat(win.prize_amount).toFixed(2)}
                          </span>
                        )}
                        {entry && !win && (
                          <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-semibold">
                            ✓ Entered · No match this time
                          </span>
                        )}
                        {!entry && (
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                            ⛔ Not enrolled
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-500 hidden sm:block">
                          Pool: £{parseFloat(draw.total_prize_pool || 0).toFixed(2)}
                        </span>
                        {isOpen ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                      </div>
                    </div>

                    {/* Expanded details */}
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t bg-gray-50">
                          <div className="p-4 space-y-4">

                            {/* Draw info */}
                            <div className="grid grid-cols-3 gap-3">
                              {[
                                { label: 'Prize Pool', value: `£${parseFloat(draw.total_prize_pool || 0).toFixed(2)}`, color: 'text-amber-700' },
                                { label: 'Jackpot', value: `£${parseFloat(draw.jackpot_amount || draw.total_prize_pool * 0.40 || 0).toFixed(2)}`, color: 'text-primary-600' },
                                { label: 'Type', value: draw.draw_type, color: 'text-gray-700' },
                              ].map(item => (
                                <div key={item.label} className="bg-white rounded-xl p-3 text-center shadow-sm">
                                  <div className={`text-base font-bold ${item.color} capitalize`}>{item.value}</div>
                                  <div className="text-xs text-gray-400 mt-0.5">{item.label}</div>
                                </div>
                              ))}
                            </div>

                            {/* Winning numbers — always shown */}
                            <div>
                              <div className="text-xs font-semibold text-gray-600 mb-2">Winning Numbers:</div>
                              <div className="flex gap-2 flex-wrap">
                                {draw.winning_numbers?.map((n, i) => (
                                  <span key={i}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm ${
                                      entry?.entry_numbers?.includes(n)
                                        ? 'bg-amber-400 text-white ring-2 ring-amber-500'
                                        : 'bg-primary-100 text-primary-700'
                                    }`}>
                                    {n}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Not enrolled message */}
                            {!entry && (
                              <div className="bg-gray-100 border border-gray-200 rounded-xl p-4 text-center">
                                <div className="text-gray-500 font-semibold mb-1">⛔ You weren't enrolled in this draw</div>
                                <p className="text-xs text-gray-400">
                                  You need 5 scores entered <strong>before</strong> a draw to participate.
                                  Make sure to enter upcoming draws on time!
                                </p>
                              </div>
                            )}

                            {/* Entered but no match */}
                            {entry && !win && (
                              <>
                                <div>
                                  <div className="text-xs font-semibold text-gray-600 mb-1">Your Entry Numbers (at time of draw):</div>
                                  <div className="text-xs text-gray-500 mb-2 bg-gray-100 rounded-lg px-2 py-1">
                                    📌 These were your scores when you entered — they may differ from your current scores
                                  </div>
                                  <div className="flex gap-2 flex-wrap">
                                    {entry.entry_numbers?.map((n, i) => (
                                      <span key={i}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                                          draw.winning_numbers?.includes(n)
                                            ? 'bg-amber-400 text-white ring-2 ring-amber-500 shadow-md'
                                            : 'bg-gray-200 text-gray-600'
                                        }`}>
                                        {n}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                {(() => {
                                  const matchCount = entry.entry_numbers?.filter(n => draw.winning_numbers?.includes(n)).length || 0
                                  if (matchCount >= 3) {
                                    return (
                                      <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-center">
                                        <p className="text-amber-700 text-sm font-bold">
                                          🏆 You matched {matchCount} numbers — you should be a winner!
                                        </p>
                                        <p className="text-xs text-amber-600 mt-1">
                                          The admin needs to re-publish this draw to detect your win. Contact admin.
                                        </p>
                                      </div>
                                    )
                                  }
                                  return (
                                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
                                      <p className="text-blue-700 text-sm font-semibold">No match this time — better luck next draw! 🍀</p>
                                      <p className="text-xs text-blue-500 mt-1">
                                        You matched {matchCount} of 5 numbers
                                      </p>
                                    </div>
                                  )
                                })()}
                              </>
                            )}

                            {/* Win details */}
                            {win && (
                              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                                <div className="font-bold text-amber-800 mb-1 text-lg">🏆 You won the {win.match_type}!</div>
                                <div className="text-3xl font-bold text-amber-700 mb-3">
                                  £{parseFloat(win.prize_amount).toFixed(2)}
                                </div>

                                {/* Your matched numbers */}
                                {entry?.entry_numbers && (
                                  <div className="mb-3">
                                    <div className="text-xs font-semibold text-amber-700 mb-1">Your Entry Numbers (at time of draw):</div>
                                    <div className="text-xs text-amber-600 mb-2 bg-amber-100 rounded-lg px-2 py-1">
                                      📌 These were your scores when you entered — they may differ from your current scores
                                    </div>
                                    <div className="flex gap-2 flex-wrap">
                                      {entry.entry_numbers.map((n, i) => (
                                        <span key={i}
                                          className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                                            draw.winning_numbers?.includes(n)
                                              ? 'bg-amber-400 text-white ring-2 ring-amber-600'
                                              : 'bg-white text-gray-500 border border-gray-300'
                                          }`}>
                                          {n}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Status badges */}
                                <div className="flex gap-2 flex-wrap mb-3">
                                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${verBadge(win.verification_status)}`}>
                                    {win.verification_status === 'approved' ? '✓ Verified' :
                                     win.verification_status === 'rejected' ? '✗ Rejected' : '⏳ Pending verification'}
                                  </span>
                                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                    win.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                                  }`}>
                                    {win.payment_status === 'paid' ? '💷 Payment Received' : '⏳ Payment pending'}
                                  </span>
                                </div>

                                {/* ── PAYMENT RECEIVED DETAILS ── */}
                                {win.payment_status === 'paid' && (
                                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-3">
                                    <div className="flex items-center gap-2 mb-3">
                                      <CheckCircle size={20} className="text-green-600" />
                                      <span className="font-bold text-green-800 text-base">Payment Completed 🎉</span>
                                    </div>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between border-b border-green-100 pb-1">
                                        <span className="text-gray-600">Prize Amount</span>
                                        <span className="font-bold text-green-700 text-base">£{parseFloat(win.prize_amount).toFixed(2)}</span>
                                      </div>
                                      <div className="flex justify-between border-b border-green-100 pb-1">
                                        <span className="text-gray-600">Match Type</span>
                                        <span className="font-semibold capitalize">{win.match_type}</span>
                                      </div>
                                      {win.payment_date && (
                                        <div className="flex justify-between border-b border-green-100 pb-1">
                                          <span className="text-gray-600">Payment Date</span>
                                          <span className="font-semibold">{format(new Date(win.payment_date), 'MMM d, yyyy')}</span>
                                        </div>
                                      )}
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Draw Date</span>
                                        <span className="font-semibold">
                                          {win.draw?.draw_date ? format(new Date(win.draw.draw_date), 'MMM d, yyyy') : '—'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* ── CHARITY CONTRIBUTION BREAKDOWN ── */}
                                {userContribution?.charity && (
                                  <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 mb-3">
                                    <div className="flex items-center gap-2 mb-2">
                                      <Heart size={15} className="text-primary-600" />
                                      <span className="font-semibold text-primary-800 text-xs">Your Charity Contribution (from subscription)</span>
                                    </div>
                                    <div className="space-y-1 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Charity</span>
                                        <span className="font-semibold text-gray-800">{userContribution.charity.name}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Your contribution rate</span>
                                        <span className="font-semibold text-primary-600">{userContribution.percentage}%</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Monthly amount</span>
                                        <span className="font-semibold text-primary-600">
                                          £{((subscription?.plan_type === 'yearly' ? 100/12 : 10) * userContribution.percentage / 100).toFixed(2)}/mo
                                        </span>
                                      </div>
                                      <p className="text-gray-400 mt-1">
                                        ℹ️ {userContribution.percentage}% of your subscription fee goes directly to {userContribution.charity.name} every month. This is independent of draw participation.
                                      </p>
                                    </div>
                                  </div>
                                )}

                                {/* Proof upload */}
                                {win.verification_status === 'pending' && !win.proof_image_url && (
                                  <div>
                                    <p className="text-xs text-amber-700 mb-2 font-semibold">
                                      📸 Upload a screenshot of your scores to verify your win:
                                    </p>
                                    <label className="flex items-center gap-2 cursor-pointer bg-white border-2 border-dashed border-amber-300 rounded-lg p-3 hover:border-amber-500 transition-colors">
                                      <Upload size={16} className="text-amber-500" />
                                      <span className="text-xs text-gray-600">Click to upload proof (JPG/PNG, max 5MB)</span>
                                      <input type="file" accept="image/*" className="hidden"
                                        onChange={e => handleProofUpload(win.id, e.target.files[0])} />
                                    </label>
                                  </div>
                                )}
                                {win.proof_image_url && win.verification_status === 'pending' && (
                                  <div className="text-xs text-green-600 flex items-center gap-1 mt-2">
                                    <CheckCircle size={12} /> Proof submitted — awaiting admin review
                                  </div>
                                )}
                                {win.verification_status === 'rejected' && (
                                  <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <p className="text-xs text-red-700 font-semibold">✗ Verification rejected by admin</p>
                                    <p className="text-xs text-red-500 mt-1">Please contact support if you believe this is an error.</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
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
