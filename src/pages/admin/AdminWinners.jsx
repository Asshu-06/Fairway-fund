import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Award, CheckCircle, XCircle, DollarSign,
  Search, Eye, RefreshCw, ExternalLink, ImageOff,
  Heart, Calendar, MessageSquare
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import ContactWinnerModal from '@/components/ContactWinnerModal'
import { format } from 'date-fns'

export default function AdminWinners() {
  const [winners, setWinners]           = useState([])
  const [loading, setLoading]           = useState(true)
  const [filterVerification, setFilterVerification] = useState('all')
  const [filterPayment, setFilterPayment]           = useState('all')
  const [filterMatch, setFilterMatch]               = useState('all')
  const [searchTerm, setSearchTerm]     = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [proofModal, setProofModal]     = useState(null)
  const [contactWinner, setContactWinner] = useState(null) // winner object
  const [toast, setToast]               = useState(null)

  useEffect(() => { loadWinners() }, [])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadWinners = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('winners')
        .select(`
          *,
          user:profiles(id, full_name, email),
          draw:draws(draw_date, winning_numbers, total_prize_pool),
          payment_details(id, full_name, payment_method, bank_name, account_number, sort_code, account_name, upi_id, paypal_email, notes, submitted_at)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setWinners(data || [])
    } catch {
      // Fallback without payment_details join
      try {
        const { data } = await supabase
          .from('winners')
          .select(`*, user:profiles(id, full_name, email), draw:draws(draw_date, winning_numbers, total_prize_pool)`)
          .order('created_at', { ascending: false })
        setWinners(data || [])
      } catch { showToast('Failed to load winners', 'error') }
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
      showToast(approved ? '✅ Winner approved! Payment can now be processed.' : '❌ Winner rejected.')
      await loadWinners()
    } catch {
      showToast('Action failed', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  const markPaid = async (id) => {
    setProcessingId(id)
    const paymentDate = new Date().toISOString()
    try {
      const { error } = await supabase
        .from('winners')
        .update({
          payment_status: 'paid',
          payment_date: paymentDate
        })
        .eq('id', id)
      if (error) throw error
      showToast(`💷 Payment marked as completed on ${format(new Date(paymentDate), 'MMM d, yyyy')}!`)
      await loadWinners()
    } catch {
      showToast('Failed to mark as paid', 'error')
    } finally {
      setProcessingId(null)
    }
  }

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
    total:          winners.length,
    pending:        winners.filter(w => w.verification_status === 'pending').length,
    approved:       winners.filter(w => w.verification_status === 'approved').length,
    pendingPayment: winners.filter(w => w.payment_status === 'pending' && w.verification_status === 'approved').length,
    paid:           winners.filter(w => w.payment_status === 'paid').length,
    totalPrize:     winners.reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0),
    paidAmount:     winners.filter(w => w.payment_status === 'paid').reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0),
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

      {/* Proof modal */}
      <AnimatePresence>
        {proofModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
            onClick={() => setProofModal(null)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4 border-b">
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Winner Proof</h3>
                  {proofModal.name && <p className="text-sm text-gray-500">{proofModal.name}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {isRealProofUrl(proofModal.url) && (
                    <a href={proofModal.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm text-primary-600 hover:underline px-3 py-1.5 bg-primary-50 rounded-lg">
                      <ExternalLink size={14} /> Open Full Size
                    </a>
                  )}
                  <button onClick={() => setProofModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                    <XCircle size={20} className="text-gray-500" />
                  </button>
                </div>
              </div>
              <div className="p-4 bg-gray-50 min-h-64 flex items-center justify-center">
                {isRealProofUrl(proofModal.url) ? (
                  <img src={proofModal.url} alt="Winner proof"
                    className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-md" />
                ) : (
                  <div className="flex flex-col items-center text-gray-400 py-12">
                    <ImageOff size={48} className="mb-3 opacity-40" />
                    <p className="font-semibold">Placeholder — not a real image</p>
                    <p className="text-sm mt-2 text-gray-400 max-w-sm text-center">
                      Ask the user to re-upload their proof from their dashboard.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contact winner modal */}
      <AnimatePresence>
        {contactWinner && (
          <ContactWinnerModal
            winner={contactWinner}
            onClose={() => setContactWinner(null)}
            onSent={() => {
              setContactWinner(null)
              showToast('✅ Message sent to winner!')
            }}
          />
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
            { label: 'Total Winners',     value: stats.total,                       color: 'text-gray-700' },
            { label: 'Pending Review',    value: stats.pending,                     color: 'text-amber-600' },
            { label: 'Awaiting Payment',  value: stats.pendingPayment,              color: 'text-blue-600' },
            { label: 'Total Paid Out',    value: `£${stats.paidAmount.toFixed(2)}`, color: 'text-green-600' },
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
            <input type="text" placeholder="Search name/email..."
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
            <option value="5-match">5-Number Match (Jackpot)</option>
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
                className={`card p-4 ${winner.payment_status === 'paid' ? 'border-l-4 border-l-green-400' : winner.verification_status === 'approved' ? 'border-l-4 border-l-blue-400' : ''}`}>
                <div className="flex flex-wrap items-start gap-4">

                  {/* Left — user + draw info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-bold text-gray-900">{winner.user?.full_name || '—'}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${matchColors[winner.match_type] || 'bg-gray-100 text-gray-600'}`}>
                        {winner.match_type}
                      </span>
                      <span className="text-lg font-bold text-primary-600">
                        £{parseFloat(winner.prize_amount).toFixed(2)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500">{winner.user?.email}</div>
                    {winner.draw?.draw_date && (
                      <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                        <Calendar size={11} /> Draw: {format(new Date(winner.draw.draw_date), 'MMMM d, yyyy')}
                      </div>
                    )}
                    {/* Contact winner button — opens in-platform message form */}
                    {winner.verification_status === 'approved' && winner.payment_status === 'pending' && (
                      <button
                        onClick={() => setContactWinner(winner)}
                        className="mt-2 flex items-center gap-1.5 text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                      >
                        <MessageSquare size={13} /> Contact Winner
                      </button>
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

                    {/* Payment completed details */}
                    {winner.payment_status === 'paid' && winner.payment_date && (
                      <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-xl text-sm">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle size={16} className="text-green-600" />
                          <span className="font-bold text-green-800">Payment Completed</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-gray-500">Amount Paid</span>
                            <div className="font-bold text-green-700">£{parseFloat(winner.prize_amount).toFixed(2)}</div>
                          </div>
                          <div>
                            <span className="text-gray-500">Payment Date</span>
                            <div className="font-semibold">{format(new Date(winner.payment_date), 'MMM d, yyyy')}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Payment details submitted by winner */}
                    {winner.payment_details?.[0] && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs">
                        <div className="font-bold text-blue-800 mb-2 flex items-center gap-1">
                          💳 Payment Details Submitted by Winner
                        </div>
                        {(() => {
                          const pd = winner.payment_details[0]
                          return (
                            <div className="space-y-1">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Method</span>
                                <span className="font-semibold capitalize">{pd.payment_method?.replace('_', ' ')}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Full Name</span>
                                <span className="font-semibold">{pd.full_name}</span>
                              </div>
                              {pd.payment_method === 'bank_transfer' && (
                                <>
                                  <div className="flex justify-between">
                                    <span className="text-gray-500">Bank</span>
                                    <span className="font-semibold">{pd.bank_name}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-500">Account No.</span>
                                    <span className="font-bold text-blue-700">{pd.account_number}</span>
                                  </div>
                                  {pd.sort_code && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">Sort/IFSC</span>
                                      <span className="font-semibold">{pd.sort_code}</span>
                                    </div>
                                  )}
                                  {pd.account_name && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">A/C Name</span>
                                      <span className="font-semibold">{pd.account_name}</span>
                                    </div>
                                  )}
                                </>
                              )}
                              {pd.payment_method === 'upi' && (
                                <div className="flex justify-between">
                                  <span className="text-gray-500">UPI ID</span>
                                  <span className="font-bold text-green-700">{pd.upi_id}</span>
                                </div>
                              )}
                              {pd.payment_method === 'paypal' && (
                                <div className="flex justify-between">
                                  <span className="text-gray-500">PayPal</span>
                                  <span className="font-bold text-indigo-700">{pd.paypal_email}</span>
                                </div>
                              )}
                              {pd.notes && (
                                <div className="pt-1 border-t border-blue-100">
                                  <span className="text-gray-500">Notes: </span>
                                  <span>{pd.notes}</span>
                                </div>
                              )}
                              <div className="text-gray-400 pt-1">
                                Submitted: {format(new Date(pd.submitted_at), 'MMM d, yyyy h:mm a')}
                              </div>
                            </div>
                          )
                        })()}
                      </div>
                    )}

                    {/* No payment details yet */}
                    {winner.verification_status === 'approved' &&
                     winner.payment_status === 'pending' &&
                     !winner.payment_details?.[0] && (
                      <div className="mt-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        ⏳ Waiting for winner to submit payment details
                      </div>
                    )}

                    {/* Charity contribution info */}
                    {winner.charity_contribution?.[0]?.charity && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                        <Heart size={12} className="text-red-400" />
                        Supporting: <span className="font-semibold text-gray-700">{winner.charity_contribution[0].charity.name}</span>
                        <span className="text-primary-600 font-semibold">({winner.charity_contribution[0].percentage}%)</span>
                      </div>
                    )}
                  </div>

                  {/* Right — status + actions */}
                  <div className="flex flex-col gap-2 items-end">
                    <div className="flex gap-2 flex-wrap justify-end">
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${verColors[winner.verification_status]}`}>
                        {winner.verification_status}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        winner.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {winner.payment_status === 'paid' ? '💷 Paid' : 'Payment pending'}
                      </span>
                    </div>

                    {/* View proof */}
                    {winner.proof_image_url ? (
                      <button
                        onClick={() => setProofModal({ url: winner.proof_image_url, name: winner.user?.full_name })}
                        className="flex items-center gap-1 text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-semibold">
                        <Eye size={13} /> View Proof
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No proof uploaded</span>
                    )}

                    {/* Approve / Reject */}
                    {winner.verification_status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => verifyWinner(winner.id, true)} disabled={processingId === winner.id}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg text-xs font-semibold">
                          {processingId === winner.id ? <LoadingSpinner size="sm" /> : <CheckCircle size={14} />}
                          Approve
                        </button>
                        <button onClick={() => verifyWinner(winner.id, false)} disabled={processingId === winner.id}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg text-xs font-semibold">
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    )}

                    {/* Mark as paid */}
                    {winner.verification_status === 'approved' && winner.payment_status === 'pending' && (
                      <button onClick={() => markPaid(winner.id)} disabled={processingId === winner.id}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg text-xs font-semibold">
                        {processingId === winner.id ? <LoadingSpinner size="sm" /> : <DollarSign size={14} />}
                        Mark as Paid
                      </button>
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
