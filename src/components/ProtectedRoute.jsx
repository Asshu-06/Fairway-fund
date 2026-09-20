import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import LoadingSpinner from './LoadingSpinner'
import { Link } from 'react-router-dom'
import { Lock, CreditCard, Heart, Trophy } from 'lucide-react'

export default function ProtectedRoute({ children }) {
  const { user, loading, hasActiveSubscription, profile } = useAuthStore()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/signin" state={{ from: location }} replace />
  }

  // Admins bypass subscription check
  if (profile?.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  // Non-subscriber — show paywall
  if (!hasActiveSubscription()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Lock icon */}
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock size={36} className="text-gray-400" />
            </div>

            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Subscription Required
            </h1>
            <p className="text-gray-600 mb-6">
              You need an active subscription to access the Digital Heroes platform.
            </p>

            {/* What you'll get */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {[
                { icon: Trophy, label: 'Monthly Draws' },
                { icon: Heart, label: 'Charity Impact' },
                { icon: CreditCard, label: 'From £10/mo' },
              ].map(item => (
                <div key={item.label} className="p-3 bg-primary-50 rounded-xl">
                  <item.icon size={20} className="text-primary-600 mx-auto mb-1" />
                  <div className="text-xs font-semibold text-gray-700">{item.label}</div>
                </div>
              ))}
            </div>

            <Link to="/subscribe" className="btn-primary w-full block text-center mb-3">
              Subscribe Now
            </Link>
            <Link to="/" className="text-sm text-gray-500 hover:text-gray-700 transition-colors">
              ← Back to homepage
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return children
}
