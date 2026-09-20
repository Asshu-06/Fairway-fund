import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, Heart, LogIn, User } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { user, profile, signOut } = useAuthStore()

  const handleSignOut = async () => {
    await signOut()
    setMobileMenuOpen(false)
  }

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-lg flex items-center justify-center">
              <Heart className="text-white" size={24} fill="white" />
            </div>
            <span className="text-xl font-bold text-gray-900">
              Digital <span className="text-primary-600">Heroes</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/charities" className="text-gray-600 hover:text-primary-600 font-medium transition-colors">
              Charities
            </Link>
            {user ? (
              <>
                {profile?.role === 'admin' ? (
                  <Link to="/admin" className="text-gray-600 hover:text-primary-600 font-medium transition-colors">
                    Admin
                  </Link>
                ) : (
                  <Link to="/dashboard" className="text-gray-600 hover:text-primary-600 font-medium transition-colors">
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="text-gray-600 hover:text-primary-600 font-medium transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/signin" className="text-gray-600 hover:text-primary-600 font-medium transition-colors">
                  Sign In
                </Link>
                <Link to="/signup" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t">
            <div className="flex flex-col space-y-4">
              <Link
                to="/charities"
                onClick={() => setMobileMenuOpen(false)}
                className="text-gray-600 hover:text-primary-600 font-medium transition-colors"
              >
                Charities
              </Link>
              {user ? (
                <>
                  {profile?.role === 'admin' ? (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-gray-600 hover:text-primary-600 font-medium transition-colors"
                    >
                      Admin
                    </Link>
                  ) : (
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-gray-600 hover:text-primary-600 font-medium transition-colors"
                    >
                      Dashboard
                    </Link>
                  )}
                  <button
                    onClick={handleSignOut}
                    className="text-left text-gray-600 hover:text-primary-600 font-medium transition-colors"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/signin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-gray-600 hover:text-primary-600 font-medium transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-primary inline-block text-center"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
