import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Award, CheckCircle, XCircle, DollarSign,
  Search, Eye, RefreshCw, ExternalLink, ImageOff
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function AdminWinners() {
  const [winners, setWinners]           = useState([])
  const [loading, setLoading]           = useState(true)
  const [filterVerification, setFilterVerification] = useState('all')
  const [filterPayment, setFilterPayment]           = useState('all')
  const [filterMatch, setFilterMatch]               = useState('all')
  const [searchTerm, setSearchTerm]     = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [proofModal, setProofModal]     = useState(null) // { url, name }
  const [toast, setToast]               = useState(null)

  useEffect(() => { loadWinners() }, [])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadWinners = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('winners')
        .select(`
          *,
          user:profiles(id, full_name, email),
          draw:draws(draw_date, winning_numbers, total_prize_pool)
        `)
        .order('created_at', { ascending: false })
      if (error) throw error
      setWinners(data || [])
    } catch {
      showToast('Failed to load winners', 'error')
    } finally {
      setLoading(false)
    }
  }

  const verifyWinner = async (id, approved) => {
    setProcessingId(id)
    try {
      const { error } = await supabase
        .from('winners')
        .update({ verification_status: approved ? 'approved' : 'rejected' })
        .eq('id', id)
      if (error) throw error
      showToast(approved ? '✅ Winner approved!' : '❌ Winner rejected')
      await loadWinners()
    } catch {
      showToast('Action failed', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  const markPaid = async (id) => {
    setProcessingId(id)
    try {
      const { error } = await supabase
        .from('winners')
        .update({ payment_status: 'paid', payment_date: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
      showToast('💷 Payment marked as completed!')
      await loadWinners()
    } catch {
      showToast('Action failed', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  // Check if proof URL is a real URL (not placeholder)
  const isRealProofUrl = (url) => url && url.startsWith('http')

  const filtered = winners.filter(w => {
    const matchSearch =
      w.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchV = filterVerification === 'all' || w.verification_status === filterVerification
    const matchP = filterPayment === 'all' || w.payment_status === filterPayment
    const matchT = filterMatch === 'all' || w.match_type === filterMatch
    return matchSearch && matchV && matchP && matchT
  })

  const stats = {
    total: winners.length,
    pending: winners.filter(w => w.verification_status === 'pending').length,
    approved: winners.filter(w => w.verification_status === 'approved').length,
    pendingPayment: winners.filter(w => w.payment_status === 'pending' && w.verification_status === 'approved').length,
    totalPrize: winners.reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0),
  }

  const verColors = {
    pending:  'bg-amber-100 text-amber-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-600',
  }
  const matchColors = {
    '5-match': 'bg-purple-100 text-purple-700',
    '4-match': 'bg-primary-100 text-primary-700',
    '3-match': 'bg-gray-100 text-gray-600',
  }

  return (
    <AdminLayout>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-white font-semibold text-sm ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Proof image modal ── */}
      <AnimatePresence>
        {proofModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
            onClick={() => setProofModal(null)}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between p-4 border-b">
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Winner Proof</h3>
                  {proofModal.name && (
                    <p className="text-sm text-gray-500">{proofModal.name}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {isRealProofUrl(proofModal.url) && (
                    <a href={proofModal.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm text-primary-600 hover:underline px-3 py-1.5 bg-primary-50 rounded-lg">
                      <ExternalLink size={14} /> Open Full Size
                    </a>
                  )}
                  <button onClick={() => setProofModal(null)}
                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700">
                    <XCircle size={20} />
                  </button>
                </div>
              </div>

              {/* Image */}
              <div className="p-4 bg-gray-50 min-h-64 flex items-center justify-center">
                {isRealProofUrl(proofModal.url) ? (
                  <>
                    <img
                      src={proofModal.url}
                      alt="Winner proof"
                      className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-md"
                      onError={(e) => {
                        e.target.style.display = 'none'
                        document.getElementById('proof-fallback').style.display = 'flex'
                      }}
                    />
                    <div id="proof-fallback" className="hidden flex-col items-center text-gray-400 py-12">
                      <ImageOff size={48} className="mb-3 opacity-40" />
                      <p className="font-semibold">Failed to load image</p>
                      <a href={proofModal.url} target="_blank" rel="noopener noreferrer"
                        className="text-sm text-primary-600 hover:underline mt-2">
                        Try opening directly →
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-gray-400 py-12">
                    <ImageOff size={48} className="mb-3 opacity-40" />
                    <p className="font-semibold text-gray-600">Placeholder — not a real image</p>
                    <p className="text-sm mt-2 text-gray-400 max-w-sm text-center">
                      This proof was uploaded before Storage was set up. The user needs to re-upload their proof.
                    </p>
                    <div className="mt-3 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700 max-w-xs text-center">
                      Ask the user to upload their proof screenshot again from their dashboard.
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Award size={30} className="text-green-500" /> Winners Management
            </h1>
            <p className="text-gray-500 mt-1">Verify submissions and manage prize payouts</p>
          </div>
          <button onClick={loadWinners} className="btn-secondary text-sm flex items-center gap-1">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Winners',      value: stats.total,                          color: 'text-gray-700' },
            { label: 'Pending Review',     value: stats.pending,                        color: 'text-amber-600' },
            { label: 'Awaiting Payment',   value: stats.pendingPayment,                 color: 'text-blue-600' },
            { label: 'Total Prize Amount', value: `£${stats.totalPrize.toFixed(2)}`,    color: 'text-primary-600' },
          ].map(s => (
            <div key={s.label} className="card text-center p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="card p-4 grid md:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Search by name/email..."
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="input-field pl-9 py-2 text-sm" />
          </div>
          <select value={filterVerification} onChange={e => setFilterVerification(e.target.value)}
            className="input-field py-2 text-sm">
            <option value="all">All Verification</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)}
            className="input-field py-2 text-sm">
            <option value="all">All Payment</option>
            <option value="pending">Payment Pending</option>
            <option value="paid">Paid</option>
          </select>
          <select value={filterMatch} onChange={e => setFilterMatch(e.target.value)}
            className="input-field py-2 text-sm">
            <option value="all">All Match Types</option>
            <option value="5-match">5-Number Match</option>
            <option value="4-match">4-Number Match</option>
            <option value="3-match">3-Number Match</option>
          </select>
        </div>

        {/* Winners list */}
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <Award size={40} className="mx-auto mb-3 opacity-30" />
            <p>No winners found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((winner, i) => (
              <motion.div key={winner.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="card p-4">
                <div className="flex flex-wrap items-start gap-4">

                  {/* Left — user + draw info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-bold text-gray-900">{winner.user?.full_name || '—'}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${matchColors[winner.match_type]}`}>
                        {winner.match_type}
                      </span>
                      <span className="text-lg font-bold text-primary-600">
                        £{parseFloat(winner.prize_amount).toFixed(2)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500">{winner.user?.email}</div>
                    {winner.draw?.draw_date && (
                      <div className="text-xs text-gray-400 mt-1">
                        Draw: {format(new Date(winner.draw.draw_date), 'MMMM d, yyyy')}
                      </div>
                    )}
                    {winner.matched_numbers?.length > 0 && (
                      <div className="flex items-center gap-1 mt-2 flex-wrap">
                        <span className="text-xs text-gray-500 font-semibold">Matched:</span>
                        {winner.matched_numbers.map((n, j) => (
                          <span key={j} className="w-7 h-7 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center text-xs font-bold">
                            {n}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right — status + actions */}
                  <div className="flex flex-col gap-2 items-end">
                    {/* Status badges */}
                    <div className="flex gap-2 flex-wrap justify-end">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${verColors[winner.verification_status]}`}>
                        {winner.verification_status}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        winner.payment_status === 'paid' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {winner.payment_status}
                      </span>
                    </div>

                    {/* Proof button */}
                    {winner.proof_image_url ? (
                      <button
                        onClick={() => setProofModal({ url: winner.proof_image_url, name: winner.user?.full_name })}
                        className="flex items-center gap-1 text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                      >
                        <Eye size={13} /> View Proof
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No proof uploaded</span>
                    )}

                    {/* Verification actions */}
                    {winner.verification_status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => verifyWinner(winner.id, true)}
                          disabled={processingId === winner.id}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg text-xs font-semibold transition-colors">
                          {processingId === winner.id ? <LoadingSpinner size="sm" /> : <CheckCircle size={14} />}
                          Approve
                        </button>
                        <button onClick={() => verifyWinner(winner.id, false)}
                          disabled={processingId === winner.id}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg text-xs font-semibold transition-colors">
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    )}

                    {/* Payment action */}
                    {winner.verification_status === 'approved' && winner.payment_status === 'pending' && (
                      <button onClick={() => markPaid(winner.id)}
                        disabled={processingId === winner.id}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg text-xs font-semibold transition-colors">
                        {processingId === winner.id ? <LoadingSpinner size="sm" /> : <DollarSign size={14} />}
                        Mark as Paid
                      </button>
                    )}

                    {winner.payment_date && (
                      <div className="text-xs text-gray-400">
                        Paid {format(new Date(winner.payment_date), 'MMM d, yyyy')}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
