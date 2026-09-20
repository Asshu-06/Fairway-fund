import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

export default function AdminRoute({ children }) {
  const { user, isAdmin } = useAuthStore()

  if (!user) {
    return <Navigate to="/signin" replace />
  }

  if (!isAdmin()) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
