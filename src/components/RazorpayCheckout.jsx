import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CreditCard, Shield, CheckCircle, AlertCircle, Loader } from 'lucide-react'

/**
 * Loads the Razorpay JS SDK dynamically
 */
const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })

/**
 * Plan amounts in paise (INR) for test — 1 INR = 100 paise
 * Using INR for Razorpay test mode
 */
const PLANS = {
  monthly: { amount: 82900, display: '£10 / month', label: 'Monthly Plan', amountPaid: 10 },
  yearly:  { amount: 829000, display: '£100 / year', label: 'Yearly Plan',  amountPaid: 100 },
}

export default function RazorpayCheckout({ planType, userEmail, userName, userId, onSuccess, onError }) {
  const [loading, setLoading] = useState(false)
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const [status, setStatus] = useState(null) // 'success' | 'error' | null

  useEffect(() => {
    loadRazorpayScript().then(loaded => {
      setScriptLoaded(loaded)
      if (!loaded) setStatus('error')
    })
  }, [])

  const plan = PLANS[planType] || PLANS.monthly

  const handlePayment = async () => {
    if (!scriptLoaded) {
      setStatus('error')
      return
    }

    setLoading(true)

    const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID

    // In production you'd create an order server-side.
    // For test mode we can open checkout directly with key_id.
    const options = {
      key: keyId,
      amount: plan.amount,          // paise
      currency: 'INR',
      name: 'Digital Heroes',
      description: plan.label,
      image: '',
      // order_id would come from your backend in production
      prefill: {
        name: userName || '',
        email: userEmail || '',
      },
      notes: {
        user_id: userId,
        plan_type: planType,
      },
      theme: { color: '#16a34a' },
      modal: {
        ondismiss: () => {
          setLoading(false)
        },
      },
      handler: async (response) => {
        // response = { razorpay_payment_id, razorpay_order_id, razorpay_signature }
        setStatus('success')
        setLoading(false)
        onSuccess({
          razorpayPaymentId: response.razorpay_payment_id,
          razorpayOrderId: response.razorpay_order_id || `order_test_${Date.now()}`,
          amountPaid: plan.amountPaid,
        })
      },
    }

    try {
      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (response) => {
        setLoading(false)
        setStatus('error')
        onError?.(response.error?.description || 'Payment failed')
      })
      rzp.open()
    } catch (err) {
      setLoading(false)
      setStatus('error')
      onError?.(err.message)
    }
  }

  if (status === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-gray-600">Your subscription is now active. Welcome to Digital Heroes!</p>
      </motion.div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Plan summary */}
      <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold text-gray-900">{plan.label}</div>
            <div className="text-sm text-gray-600 mt-0.5">Digital Heroes Subscription</div>
          </div>
          <div className="text-2xl font-bold text-primary-600">{plan.display}</div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-gray-600">
          <div className="flex items-center gap-1">
            <CheckCircle size={12} className="text-green-500" /> Monthly draws
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle size={12} className="text-green-500" /> Charity contribution
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle size={12} className="text-green-500" /> Score tracking
          </div>
        </div>
      </div>

      {/* Error */}
      {status === 'error' && (
        <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle size={16} className="flex-shrink-0" />
          Payment failed or Razorpay could not load. Please try again.
        </div>
      )}

      {/* Security note */}
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Shield size={14} className="text-green-500" />
        Secured by Razorpay · Test mode active
      </div>

      {/* Pay button */}
      <button
        onClick={handlePayment}
        disabled={loading || !scriptLoaded}
        className="w-full btn-primary flex items-center justify-center gap-2 py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <><Loader size={20} className="animate-spin" /> Processing...</>
        ) : (
          <><CreditCard size={20} /> Pay {plan.display}</>
        )}
      </button>

      <p className="text-xs text-center text-gray-400">
        You can cancel your subscription at any time from the dashboard.
      </p>
    </div>
  )
}
