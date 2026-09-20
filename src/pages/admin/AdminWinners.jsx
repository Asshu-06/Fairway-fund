import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Award, CheckCircle, XCircle, DollarSign, Search, Filter, Eye, RefreshCw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function AdminWinners() {
  const [winners, setWinners] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterVerification, setFilterVerification] = useState('all')
  const [filterPayment, setFilterPayment] = useState('all')
  const [filterMatch, setFilterMatch] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [selectedProof, setSelectedProof] = useState(null)
  const [toast, setToast] = useState(null)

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
    } catch (err) {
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
      showToast(approved ? 'Winner approved!' : 'Winner rejected')
      await loadWinners()
    } catch (err) {
      showToast(err.message || 'Action failed', 'error')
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
      showToast('Payment marked as completed!')
      await loadWinners()
    } catch (err) {
      showToast(err.message || 'Action failed', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  const filtered = winners.filter(w => {
    const matchSearch =
      w.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchVerification = filterVerification === 'all' || w.verification_status === filterVerification
    const matchPayment = filterPayment === 'all' || w.payment_status === filterPayment
    const matchType = filterMatch === 'all' || w.match_type === filterMatch
    return matchSearch && matchVerification && matchPayment && matchType
  })

  // Stats
  const stats = {
    total: winners.length,
    pending: winners.filter(w => w.verification_status === 'pending').length,
    approved: winners.filter(w => w.verification_status === 'approved').length,
    rejected: winners.filter(w => w.verification_status === 'rejected').length,
    pendingPayment: winners.filter(w => w.payment_status === 'pending' && w.verification_status === 'approved').length,
    paid: winners.filter(w => w.payment_status === 'paid').length,
    totalPrize: winners.reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0),
    paidAmount: winners.filter(w => w.payment_status === 'paid').reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0),
  }

  const verificationColors = {
    pending: 'bg-amber-100 text-amber-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-600',
  }
  const paymentColors = {
    pending: 'bg-gray-100 text-gray-600',
    paid: 'bg-blue-100 text-blue-700',
  }
  const matchColors = {
    '5-match': 'bg-purple-100 text-purple-700',
    '4-match': 'bg-primary-100 text-primary-700',
    '3-match': 'bg-gray-100 text-gray-600',
  }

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

      {/* Proof image modal */}
      <AnimatePresence>
        {selectedProof && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedProof(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-2xl p-4 max-w-lg w-full">
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold text-gray-900">Winner Proof</span>
                <button onClick={() => setSelectedProof(null)} className="p-1 hover:bg-gray-100 rounded"><XCircle size={20} /></button>
              </div>
              <img src={selectedProof} alt="proof" className="w-full rounded-lg" />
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

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Winners', value: stats.total, color: 'text-gray-700' },
            { label: 'Pending Review', value: stats.pending, color: 'text-amber-600' },
            { label: 'Awaiting Payment', value: stats.pendingPayment, color: 'text-blue-600' },
            { label: 'Total Prize Amount', value: `£${stats.totalPrize.toFixed(2)}`, color: 'text-primary-600' },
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
          <select value={filterVerification} onChange={e => setFilterVerification(e.target.value)} className="input-field py-2 text-sm">
            <option value="all">All Verification</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)} className="input-field py-2 text-sm">
            <option value="all">All Payment</option>
            <option value="pending">Payment Pending</option>
            <option value="paid">Paid</option>
          </select>
          <select value={filterMatch} onChange={e => setFilterMatch(e.target.value)} className="input-field py-2 text-sm">
            <option value="all">All Match Types</option>
            <option value="5-match">5-Number Match</option>
            <option value="4-match">4-Number Match</option>
            <option value="3-match">3-Number Match</option>
          </select>
        </div>

        {/* Winners table */}
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <Award size={40} className="mx-auto mb-3 opacity-30" />
            <p>No winners found matching your filters</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((winner, i) => (
              <motion.div key={winner.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="card p-4">
                <div className="flex flex-wrap items-start gap-4">
                  {/* User info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-bold text-gray-900">{winner.user?.full_name || '—'}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${matchColors[winner.match_type]}`}>
                        {winner.match_type}
                      </span>
                      <span className="text-lg font-bold text-primary-600">£{parseFloat(winner.prize_amount).toFixed(2)}</span>
                    </div>
                    <div className="text-sm text-gray-500">{winner.user?.email}</div>
                    {winner.draw?.draw_date && (
                      <div className="text-xs text-gray-400 mt-1">
                        Draw: {format(new Date(winner.draw.draw_date), 'MMMM d, yyyy')}
                      </div>
                    )}
                    {winner.matched_numbers?.length > 0 && (
                      <div className="flex gap-1 mt-2">
                        <span className="text-xs text-gray-500">Matched:</span>
                        {winner.matched_numbers.map((n, i) => (
                          <span key={i} className="w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold">
                            {n}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Status badges + actions */}
                  <div className="flex flex-col gap-2 items-end">
                    <div className="flex gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${verificationColors[winner.verification_status]}`}>
                        {winner.verification_status}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${paymentColors[winner.payment_status]}`}>
                        {winner.payment_status}
                      </span>
                    </div>

                    {/* Proof */}
                    {winner.proof_image_url && (
                      <button onClick={() => setSelectedProof(winner.proof_image_url)}
                        className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                        <Eye size={12} /> View Proof
                      </button>
                    )}

                    {/* Verification actions */}
                    {winner.verification_status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => verifyWinner(winner.id, true)} disabled={processingId === winner.id}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg text-xs font-semibold transition-colors">
                          {processingId === winner.id ? <LoadingSpinner size="sm" /> : <CheckCircle size={14} />}
                          Approve
                        </button>
                        <button onClick={() => verifyWinner(winner.id, false)} disabled={processingId === winner.id}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg text-xs font-semibold transition-colors">
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    )}

                    {/* Payment action */}
                    {winner.verification_status === 'approved' && winner.payment_status === 'pending' && (
                      <button onClick={() => markPaid(winner.id)} disabled={processingId === winner.id}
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
