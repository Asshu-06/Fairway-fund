import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CreditCard, Shield, CheckCircle, AlertCircle, Loader } from 'lucide-react'

const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID

// Amounts in paise (INR). 1 GBP ≈ 107 INR at time of build.
// For test mode the currency/amount is cosmetic — real charge uses test card.
const PLANS = {
  monthly: { amountPaise: 100,  display: '£10 / month', label: 'Monthly Plan', amountPaid: 10 },
  yearly:  { amountPaise: 100,  display: '£100 / year', label: 'Yearly Plan',  amountPaid: 100 },
}

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return }
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload  = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })

export default function RazorpayCheckout({
  planType, userEmail, userName, userId, onSuccess, onError
}) {
  const [scriptReady, setScriptReady] = useState(false)
  const [loading, setLoading]         = useState(false)
  const [paid, setPaid]               = useState(false)
  const [err, setErr]                 = useState('')

  const plan = PLANS[planType] || PLANS.monthly

  useEffect(() => {
    loadRazorpayScript().then(ok => {
      setScriptReady(ok)
      if (!ok) setErr('Could not load Razorpay SDK. Check your internet connection.')
    })
  }, [])

  const handlePay = () => {
    setErr('')

    if (!RAZORPAY_KEY || RAZORPAY_KEY === 'rzp_test_placeholder') {
      setErr('Razorpay key not configured. Add VITE_RAZORPAY_KEY_ID to Vercel environment variables and redeploy.')
      return
    }

    if (!scriptReady || !window.Razorpay) {
      setErr('Razorpay is still loading. Please wait a moment and try again.')
      return
    }

    setLoading(true)

    const options = {
      key:         RAZORPAY_KEY,
      amount:      plan.amountPaise,   // paise — minimum allowed in test mode
      currency:    'INR',
      name:        'Digital Heroes',
      description: plan.label,
      prefill: {
        name:  userName  || '',
        email: userEmail || '',
      },
      notes: {
        user_id:   userId    || '',
        plan_type: planType  || 'monthly',
      },
      theme:  { color: '#16a34a' },
      modal: {
        ondismiss: () => setLoading(false),
      },
      handler: (response) => {
        setLoading(false)
        setPaid(true)
        onSuccess?.({
          razorpayPaymentId: response.razorpay_payment_id,
          razorpayOrderId:   response.razorpay_order_id || `order_test_${Date.now()}`,
          amountPaid:        plan.amountPaid,
        })
      },
    }

    try {
      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        setLoading(false)
        const msg = resp?.error?.description || 'Payment failed. Please try again.'
        setErr(msg)
        onError?.(msg)
      })
      rzp.open()
    } catch (e) {
      setLoading(false)
      setErr(e.message || 'Failed to open Razorpay. Please try again.')
    }
  }

  if (paid) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-gray-500 text-sm">Activating your subscription…</p>
      </motion.div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Plan summary card */}
      <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold text-gray-900">{plan.label}</div>
            <div className="text-sm text-gray-500 mt-0.5">Digital Heroes Subscription</div>
          </div>
          <div className="text-2xl font-bold text-primary-600">{plan.display}</div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-gray-600">
          <div className="flex items-center gap-1"><CheckCircle size={11} className="text-green-500 flex-shrink-0" /> Monthly draws</div>
          <div className="flex items-center gap-1"><CheckCircle size={11} className="text-green-500 flex-shrink-0" /> Charity support</div>
          <div className="flex items-center gap-1"><CheckCircle size={11} className="text-green-500 flex-shrink-0" /> Score tracking</div>
        </div>
      </div>

      {/* Error message */}
      {err && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <span>{err}</span>
        </motion.div>
      )}

      {/* Security note */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Shield size={13} className="text-green-500" />
        Secured by Razorpay · Test mode active
      </div>

      {/* Pay button */}
      <button
        onClick={handlePay}
        disabled={loading || !scriptReady}
        className="w-full btn-primary flex items-center justify-center gap-2 py-4 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <><Loader size={20} className="animate-spin" /> Processing…</>
        ) : !scriptReady ? (
          <><Loader size={20} className="animate-spin" /> Loading Razorpay…</>
        ) : (
          <><CreditCard size={20} /> Pay {plan.display}</>
        )}
      </button>

      <p className="text-xs text-center text-gray-400">
        Test mode — use card <strong>4111 1111 1111 1111</strong>, any future expiry, any CVV.
      </p>
    </div>
  )
}
