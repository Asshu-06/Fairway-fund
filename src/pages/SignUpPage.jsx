import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UserPlus, Mail, Lock, User as UserIcon,
  AlertCircle, Heart, Check, CreditCard
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useCharitiesStore } from '@/stores/charitiesStore'
import RazorpayCheckout from '@/components/RazorpayCheckout'
import Navbar from '@/components/Navbar'

const STEPS = ['Account', 'Charity & Plan', 'Payment']

export default function SignUpPage() {
  const navigate = useNavigate()
  const { signUp, saveCharitySelection, activateSubscription, user } = useAuthStore()
  const { charities, loadCharities } = useCharitiesStore()

  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [newUserId, setNewUserId] = useState(null)

  const [formData, setFormData] = useState({
    fullName: '', email: '', password: '', confirmPassword: '',
    charityId: '', contributionPercentage: 10, planType: 'monthly',
  })

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user])

  useEffect(() => { loadCharities() }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(p => ({ ...p, [name]: value }))
  }

  // ── Step 1: Account details ──
  const handleStep1 = (e) => {
    e.preventDefault()
    setError('')
    if (formData.password.length < 6) { setError('Password must be at least 6 characters'); return }
    if (formData.password !== formData.confirmPassword) { setError('Passwords do not match'); return }
    setStep(2)
  }

  // ── Step 2: Charity + Plan ──
  const handleStep2 = async (e) => {
    e.preventDefault()
    setError('')
    if (!formData.charityId) { setError('Please select a charity'); return }
    setLoading(true)
    try {
      // Create auth user
      const data = await signUp(formData.email, formData.password, formData.fullName)
      const uid = data?.user?.id
      if (!uid) {
        setError('Account created — please check your email to confirm then sign in.')
        setLoading(false)
        return
      }
      setNewUserId(uid)

      // Wait for profile trigger
      await new Promise(r => setTimeout(r, 1200))

      // Save charity selection
      await saveCharitySelection(uid, formData.charityId, Number(formData.contributionPercentage))

      // Move to payment
      setStep(3)
    } catch (err) {
      setError(err.message || 'Sign up failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── Payment success ──
  const handlePaymentSuccess = async ({ razorpayPaymentId, razorpayOrderId, amountPaid }) => {
    try {
      await activateSubscription(
        newUserId,
        formData.planType,
        razorpayOrderId,
        razorpayPaymentId,
        amountPaid
      )
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError('Payment received but subscription activation failed. Please contact support.')
    }
  }

  const selectedCharity = charities.find(c => c.id === formData.charityId)

  const StepDot = ({ n }) => (
    <div className={`flex items-center justify-center w-9 h-9 rounded-full text-sm font-bold transition-all ${
      step > n ? 'bg-primary-600 text-white' :
      step === n ? 'bg-primary-600 text-white ring-4 ring-primary-100' :
      'bg-gray-200 text-gray-500'
    }`}>
      {step > n ? <Check size={16} /> : n}
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <Navbar />
      <div className="flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg"
        >
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-gradient-to-br from-primary-600 to-primary-700 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                <UserPlus className="text-white" size={28} />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Join Digital Heroes</h1>
              <p className="text-gray-500 text-sm mt-1">Play for purpose. Win for good.</p>
            </div>

            {/* Step indicator */}
            <div className="flex items-center justify-center gap-2 mb-8">
              {STEPS.map((label, i) => (
                <div key={label} className="flex items-center gap-2">
                  <div className="flex flex-col items-center gap-1">
                    <StepDot n={i + 1} />
                    <span className={`text-xs font-medium ${step === i + 1 ? 'text-primary-600' : 'text-gray-400'}`}>
                      {label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`w-12 h-0.5 mb-4 transition-colors ${step > i + 1 ? 'bg-primary-600' : 'bg-gray-200'}`} />
                  )}
                </div>
              ))}
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-sm text-red-700">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── STEP 1: Account ── */}
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.form key="step1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
                  onSubmit={handleStep1} className="space-y-4">
                  <div>
                    <label className="label">Full Name</label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input name="fullName" type="text" value={formData.fullName}
                        onChange={handleChange} className="input-field pl-10" placeholder="John Doe" required />
                    </div>
                  </div>
                  <div>
                    <label className="label">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input name="email" type="email" value={formData.email}
                        onChange={handleChange} className="input-field pl-10" placeholder="you@example.com" required />
                    </div>
                  </div>
                  <div>
                    <label className="label">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input name="password" type="password" value={formData.password}
                        onChange={handleChange} className="input-field pl-10" placeholder="Min. 6 characters" required />
                    </div>
                  </div>
                  <div>
                    <label className="label">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input name="confirmPassword" type="password" value={formData.confirmPassword}
                        onChange={handleChange} className="input-field pl-10" placeholder="••••••••" required />
                    </div>
                  </div>
                  <button type="submit" className="w-full btn-primary mt-2">Continue →</button>
                </motion.form>
              )}

              {/* ── STEP 2: Charity + Plan ── */}
              {step === 2 && (
                <motion.form key="step2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
                  onSubmit={handleStep2} className="space-y-5">

                  {/* Charity select */}
                  <div>
                    <label className="label flex items-center gap-1">
                      <Heart size={14} className="text-red-500" /> Select Your Charity
                    </label>
                    <select name="charityId" value={formData.charityId} onChange={handleChange}
                      className="input-field" required>
                      <option value="">Choose a charity...</option>
                      {charities.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    {selectedCharity && (
                      <p className="text-xs text-gray-600 mt-1.5 bg-primary-50 rounded-lg px-3 py-2">
                        {selectedCharity.description}
                      </p>
                    )}
                  </div>

                  {/* Contribution slider */}
                  <div>
                    <label className="label">
                      Contribution: <span className="text-primary-600 font-bold">{formData.contributionPercentage}%</span> of subscription
                    </label>
                    <input name="contributionPercentage" type="range" min="10" max="100"
                      value={formData.contributionPercentage} onChange={handleChange}
                      className="w-full accent-primary-600" />
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>10% minimum</span><span>100%</span>
                    </div>
                  </div>

                  {/* Plan selection */}
                  <div>
                    <label className="label"><CreditCard size={14} className="inline mr-1" />Subscription Plan</label>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { key: 'monthly', price: '£10', period: '/month', save: null },
                        { key: 'yearly',  price: '£100', period: '/year', save: 'Save 17%' },
                      ].map(p => (
                        <button key={p.key} type="button"
                          onClick={() => setFormData(prev => ({ ...prev, planType: p.key }))}
                          className={`p-4 rounded-xl border-2 text-left transition-all ${formData.planType === p.key
                            ? 'border-primary-600 bg-primary-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'}`}>
                          <div className="font-bold text-gray-800 capitalize">{p.key}</div>
                          <div className="text-xl font-bold text-primary-600 mt-1">
                            {p.price}<span className="text-sm font-normal text-gray-500">{p.period}</span>
                          </div>
                          {p.save && <div className="text-xs text-green-600 font-semibold mt-1">{p.save}</div>}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button type="button" onClick={() => setStep(1)} className="w-1/3 btn-secondary">← Back</button>
                    <button type="submit" disabled={loading}
                      className="w-2/3 btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
                      {loading ? (
                        <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                        </svg> Creating Account...</>
                      ) : 'Continue to Payment →'}
                    </button>
                  </div>
                </motion.form>
              )}

              {/* ── STEP 3: Payment ── */}
              {step === 3 && (
                <motion.div key="step3" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700 flex items-center gap-2">
                    <Check size={16} className="flex-shrink-0" />
                    Account created! Complete payment to activate your subscription.
                  </div>
                  <RazorpayCheckout
                    planType={formData.planType}
                    userEmail={formData.email}
                    userName={formData.fullName}
                    userId={newUserId}
                    onSuccess={handlePaymentSuccess}
                    onError={(msg) => setError(msg || 'Payment failed')}
                  />
                  <p className="text-center text-xs text-gray-400 mt-4">
                    Already paid?{' '}
                    <Link to="/signin" className="text-primary-600 underline">Sign in</Link>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {step < 3 && (
              <div className="mt-6 text-center text-sm text-gray-500">
                Already have an account?{' '}
                <Link to="/signin" className="text-primary-600 font-semibold hover:underline">Sign In</Link>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
