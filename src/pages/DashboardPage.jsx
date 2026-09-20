import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy, Heart, TrendingUp, Calendar, Award,
  Plus, Edit2, Trash2, Save, X, Upload,
  CheckCircle, Clock, AlertCircle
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

  const [loading, setLoading] = useState(true)
  const [showCharityModal, setShowCharityModal] = useState(false)
  const [winnings, setWinnings] = useState([])
  const [drawsEntered, setDrawsEntered] = useState([])
  const [toast, setToast] = useState(null)

  // Score form
  const [showAddScore, setShowAddScore] = useState(false)
  const [newScore, setNewScore] = useState('')
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [editingScore, setEditingScore] = useState(null) // { id, score, date }
  const [scoreLoading, setScoreLoading] = useState(false)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    if (user) loadAll()
  }, [user])

  const loadAll = async () => {
    try {
      await Promise.all([
        loadScores(user.id),
        loadUserContribution(user.id),
        loadWinnings(),
        loadDrawsEntered(),
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadWinnings = async () => {
    const { data } = await supabase
      .from('winners')
      .select('*, draw:draws(draw_date, winning_numbers)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setWinnings(data || [])
  }

  const loadDrawsEntered = async () => {
    const { data } = await supabase
      .from('draw_entries')
      .select('*, draw:draws(draw_date, status, total_prize_pool)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
    setDrawsEntered(data || [])
  }

  // ── Score actions ──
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

  // ── Proof upload ──
  const handleProofUpload = async (winnerId, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showToast('File must be under 5MB', 'error'); return }
    try {
      // In production: upload to Supabase Storage
      // For now store a placeholder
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

  const subStatus = subscription?.status || 'inactive'
  const nextBilling = subscription?.current_period_end
    ? format(new Date(subscription.current_period_end), 'MMM dd, yyyy')
    : '—'

  const totalWon = winnings.reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0)
  const pendingWon = winnings.filter(w => w.payment_status === 'pending' && w.verification_status === 'approved')
    .reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0)

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64"><LoadingSpinner size="lg" /></div>
      </DashboardLayout>
    )
  }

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
            { label: 'Subscription', value: subStatus, icon: CheckCircle, color: subStatus === 'active' ? 'text-green-600' : 'text-red-500' },
            { label: 'Scores Entered', value: `${scores.length}/5`, icon: TrendingUp, color: 'text-blue-600' },
            { label: 'Charity %', value: `${userContribution?.percentage || 0}%`, icon: Heart, color: 'text-red-500' },
            { label: 'Total Won', value: `£${totalWon.toFixed(2)}`, icon: Trophy, color: 'text-amber-600' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <s.icon size={20} className={s.color} />
                <span className="text-xs text-gray-400 uppercase">{s.label}</span>
              </div>
              <div className="text-xl font-bold text-gray-900 capitalize">{s.value}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── Golf Scores (2/3 wide) ── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="lg:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp size={22} className="text-primary-600" /> My Golf Scores
              </h2>
              {scores.length < 5 && !showAddScore && (
                <button onClick={() => setShowAddScore(true)} className="btn-primary flex items-center gap-1 py-2 px-4 text-sm">
                  <Plus size={16} /> Add Score
                </button>
              )}
            </div>

            {/* Add score form */}
            <AnimatePresence>
              {showAddScore && (
                <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddScore} className="overflow-hidden mb-4">
                  <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 flex flex-wrap gap-3 items-end">
                    <div className="flex-1 min-w-32">
                      <label className="label text-xs">Score (1–45)</label>
                      <input type="number" min="1" max="45" value={newScore}
                        onChange={e => setNewScore(e.target.value)}
                        className="input-field py-2" placeholder="e.g. 36" required />
                    </div>
                    <div className="flex-1 min-w-40">
                      <label className="label text-xs">Date Played</label>
                      <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)}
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
                  <p className="text-xs text-gray-500 mt-1 px-1">One score per date · Latest 5 kept · Oldest auto-replaced</p>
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
                        <input type="number" min="1" max="45"
                          value={editingScore.score}
                          onChange={e => setEditingScore(s => ({ ...s, score: e.target.value }))}
                          className="input-field w-24 py-1.5 text-sm" />
                        <input type="date"
                          value={editingScore.date}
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
                              {format(new Date(score.date), 'EEEE, MMMM d yyyy')}
                            </div>
                            <div className="text-xs text-gray-400">Stableford · Entry #{idx + 1}</div>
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

            {/* Next draw */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="card bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
              <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                <Trophy size={18} className="text-amber-600" /> Next Draw
              </h3>
              <div className="text-2xl font-bold text-gray-900">
                {format(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1), 'MMM d, yyyy')}
              </div>
              <div className="text-xs text-gray-500 mt-1 mb-3">Monthly draw date</div>
              <div className="text-xs text-gray-600">
                {scores.length < 5
                  ? `⚠️ Add ${5 - scores.length} more score${5 - scores.length !== 1 ? 's' : ''} to enter`
                  : '✅ You\'re entered in the next draw!'}
              </div>
            </motion.div>
          </div>
        </div>

        {/* ── Draws entered ── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar size={22} className="text-purple-500" /> Draw Participation
          </h2>
          {drawsEntered.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Calendar size={36} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">You haven't entered any draws yet. Make sure you have 5 scores!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {drawsEntered.map(entry => (
                <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl text-sm">
                  <div>
                    <div className="font-semibold text-gray-900">
                      {format(new Date(entry.draw?.draw_date || entry.created_at), 'MMMM yyyy')} Draw
                    </div>
                    <div className="text-xs text-gray-500">
                      Your numbers: {entry.entry_numbers?.join(' · ')}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                    entry.draw?.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {entry.draw?.status || 'upcoming'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* ── Winnings ── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Award size={22} className="text-amber-500" /> My Winnings
            </h2>
            {totalWon > 0 && (
              <div className="text-right">
                <div className="text-sm text-gray-500">Total Won</div>
                <div className="text-xl font-bold text-primary-600">£{totalWon.toFixed(2)}</div>
              </div>
            )}
          </div>

          {winnings.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Trophy size={36} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">No winnings yet — keep entering draws!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {winnings.map(w => (
                <div key={w.id} className="p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900">{w.match_type}</span>
                        <span className="text-lg font-bold text-primary-600">£{parseFloat(w.prize_amount).toFixed(2)}</span>
                      </div>
                      {w.draw?.draw_date && (
                        <div className="text-xs text-gray-500 mt-1">
                          Draw: {format(new Date(w.draw.draw_date), 'MMMM d, yyyy')}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1 items-end">
                      {/* Verification status */}
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        w.verification_status === 'approved' ? 'bg-green-100 text-green-700' :
                        w.verification_status === 'rejected' ? 'bg-red-100 text-red-600' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {w.verification_status === 'approved' ? '✓ Verified' :
                         w.verification_status === 'rejected' ? '✗ Rejected' : '⏳ Pending Review'}
                      </span>

                      {/* Payment status */}
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        w.payment_status === 'paid' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {w.payment_status === 'paid' ? '💷 Paid' : '⏳ Payment Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Upload proof if pending and no proof yet */}
                  {w.verification_status === 'pending' && !w.proof_image_url && (
                    <div className="mt-3 border-t pt-3">
                      <p className="text-xs text-gray-600 mb-2">
                        Upload a screenshot of your scores from your golf platform to verify your win.
                      </p>
                      <label className="flex items-center gap-2 cursor-pointer bg-white border-2 border-dashed border-gray-300 rounded-lg p-3 hover:border-primary-400 transition-colors">
                        <Upload size={16} className="text-gray-400" />
                        <span className="text-xs text-gray-600">Click to upload proof (JPG/PNG, max 5MB)</span>
                        <input type="file" accept="image/*" className="hidden"
                          onChange={e => handleProofUpload(w.id, e.target.files[0])} />
                      </label>
                    </div>
                  )}

                  {w.proof_image_url && w.verification_status === 'pending' && (
                    <div className="mt-2 text-xs text-green-600 flex items-center gap-1">
                      <CheckCircle size={12} /> Proof uploaded — awaiting admin review
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </motion.div>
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
