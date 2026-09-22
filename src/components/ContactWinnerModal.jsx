import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, MessageSquare, User, Trophy, AlertCircle, CheckCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { format } from 'date-fns'

export default function ContactWinnerModal({ winner, onClose, onSent }) {
  const { user } = useAuthStore()

  const defaultSubject = `🏆 Congratulations! You Won the ${winner.match_type} — £${parseFloat(winner.prize_amount).toFixed(2)}`
  const defaultMessage = `Dear ${winner.user?.full_name || 'Winner'},

Congratulations! You have won the ${winner.match_type} prize of £${parseFloat(winner.prize_amount).toFixed(2)} in the Digital Heroes draw on ${winner.draw?.draw_date ? format(new Date(winner.draw.draw_date), 'MMMM d, yyyy') : 'the recent draw'}.

To process your prize payment, please reply with:
• Your preferred payment method (Bank Transfer / UPI / PayPal)
• Your payment details (Account number / UPI ID / PayPal email)
• Your full name as it appears on your bank account

We will process your payment within 3-5 business days once we receive your details.

Thank you for being part of Digital Heroes and for supporting our charity mission!

Best regards,
Digital Heroes Team`

  const [subject, setSubject] = useState(defaultSubject)
  const [message, setMessage] = useState(defaultMessage)
  const [sending, setSending]   = useState(false)
  const [sent, setSent]         = useState(false)
  const [error, setError]       = useState('')

  const handleSend = async (e) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim()) {
      setError('Subject and message are required')
      return
    }
    setSending(true)
    setError('')
    try {
      const { error: dbError } = await supabase
        .from('winner_messages')
        .insert({
          winner_id:    winner.id,
          user_id:      winner.user?.id || winner.user_id,
          admin_id:     user.id,
          subject:      subject.trim(),
          message:      message.trim(),
          read_by_user: false,
        })
      if (dbError) throw dbError
      setSent(true)
      setTimeout(() => { onSent?.(); onClose() }, 1800)
    } catch (err) {
      setError(err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <MessageSquare size={20} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Contact Winner</h2>
              <p className="text-xs text-gray-500">Message will appear on their dashboard</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Winner info strip */}
        <div className="px-5 py-3 bg-amber-50 border-b border-amber-100 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <User size={14} className="text-amber-600" />
            <span className="text-sm font-semibold text-gray-800">{winner.user?.full_name || '—'}</span>
          </div>
          <div className="text-xs text-gray-500">{winner.user?.email}</div>
          <div className="flex items-center gap-1">
            <Trophy size={13} className="text-amber-600" />
            <span className="text-xs font-semibold text-amber-700">
              {winner.match_type} — £{parseFloat(winner.prize_amount).toFixed(2)}
            </span>
          </div>
        </div>

        {sent ? (
          <div className="flex flex-col items-center justify-center py-16 px-6">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <CheckCircle size={56} className="text-green-500 mb-4" />
            </motion.div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Message Sent!</h3>
            <p className="text-gray-500 text-sm text-center">
              {winner.user?.full_name} will see this message on their dashboard the next time they log in.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSend} className="p-5 space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                <AlertCircle size={16} className="flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Subject */}
            <div>
              <label className="label">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="input-field"
                placeholder="e.g. Congratulations! You Won!"
                required
              />
            </div>

            {/* Message */}
            <div>
              <label className="label">Message</label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                className="input-field h-64 resize-none font-mono text-sm leading-relaxed"
                placeholder="Write your message to the winner..."
                required
              />
              <p className="text-xs text-gray-400 mt-1">
                This message will be shown on the winner's dashboard immediately.
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="w-1/3 btn-secondary">
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="w-2/3 btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Sending...
                  </>
                ) : (
                  <><Send size={16} /> Send Message</>
                )}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}
