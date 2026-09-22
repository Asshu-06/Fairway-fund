import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'

// Pages - Public
import HomePage from './pages/HomePage'
import SignInPage from './pages/SignInPage'
import SignUpPage from './pages/SignUpPage'
import CharitiesPage from './pages/CharitiesPage'
import SubscribePage from './pages/SubscribePage'

// Pages - User
import DashboardPage from './pages/DashboardPage'
import MessagesPage from './pages/MessagesPage'

// Pages - Admin
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminDraws from './pages/admin/AdminDraws'
import AdminCharities from './pages/admin/AdminCharities'
import AdminWinners from './pages/admin/AdminWinners'
import AdminReports from './pages/admin/AdminReports'

// Guards
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import LoadingSpinner from './components/LoadingSpinner'

function App() {
  const { initialize, loading } = useAuthStore()

  useEffect(() => { initialize() }, [initialize])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <Router>
      <Routes>
        {/* ── Public ── */}
        <Route path="/" element={<HomePage />} />
        <Route path="/charities" element={<CharitiesPage />} />
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/subscribe" element={<SubscribePage />} />

        {/* ── Protected user ── */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/messages"  element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />

        {/* ── Admin ── */}
        <Route path="/admin"             element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/users"       element={<AdminRoute><AdminUsers /></AdminRoute>} />
        <Route path="/admin/draws"       element={<AdminRoute><AdminDraws /></AdminRoute>} />
        <Route path="/admin/charities"   element={<AdminRoute><AdminCharities /></AdminRoute>} />
        <Route path="/admin/winners"     element={<AdminRoute><AdminWinners /></AdminRoute>} />
        <Route path="/admin/reports"     element={<AdminRoute><AdminReports /></AdminRoute>} />

        {/* ── Catch all ── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
