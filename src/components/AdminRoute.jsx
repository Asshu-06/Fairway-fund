import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import LoadingSpinner from './LoadingSpinner'

export default function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuthStore()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!user) return <Navigate to="/signin" replace />
  if (!isAdmin()) return <Navigate to="/dashboard" replace />

  return children
}
