import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { UserPlus, Mail, Lock, User as UserIcon, AlertCircle, Heart, Check } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useCharitiesStore } from '@/stores/charitiesStore'
import Navbar from '@/components/Navbar'

export default function SignUpPage() {
  const navigate = useNavigate()
  const { signUp, setupNewUser, user } = useAuthStore()
  const { charities, loadCharities } = useCharitiesStore()

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    charityId: '',
    contributionPercentage: 10,
    planType: 'monthly'
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)

  // If already signed in, redirect
  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user])

  useEffect(() => {
    loadCharities()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleStep1Submit = (e) => {
    e.preventDefault()
    setError('')
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setStep(2)
  }

  const handleFinalSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!formData.charityId) {
      setError('Please select a charity to support')
      return
    }
    setLoading(true)
    try {
      // 1. Create auth user
      const data = await signUp(formData.email, formData.password, formData.fullName)
      const newUserId = data?.user?.id
      if (!newUserId) {
        setError('Account created — please check your email to confirm, then sign in.')
        setLoading(false)
        return
      }

      // 2. Wait a moment for the DB trigger to create the profile
      await new Promise(r => setTimeout(r, 1000))

      // 3. Create subscription + charity contribution
      await setupNewUser(
        newUserId,
        formData.charityId,
        Number(formData.contributionPercentage),
        formData.planType
      )

      // 4. Go to dashboard
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'An error occurred during sign up')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <Navbar />

      <div className="flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-2xl"
        >
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-primary-700 rounded-xl flex items-center justify-center mx-auto mb-4">
                <UserPlus className="text-white" size={32} />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Join Digital Heroes</h1>
              <p className="text-gray-600">Create your account and start making a difference</p>
            </div>

            {/* Step indicator */}
            <div className="flex items-center justify-center mb-8">
              <div className="flex items-center gap-3">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm transition-colors ${
                  step >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {step > 1 ? <Check size={18} /> : '1'}
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className={`w-3 h-1 rounded-full transition-colors ${step >= 2 ? 'bg-primary-600' : 'bg-gray-200'}`} />
                  ))}
                </div>
                <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm transition-colors ${
                  step >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  2
                </div>
              </div>
            </div>

            <div className="flex justify-between text-xs text-gray-500 mb-8 px-4">
              <span className={step === 1 ? 'text-primary-600 font-semibold' : ''}>Account Details</span>
              <span className={step === 2 ? 'text-primary-600 font-semibold' : ''}>Charity & Plan</span>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {/* Step 1: Account details */}
            {step === 1 && (
              <form onSubmit={handleStep1Submit} className="space-y-5">
                <div>
                  <label htmlFor="fullName" className="label">Full Name</label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      id="fullName" name="fullName" type="text"
                      value={formData.fullName} onChange={handleChange}
                      className="input-field pl-10" placeholder="John Doe" required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="label">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      id="email" name="email" type="email"
                      value={formData.email} onChange={handleChange}
                      className="input-field pl-10" placeholder="you@example.com" required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="label">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      id="password" name="password" type="password"
                      value={formData.password} onChange={handleChange}
                      className="input-field pl-10" placeholder="Min. 6 characters" required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="label">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      id="confirmPassword" name="confirmPassword" type="password"
                      value={formData.confirmPassword} onChange={handleChange}
                      className="input-field pl-10" placeholder="••••••••" required
                    />
                  </div>
                </div>

                <button type="submit" className="w-full btn-primary mt-2">
                  Continue →
                </button>
              </form>
            )}

            {/* Step 2: Charity + Plan */}
            {step === 2 && (
              <form onSubmit={handleFinalSubmit} className="space-y-6">
                {/* Charity selection */}
                <div>
                  <label className="label flex items-center gap-2">
                    <Heart className="text-red-500" size={18} />
                    Select Your Charity
                  </label>
                  <select
                    name="charityId"
                    value={formData.charityId}
                    onChange={handleChange}
                    className="input-field"
                    required
                  >
                    <option value="">Choose a charity to support...</option>
                    {charities.map((charity) => (
                      <option key={charity.id} value={charity.id}>
                        {charity.name}
                      </option>
                    ))}
                  </select>
                  {formData.charityId && (
                    <p className="mt-2 text-sm text-primary-700 bg-primary-50 rounded-lg px-3 py-2">
                      {charities.find(c => c.id === formData.charityId)?.description}
                    </p>
                  )}
                </div>

                {/* Contribution slider */}
                <div>
                  <label htmlFor="contributionPercentage" className="label">
                    Charity Contribution:{' '}
                    <span className="text-primary-600 font-bold">{formData.contributionPercentage}%</span>
                  </label>
                  <input
                    id="contributionPercentage"
                    name="contributionPercentage"
                    type="range" min="10" max="100"
                    value={formData.contributionPercentage}
                    onChange={handleChange}
                    className="w-full accent-primary-600"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>10% minimum</span>
                    <span>100% max</span>
                  </div>
                </div>

                {/* Plan selection */}
                <div>
                  <label className="label">Subscription Plan</label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: 'monthly', price: '£10', period: 'per month', badge: null },
                      { key: 'yearly', price: '£100', period: 'per year', badge: 'Save 17%' }
                    ].map(plan => (
                      <button
                        key={plan.key}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, planType: plan.key }))}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                          formData.planType === plan.key
                            ? 'border-primary-600 bg-primary-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-bold text-gray-900 capitalize">{plan.key}</div>
                        <div className="text-2xl font-bold text-primary-600 my-1">{plan.price}</div>
                        <div className="text-sm text-gray-500">{plan.period}</div>
                        {plan.badge && (
                          <div className="text-xs text-green-600 font-semibold mt-1 bg-green-50 rounded px-2 py-0.5 inline-block">
                            {plan.badge}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-1/3 btn-secondary"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-2/3 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                        </svg>
                        Creating Account...
                      </span>
                    ) : 'Create Account'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 text-center text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/signin" className="text-primary-600 font-semibold hover:text-primary-700">
                Sign In
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
