import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LogIn, Mail, Lock, AlertCircle, Heart } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import Navbar from '@/components/Navbar'

export default function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, user, profile, isAdmin, loading } = useAuthStore()

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Redirect once auth state is known
  useEffect(() => {
    if (!loading && user && profile) {
      if (isAdmin()) {
        navigate('/admin', { replace: true })
      } else {
        const from = location.state?.from?.pathname || '/dashboard'
        navigate(from, { replace: true })
      }
    }
  }, [user, profile, loading])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn(email, password)
      // navigation handled by useEffect above
    } catch (err) {
      setError(err.message || 'Invalid email or password. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <Navbar />
      <div className="flex items-center justify-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-primary-700 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Heart className="text-white" size={28} fill="white" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">Welcome Back</h1>
              <p className="text-gray-500 text-sm">Sign in to your Digital Heroes account</p>
            </div>

            {/* Demo Credentials */}
            <div className="mb-6 p-4 bg-primary-50 border border-primary-200 rounded-xl">
              <p className="text-xs font-semibold text-primary-700 uppercase tracking-wide mb-3">🎮 Demo Accounts — click to fill</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setEmail('demo@fairwayfund.com'); setPassword('Demo@1234') }}
                  className="flex-1 text-xs bg-white border border-primary-300 text-primary-700 font-semibold rounded-lg px-3 py-2 hover:bg-primary-100 transition-colors"
                >
                  👤 User Login
                </button>
                <button
                  type="button"
                  onClick={() => { setEmail('admin@fairwayfund.com'); setPassword('Admin@1234') }}
                  className="flex-1 text-xs bg-white border border-accent-300 text-accent-700 font-semibold rounded-lg px-3 py-2 hover:bg-accent-100 transition-colors"
                >
                  🔧 Admin Login
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
                <p className="text-sm text-red-700">{error}</p>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="label">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input id="email" type="email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="input-field pl-10"
                    placeholder="you@example.com"
                    autoComplete="email" required />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input id="password" type="password" value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="input-field pl-10"
                    placeholder="••••••••"
                    autoComplete="current-password" required />
                </div>
              </div>

              <button type="submit" disabled={submitting}
                className="w-full btn-primary flex items-center justify-center gap-2 py-3 disabled:opacity-50 disabled:cursor-not-allowed">
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Signing In...
                  </>
                ) : (
                  <><LogIn size={18} /> Sign In</>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-gray-500">
              Don't have an account?{' '}
              <Link to="/signup" className="text-primary-600 font-semibold hover:underline">
                Sign Up Free
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
