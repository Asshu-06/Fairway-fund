import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare, CheckCircle, Clock, Trophy, ChevronDown, ChevronUp, Inbox } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import DashboardLayout from '@/components/DashboardLayout'
import PaymentDetailsForm from '@/components/PaymentDetailsForm'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function MessagesPage() {
  const { user } = useAuthStore()
  const [messages, setMessages]   = useState([])
  const [winnings, setWinnings]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [expanded, setExpanded]   = useState(null)
  const [toast, setToast]         = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => { if (user) loadAll() }, [user])

  // Real-time new message notification
  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel('messages-page')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public',
        table: 'winner_messages',
        filter: `user_id=eq.${user.id}`
      }, () => loadAll())
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [user])

  const loadAll = async () => {
    try {
      const [{ data: msgs }, { data: wins }] = await Promise.all([
        supabase
          .from('winner_messages')
          .select('id, winner_id, subject, message, read_by_user, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('winners')
          .select('id, match_type, prize_amount, verification_status, payment_status, draw:draws(draw_date)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ])
      setMessages(msgs || [])
      setWinnings(wins || [])

      // Auto-expand first unread
      const firstUnread = (msgs || []).find(m => !m.read_by_user)
      if (firstUnread) setExpanded(firstUnread.id)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const markRead = async (id) => {
    await supabase.from('winner_messages').update({ read_by_user: true }).eq('id', id)
    setMessages(prev => prev.map(m => m.id === id ? { ...m, read_by_user: true } : m))
  }

  const toggleExpand = (id) => {
    if (expanded === id) { setExpanded(null); return }
    setExpanded(id)
    const msg = messages.find(m => m.id === id)
    if (msg && !msg.read_by_user) markRead(id)
  }

  const unreadCount = messages.filter(m => !m.read_by_user).length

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

      <div className="max-w-2xl mx-auto space-y-6">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <MessageSquare size={24} className="text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
              <p className="text-gray-500 text-sm">
                {unreadCount > 0
                  ? `${unreadCount} unread message${unreadCount !== 1 ? 's' : ''}`
                  : 'All messages from Digital Heroes'}
              </p>
            </div>
            {unreadCount > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                {unreadCount} new
              </span>
            )}
          </div>
        </motion.div>

        {/* No messages */}
        {messages.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="card text-center py-16">
            <Inbox size={48} className="text-gray-200 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No messages yet</h3>
            <p className="text-sm text-gray-400 mt-1">
              When Digital Heroes admin contacts you, messages will appear here.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg, i) => {
              const isOpen = expanded === msg.id
              const relatedWin = winnings.find(w => w.id === msg.winner_id)
              const needsPaymentForm = relatedWin &&
                relatedWin.verification_status === 'approved' &&
                relatedWin.payment_status === 'pending'

              return (
                <motion.div key={msg.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`rounded-2xl border-2 overflow-hidden transition-all ${
                    !msg.read_by_user
                      ? 'border-blue-300 shadow-md'
                      : 'border-gray-200'
                  }`}>

                  {/* Message header row — click to expand */}
                  <div
                    onClick={() => toggleExpand(msg.id)}
                    className={`flex items-center gap-3 px-5 py-4 cursor-pointer transition-colors ${
                      !msg.read_by_user ? 'bg-blue-50 hover:bg-blue-100' : 'bg-white hover:bg-gray-50'
                    }`}>

                    {/* Unread dot */}
                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                      !msg.read_by_user ? 'bg-blue-500' : 'bg-transparent'
                    }`} />

                    {/* Icon */}
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      !msg.read_by_user ? 'bg-blue-200' : 'bg-gray-100'
                    }`}>
                      <Trophy size={16} className={!msg.read_by_user ? 'text-blue-700' : 'text-gray-500'} />
                    </div>

                    {/* Subject + date */}
                    <div className="flex-1 min-w-0">
                      <div className={`font-semibold text-sm truncate ${!msg.read_by_user ? 'text-gray-900' : 'text-gray-700'}`}>
                        {msg.subject}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {format(new Date(msg.created_at), 'MMM d, yyyy · h:mm a')}
                      </div>
                    </div>

                    {/* Status chips */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {needsPaymentForm && (
                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold hidden sm:block">
                          Action required
                        </span>
                      )}
                      {!msg.read_by_user
                        ? <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">New</span>
                        : <span className="text-xs text-gray-400 flex items-center gap-0.5"><CheckCircle size={12} /> Read</span>
                      }
                      {isOpen
                        ? <ChevronUp size={18} className="text-gray-400" />
                        : <ChevronDown size={18} className="text-gray-400" />}
                    </div>
                  </div>

                  {/* Expanded body */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t">
                        <div className="px-5 py-5 bg-white space-y-4">

                          {/* Win context badge */}
                          {relatedWin && (
                            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                              <Trophy size={16} className="text-amber-600 flex-shrink-0" />
                              <div className="text-sm">
                                <span className="font-semibold text-amber-800">
                                  {relatedWin.match_type} Winner
                                </span>
                                <span className="text-amber-700">
                                  {' '}· £{parseFloat(relatedWin.prize_amount).toFixed(2)}
                                </span>
                                {relatedWin.draw?.draw_date && (
                                  <span className="text-amber-600 text-xs ml-2">
                                    {format(new Date(relatedWin.draw.draw_date), 'MMM d, yyyy')}
                                  </span>
                                )}
                              </div>
                              <div className="ml-auto flex items-center gap-1">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                  relatedWin.payment_status === 'paid'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-500'
                                }`}>
                                  {relatedWin.payment_status === 'paid' ? '💷 Paid' : '⏳ Payment pending'}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Message text */}
                          <div className="bg-gray-50 rounded-xl p-4">
                            <pre className="text-sm text-gray-800 whitespace-pre-wrap font-sans leading-relaxed">
                              {msg.message}
                            </pre>
                          </div>

                          {/* Payment details form */}
                          {needsPaymentForm && (
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <div className="h-px flex-1 bg-gray-200" />
                                <span className="text-xs text-gray-500 font-semibold px-2">YOUR ACTION REQUIRED</span>
                                <div className="h-px flex-1 bg-gray-200" />
                              </div>
                              <PaymentDetailsForm
                                winnerId={relatedWin.id}
                                messageId={msg.id}
                                onSubmitted={() => {
                                  showToast('✅ Payment details submitted! Admin will process within 3–5 days.')
                                  loadAll()
                                }}
                              />
                            </div>
                          )}

                          {/* Already paid confirmation */}
                          {relatedWin?.payment_status === 'paid' && (
                            <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-xl">
                              <CheckCircle size={18} className="text-green-600 flex-shrink-0" />
                              <div>
                                <div className="font-bold text-green-800 text-sm">Payment has been completed</div>
                                <div className="text-xs text-green-600 mt-0.5">
                                  Your prize of £{parseFloat(relatedWin.prize_amount).toFixed(2)} has been paid.
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
