import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

export default function ProtectedRoute({ children }) {
  const { user, hasActiveSubscription } = useAuthStore()

  if (!user) {
    return <Navigate to="/signin" replace />
  }

  // Check if user has active subscription for dashboard access
  if (!hasActiveSubscription()) {
    return <Navigate to="/" replace />
  }

  return children
}
