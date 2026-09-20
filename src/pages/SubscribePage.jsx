import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Trophy, Check, Heart, TrendingUp, Zap } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import RazorpayCheckout from '@/components/RazorpayCheckout'
import Navbar from '@/components/Navbar'

export default function SubscribePage() {
  const navigate = useNavigate()
  const { user, profile, subscription, activateSubscription } = useAuthStore()
  const [planType, setPlanType] = useState('monthly')
  const [error, setError] = useState('')

  const handlePaymentSuccess = async ({ razorpayPaymentId, razorpayOrderId, amountPaid }) => {
    try {
      await activateSubscription(
        user.id,
        planType,
        razorpayOrderId,
        razorpayPaymentId,
        amountPaid
      )
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError('Payment received but activation failed. Please contact support.')
    }
  }

  const perks = [
    { icon: Trophy, text: 'Enter monthly prize draws' },
    { icon: TrendingUp, text: 'Track your golf scores' },
    { icon: Heart, text: 'Support your chosen charity' },
    { icon: Zap, text: 'Jackpot rollover if unclaimed' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-12">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            Subscribe to Digital Heroes
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Join thousands of golfers playing for purpose and winning for good.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Left — perks + plan selector */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
            {/* Perks */}
            <div className="card mb-6">
              <h2 className="font-bold text-gray-900 mb-4 text-lg">What you get</h2>
              <div className="space-y-3">
                {perks.map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <p.icon size={16} className="text-primary-600" />
                    </div>
                    <span className="text-gray-700 text-sm">{p.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Plan selector */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-4 text-lg">Choose your plan</h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'monthly', price: '£10', period: '/month', badge: null },
                  { key: 'yearly',  price: '£100', period: '/year', badge: 'Save 17%' },
                ].map(p => (
                  <button key={p.key} onClick={() => setPlanType(p.key)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${planType === p.key
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'}`}>
                    <div className="font-bold text-gray-800 capitalize">{p.key}</div>
                    <div className="text-xl font-bold text-primary-600 mt-1">
                      {p.price}<span className="text-sm font-normal text-gray-500">{p.period}</span>
                    </div>
                    {p.badge && (
                      <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full mt-1 inline-block">
                        {p.badge}
                      </span>
                    )}
                    {planType === p.key && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-primary-600 font-semibold">
                        <Check size={12} /> Selected
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Prize pool info */}
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                <strong>Prize pool allocation:</strong> 40% jackpot · 35% 4-match · 25% 3-match<br />
                A fixed portion of every subscription goes directly to your chosen charity (min 10%).
              </div>
            </div>
          </motion.div>

          {/* Right — payment */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="card">
            <h2 className="font-bold text-gray-900 mb-4 text-lg">Complete Payment</h2>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                {error}
              </div>
            )}

            {subscription?.status === 'active' ? (
              <div className="text-center py-8">
                <Check className="w-12 h-12 text-green-500 mx-auto mb-3" />
                <p className="font-bold text-gray-900">You already have an active subscription!</p>
                <button onClick={() => navigate('/dashboard')} className="btn-primary mt-4">
                  Go to Dashboard
                </button>
              </div>
            ) : (
              <RazorpayCheckout
                planType={planType}
                userEmail={user?.email}
                userName={profile?.full_name}
                userId={user?.id}
                onSuccess={handlePaymentSuccess}
                onError={setError}
              />
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
