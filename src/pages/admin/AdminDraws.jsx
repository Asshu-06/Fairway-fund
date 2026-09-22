import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Trophy, Play, Eye, CheckCircle, Zap, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { generateRandomNumbers, generateAlgorithmicNumbers, countMatches, getMatchType, calculatePrizeAmount } from '@/lib/drawEngine'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function AdminDraws() {
  const [draws, setDraws]                 = useState([])
  const [loading, setLoading]             = useState(true)
  const [creating, setCreating]           = useState(false)
  const [simulating, setSimulating]       = useState(null)
  const [publishing, setPublishing]       = useState(null)
  const [expandedDraw, setExpandedDraw]   = useState(null)
  const [simulationResult, setSimulationResult] = useState(null)
  const [toast, setToast]                 = useState(null)
  const [activeSubCount, setActiveSubCount] = useState(0)
  const [drawType, setDrawType]           = useState('random')
  const [drawDate, setDrawDate]           = useState(new Date().toISOString().split('T')[0])

  useEffect(() => { loadAll() }, [])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadAll = async () => {
    setLoading(true)
    try {
      const [{ data: drawsData }, { count }] = await Promise.all([
        supabase.from('draws')
          .select('*, winners(id, match_type, prize_amount, verification_status)')
          .order('draw_date', { ascending: false }),
        supabase.from('subscriptions')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'active'),
      ])
      setDraws(drawsData || [])
      setActiveSubCount(count || 0)
    } catch {
      showToast('Failed to load draws', 'error')
    } finally {
      setLoading(false)
    }
  }

  /* ── Create draw ── */
  const createDraw = async () => {
    if (!drawDate) { showToast('Please select a draw date', 'error'); return }
    setCreating(true)
    try {
      const winningNumbers = drawType === 'algorithmic'
        ? await generateAlgorithmicNumbers()
        : generateRandomNumbers()

      const totalPrizePool = activeSubCount * 10 * 0.40

      const { data: prevDraw } = await supabase
        .from('draws').select('rollover_amount')
        .eq('status', 'published')
        .order('draw_date', { ascending: false })
        .limit(1).maybeSingle()

      const rolloverAmount = prevDraw?.rollover_amount || 0

      const { error } = await supabase.from('draws').insert({
        draw_date: drawDate,
        draw_type: drawType,
        status: 'pending',
        winning_numbers: winningNumbers,
        jackpot_amount: totalPrizePool * 0.40 + rolloverAmount,
        rollover_amount: rolloverAmount,
        total_prize_pool: totalPrizePool,
        active_subscribers_count: activeSubCount,
      })
      if (error) throw error
      showToast('✅ Draw created!')
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Failed to create draw', 'error')
    } finally {
      setCreating(false)
    }
  }

  /* ── Simulate draw ── */
  const simulateDraw = async (draw) => {
    setSimulating(draw.id)
    setSimulationResult(null)
    try {
      // Use existing draw_entries if any, else use current scores
      const { data: existingEntries } = await supabase
        .from('draw_entries').select('user_id, entry_numbers').eq('draw_id', draw.id)

      const { data: activeUsers } = await supabase
        .from('subscriptions').select('user_id').eq('status', 'active')

      const entryMap = {}
      for (const e of (existingEntries || [])) entryMap[e.user_id] = e.entry_numbers

      // Fill in current scores for users not yet entered
      for (const u of (activeUsers || [])) {
        if (!entryMap[u.user_id]) {
          const { data: scores } = await supabase
            .from('golf_scores').select('score').eq('user_id', u.user_id)
            .order('date', { ascending: false }).limit(5)
          if (scores?.length === 5) {
            entryMap[u.user_id] = scores.map(s => s.score).sort((a, b) => a - b)
          }
        }
      }

      const result = { '5-match': [], '4-match': [], '3-match': [] }
      for (const [uid, nums] of Object.entries(entryMap)) {
        const { count } = countMatches(nums, draw.winning_numbers)
        const mt = getMatchType(count)
        if (mt) result[mt].push(uid)
      }

      const prizeSummary = {}
      for (const [mt, winners] of Object.entries(result)) {
        const prize = calculatePrizeAmount(mt, draw.total_prize_pool, winners.length)
        prizeSummary[mt] = { count: winners.length, prizeEach: prize, total: prize * winners.length }
      }

      await supabase.from('draws').update({ status: 'simulated' }).eq('id', draw.id)
      setSimulationResult({ drawId: draw.id, prizeSummary })
      showToast('Simulation complete!')
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Simulation failed', 'error')
    } finally {
      setSimulating(null)
    }
  }

  /* ── Publish draw — uses entry snapshots ── */
  const publishDraw = async (draw) => {
    if (!confirm('Publish this draw? Winner records will be created. Cannot be undone.')) return
    setPublishing(draw.id)
    try {
      // Get existing draw_entries (user-submitted snapshots)
      const { data: existingEntries } = await supabase
        .from('draw_entries').select('user_id, entry_numbers').eq('draw_id', draw.id)

      const { data: activeUsers } = await supabase
        .from('subscriptions').select('user_id').eq('status', 'active')

      const enteredIds = new Set((existingEntries || []).map(e => e.user_id))
      const allEntries = [...(existingEntries || [])]

      // Create entries for active subscribers who haven't entered yet
      for (const u of (activeUsers || [])) {
        if (!enteredIds.has(u.user_id)) {
          const { data: scores } = await supabase
            .from('golf_scores').select('score').eq('user_id', u.user_id)
            .order('date', { ascending: false }).limit(5)
          if (scores?.length === 5) {
            const nums = scores.map(s => s.score).sort((a, b) => a - b)
            await supabase.from('draw_entries').upsert({
              draw_id: draw.id, user_id: u.user_id, entry_numbers: nums
            })
            allEntries.push({ user_id: u.user_id, entry_numbers: nums })
          }
        }
      }

      // Match against entry snapshot numbers
      const winnersByTier = { '5-match': [], '4-match': [], '3-match': [] }
      for (const entry of allEntries) {
        const { count, matchedNumbers } = countMatches(entry.entry_numbers, draw.winning_numbers)
        const mt = getMatchType(count)
        if (mt) winnersByTier[mt].push({ userId: entry.user_id, matchedNumbers })
      }

      let rolloverAmount = 0

      for (const [mt, winnerList] of Object.entries(winnersByTier)) {
        const prize = calculatePrizeAmount(mt, draw.total_prize_pool, winnerList.length)
        if (mt === '5-match' && winnerList.length === 0) {
          rolloverAmount = draw.total_prize_pool * 0.40
        } else {
          for (const w of winnerList) {
            // Avoid duplicates
            const { data: existing } = await supabase
              .from('winners').select('id')
              .eq('draw_id', draw.id).eq('user_id', w.userId).maybeSingle()
            if (!existing) {
              await supabase.from('winners').insert({
                draw_id: draw.id, user_id: w.userId,
                match_type: mt, matched_numbers: w.matchedNumbers,
                prize_amount: prize,
                verification_status: 'pending', payment_status: 'pending',
              })
            }
          }
        }
      }

      await supabase.from('draws').update({
        status: 'published',
        published_at: new Date().toISOString(),
        rollover_amount: rolloverAmount,
      }).eq('id', draw.id)

      const t5 = winnersByTier['5-match'].length
      const t4 = winnersByTier['4-match'].length
      const t3 = winnersByTier['3-match'].length
      showToast(`✅ Published! ${t5} jackpot, ${t4} 4-match, ${t3} 3-match winners.`)
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Publish failed', 'error')
    } finally {
      setPublishing(null)
    }
  }

  const statusColor = {
    pending:   'bg-gray-100 text-gray-600',
    simulated: 'bg-amber-100 text-amber-700',
    published: 'bg-green-100 text-green-700',
  }

  const prizePool = activeSubCount * 10 * 0.40

  return (
    <AdminLayout>
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-white font-semibold text-sm ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Trophy size={30} className="text-amber-500" /> Draw Management
          </h1>
          <p className="text-gray-500 mt-1">Configure, simulate and publish monthly prize draws</p>
        </div>

        {/* Live stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Active Subscribers', value: activeSubCount, color: 'text-blue-600' },
            { label: 'Prize Pool (40%)', value: `£${prizePool.toFixed(2)}`, color: 'text-amber-600' },
            { label: 'Jackpot (40%)', value: `£${(prizePool * 0.40).toFixed(2)}`, color: 'text-green-600' },
          ].map(s => (
            <div key={s.label} className="card text-center p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Create draw */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Zap size={20} className="text-amber-500" /> Create New Draw
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="label">Draw Type</label>
              <select value={drawType} onChange={e => setDrawType(e.target.value)} className="input-field">
                <option value="random">🎲 Random (Lottery-style)</option>
                <option value="algorithmic">📊 Algorithmic (Score-weighted)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                {drawType === 'random' ? 'Picks 5 random numbers (1–45)' : 'Weighted by user score frequency'}
              </p>
            </div>
            <div>
              <label className="label">Draw Date</label>
              <input type="date" value={drawDate} onChange={e => setDrawDate(e.target.value)} className="input-field" />
            </div>
            <div className="flex items-end">
              <button onClick={createDraw} disabled={creating}
                className="w-full btn-primary flex items-center justify-center gap-2">
                {creating ? <><LoadingSpinner size="sm" /> Creating...</> : <><Play size={18} /> Create Draw</>}
              </button>
            </div>
          </div>

          {/* Prize breakdown */}
          <div className="mt-4 p-4 bg-gray-50 rounded-xl">
            <div className="text-sm font-semibold text-gray-700 mb-2">
              Prize Pool: {activeSubCount} subscribers × £10 × 40% = £{prizePool.toFixed(2)}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { match: '5-Number Match', share: '40%', rollover: true,  amount: prizePool * 0.40 },
                { match: '4-Number Match', share: '35%', rollover: false, amount: prizePool * 0.35 },
                { match: '3-Number Match', share: '25%', rollover: false, amount: prizePool * 0.25 },
              ].map(t => (
                <div key={t.match} className="bg-white rounded-lg p-3 text-sm text-center shadow-sm">
                  <div className="font-bold text-gray-900">{t.match}</div>
                  <div className="text-2xl font-bold text-primary-600 my-1">£{t.amount.toFixed(2)}</div>
                  <div className="text-xs text-gray-500">{t.share} of pool</div>
                  {t.rollover && <div className="text-xs text-amber-600 font-semibold mt-1">🔄 Rolls over if unclaimed</div>}
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Draws list */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">All Draws ({draws.length})</h2>
            <button onClick={loadAll} className="text-sm text-primary-600 hover:underline flex items-center gap-1">
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
          ) : draws.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Trophy size={40} className="mx-auto mb-3 opacity-30" />
              <p>No draws yet. Create your first draw above.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {draws.map(draw => {
                const isExpanded = expandedDraw === draw.id
                const winnerCount = draw.winners?.length || 0
                return (
                  <div key={draw.id} className="border rounded-xl overflow-hidden">
                    <div className="flex items-center gap-4 p-4 bg-white">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-bold text-gray-900">
                            {format(new Date(draw.draw_date), 'MMMM d, yyyy')}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${statusColor[draw.status]}`}>
                            {draw.status}
                          </span>
                          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full capitalize">
                            {draw.draw_type}
                          </span>
                          {draw.rollover_amount > 0 && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">
                              🔄 Rollover £{parseFloat(draw.rollover_amount).toFixed(2)}
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          Pool: £{parseFloat(draw.total_prize_pool).toFixed(2)} · {draw.active_subscribers_count} subscribers · {winnerCount} winners
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {draw.winning_numbers?.map((n, i) => (
                            <span key={i} className="w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold">
                              {n}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {draw.status === 'pending' && (
                          <button onClick={() => simulateDraw(draw)} disabled={simulating === draw.id}
                            className="px-3 py-2 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 text-sm font-semibold flex items-center gap-1">
                            {simulating === draw.id ? <LoadingSpinner size="sm" /> : <Eye size={15} />}
                            Simulate
                          </button>
                        )}
                        {(draw.status === 'simulated' || draw.status === 'pending') && (
                          <button onClick={() => publishDraw(draw)} disabled={publishing === draw.id}
                            className="px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 text-sm font-semibold flex items-center gap-1">
                            {publishing === draw.id ? <LoadingSpinner size="sm" /> : <CheckCircle size={15} />}
                            Publish
                          </button>
                        )}
                        <button onClick={() => setExpandedDraw(isExpanded ? null : draw.id)}
                          className="p-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t bg-gray-50">
                          <div className="p-4">
                            {simulationResult?.drawId === draw.id ? (
                              <div>
                                <div className="font-semibold text-gray-800 mb-3">Simulation Preview</div>
                                <div className="grid grid-cols-3 gap-3">
                                  {Object.entries(simulationResult.prizeSummary).map(([mt, data]) => (
                                    <div key={mt} className="bg-white rounded-lg p-3 text-center shadow-sm">
                                      <div className="font-bold text-gray-900 text-sm">{mt}</div>
                                      <div className="text-xl font-bold text-primary-600">{data.count} winners</div>
                                      <div className="text-xs text-gray-500">£{data.prizeEach.toFixed(2)} each</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : draw.winners?.length > 0 ? (
                              <div>
                                <div className="font-semibold text-gray-800 mb-3">Winners ({draw.winners.length})</div>
                                <div className="space-y-2">
                                  {draw.winners.map(w => (
                                    <div key={w.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 text-sm">
                                      <span className="font-semibold">{w.match_type}</span>
                                      <span className="text-primary-600 font-bold">£{parseFloat(w.prize_amount).toFixed(2)}</span>
                                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                        w.verification_status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                                      }`}>
                                        {w.verification_status}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-400 text-center py-4">
                                {draw.status === 'published' ? 'No winners for this draw.' : 'Simulate or publish to see results.'}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
