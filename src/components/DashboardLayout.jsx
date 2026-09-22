import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Home, Heart, LogOut, Menu, X, CreditCard, Bell, MessageSquare } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { supabase } from '@/lib/supabase'

export default function DashboardLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { profile, subscription, signOut, user } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  // Load unread message count
  useEffect(() => {
    if (!user) return
    loadUnreadCount()

    // Real-time listener for new messages
    const channel = supabase
      .channel('layout-messages')
      .on('postgres_changes', {
        event: '*', schema: 'public',
        table: 'winner_messages',
        filter: `user_id=eq.${user.id}`
      }, () => loadUnreadCount())
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user])

  const loadUnreadCount = async () => {
    if (!user) return
    const { count } = await supabase
      .from('winner_messages')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('read_by_user', false)
    setUnreadCount(count || 0)
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const nav = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Messages',  href: '/messages',  icon: MessageSquare, badge: unreadCount },
    { name: 'Charities', href: '/charities',  icon: Heart },
  ]

  const isActive = (href) => location.pathname === href

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <nav className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-center h-16">

            {/* Left */}
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100">
                {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
              <Link to="/" className="flex items-center gap-2">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-600 to-primary-700 rounded-lg flex items-center justify-center">
                  <Heart className="text-white" size={20} fill="white" />
                </div>
                <span className="font-bold text-gray-900 hidden sm:block">
                  Digital <span className="text-primary-600">Heroes</span>
                </span>
              </Link>
            </div>

            {/* Right */}
            <div className="flex items-center gap-2">
              {/* Subscription badge */}
              {subscription?.status === 'active' ? (
                <span className="hidden sm:inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 font-semibold px-3 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  Active
                </span>
              ) : (
                <Link to="/subscribe"
                  className="hidden sm:inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-700 font-semibold px-3 py-1 rounded-full hover:bg-amber-200 transition-colors">
                  <CreditCard size={12} /> Subscribe
                </Link>
              )}

              {/* ── Message Bell Icon ── */}
              <Link to="/messages"
                className="relative p-2 rounded-lg hover:bg-blue-50 transition-colors"
                title="Messages">
                <Bell size={20} className={unreadCount > 0 ? 'text-blue-600' : 'text-gray-400'} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              {/* User name */}
              <div className="text-right hidden sm:block">
                <div className="text-sm font-semibold text-gray-900 leading-tight">
                  {profile?.full_name || 'User'}
                </div>
                <div className="text-xs text-gray-400">{profile?.email}</div>
              </div>

              <button onClick={handleSignOut}
                className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                title="Sign Out">
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-16 left-0 bottom-0 w-56 bg-white border-r border-gray-200 z-30 transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <nav className="p-4 space-y-1">
          {nav.map(item => (
            <Link key={item.name} to={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-colors font-medium text-sm ${
                isActive(item.href)
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}>
              <item.icon size={18} />
              <span className="flex-1">{item.name}</span>
              {/* Unread badge in sidebar */}
              {item.badge > 0 && (
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isActive(item.href)
                    ? 'bg-white text-primary-600'
                    : 'bg-red-500 text-white'
                }`}>
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </Link>
          ))}

          {subscription?.status !== 'active' && (
            <Link to="/subscribe"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors font-medium text-sm">
              <CreditCard size={18} /> Subscribe
            </Link>
          )}
        </nav>
      </aside>

      {/* Main */}
      <main className="lg:pl-56 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
