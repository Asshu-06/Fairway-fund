import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CreditCard, Send, CheckCircle, AlertCircle,
  ChevronDown, ChevronUp, Building2, Smartphone, Globe
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'

const METHODS = [
  { key: 'bank_transfer', label: 'Bank Transfer', icon: Building2, color: 'bg-blue-50 border-blue-200 text-blue-700' },
  { key: 'upi',           label: 'UPI',           icon: Smartphone, color: 'bg-green-50 border-green-200 text-green-700' },
  { key: 'paypal',        label: 'PayPal',         icon: Globe,      color: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
]

export default function PaymentDetailsForm({ winnerId, messageId, onSubmitted }) {
  const { user, profile } = useAuthStore()
  const [open, setOpen]               = useState(false)
  const [submitted, setSubmitted]     = useState(false)
  const [saving, setSaving]           = useState(false)
  const [error, setError]             = useState('')
  const [method, setMethod]           = useState('bank_transfer')

  const [form, setForm] = useState({
    full_name:      profile?.full_name || '',
    bank_name:      '',
    account_number: '',
    sort_code:      '',
    account_name:   '',
    upi_id:         '',
    paypal_email:   '',
    notes:          '',
  })

  const handleChange = (e) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validate required fields per method
    if (!form.full_name.trim()) { setError('Full name is required'); return }
    if (method === 'bank_transfer' && (!form.account_number.trim() || !form.bank_name.trim())) {
      setError('Bank name and account number are required'); return
    }
    if (method === 'upi' && !form.upi_id.trim()) {
      setError('UPI ID is required'); return
    }
    if (method === 'paypal' && !form.paypal_email.trim()) {
      setError('PayPal email is required'); return
    }

    setSaving(true)
    try {
      const { error: dbError } = await supabase
        .from('payment_details')
        .insert({
          winner_id:      winnerId,
          user_id:        user.id,
          message_id:     messageId || null,
          full_name:      form.full_name.trim(),
          payment_method: method,
          bank_name:      method === 'bank_transfer' ? form.bank_name.trim() : null,
          account_number: method === 'bank_transfer' ? form.account_number.trim() : null,
          sort_code:      method === 'bank_transfer' ? form.sort_code.trim() : null,
          account_name:   method === 'bank_transfer' ? form.account_name.trim() : null,
          upi_id:         method === 'upi' ? form.upi_id.trim() : null,
          paypal_email:   method === 'paypal' ? form.paypal_email.trim() : null,
          notes:          form.notes.trim() || null,
        })

      if (dbError) throw dbError
      setSubmitted(true)
      onSubmitted?.()
    } catch (err) {
      setError(err.message || 'Failed to submit. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <div className="mt-3 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3">
        <CheckCircle size={20} className="text-green-600 flex-shrink-0" />
        <div>
          <div className="font-bold text-green-800 text-sm">Payment details submitted!</div>
          <div className="text-xs text-green-600 mt-0.5">
            Admin will review and process your payment within 3–5 business days.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-3">
      {/* Toggle button */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold text-sm transition-colors"
      >
        <span className="flex items-center gap-2">
          <CreditCard size={16} />
          Submit Payment Details
        </span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {/* Form */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubmit}
              className="mt-2 p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-4">

              <div className="text-xs text-gray-500 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                🔒 Your details are stored securely and only visible to the Digital Heroes admin team.
              </div>

              {/* Full name */}
              <div>
                <label className="label text-xs">Your Full Name *</label>
                <input name="full_name" value={form.full_name} onChange={handleChange}
                  className="input-field py-2 text-sm" placeholder="As on your bank account" required />
              </div>

              {/* Payment method selector */}
              <div>
                <label className="label text-xs">Payment Method *</label>
                <div className="grid grid-cols-3 gap-2">
                  {METHODS.map(m => (
                    <button key={m.key} type="button"
                      onClick={() => setMethod(m.key)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 text-xs font-semibold transition-all ${
                        method === m.key
                          ? m.color + ' border-current'
                          : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}>
                      <m.icon size={18} />
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bank Transfer fields */}
              {method === 'bank_transfer' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label text-xs">Bank Name *</label>
                      <input name="bank_name" value={form.bank_name} onChange={handleChange}
                        className="input-field py-2 text-sm" placeholder="e.g. HDFC Bank" required />
                    </div>
                    <div>
                      <label className="label text-xs">Account Name</label>
                      <input name="account_name" value={form.account_name} onChange={handleChange}
                        className="input-field py-2 text-sm" placeholder="Name on account" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label text-xs">Account Number *</label>
                      <input name="account_number" value={form.account_number} onChange={handleChange}
                        className="input-field py-2 text-sm" placeholder="e.g. 1234567890" required />
                    </div>
                    <div>
                      <label className="label text-xs">Sort Code / IFSC</label>
                      <input name="sort_code" value={form.sort_code} onChange={handleChange}
                        className="input-field py-2 text-sm" placeholder="e.g. HDFC0001234" />
                    </div>
                  </div>
                </div>
              )}

              {/* UPI fields */}
              {method === 'upi' && (
                <div>
                  <label className="label text-xs">UPI ID *</label>
                  <input name="upi_id" value={form.upi_id} onChange={handleChange}
                    className="input-field py-2 text-sm" placeholder="e.g. yourname@upi" required />
                </div>
              )}

              {/* PayPal fields */}
              {method === 'paypal' && (
                <div>
                  <label className="label text-xs">PayPal Email *</label>
                  <input name="paypal_email" type="email" value={form.paypal_email} onChange={handleChange}
                    className="input-field py-2 text-sm" placeholder="e.g. you@email.com" required />
                </div>
              )}

              {/* Optional notes */}
              <div>
                <label className="label text-xs">Additional Notes (optional)</label>
                <textarea name="notes" value={form.notes} onChange={handleChange}
                  className="input-field py-2 text-sm h-16 resize-none"
                  placeholder="Any additional information..." />
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  <AlertCircle size={14} className="flex-shrink-0" />
                  {error}
                </div>
              )}

              {/* Submit */}
              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)}
                  className="flex-1 btn-secondary text-sm py-2">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 btn-primary text-sm py-2 flex items-center justify-center gap-2 disabled:opacity-50">
                  {saving ? (
                    <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg> Submitting...</>
                  ) : (
                    <><Send size={14} /> Submit Details</>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
