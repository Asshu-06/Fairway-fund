import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Users, Trophy, Heart, Award, BarChart3,
  TrendingUp, AlertCircle, CheckCircle, Clock, DollarSign
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [recentUsers, setRecentUsers] = useState([])
  const [pendingWinners, setPendingWinners] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    try {
      const [
        { count: totalUsers },
        { count: activeSubscriptions },
        { count: totalCharities },
        { count: pendingVerifications },
        { count: totalDraws },
        { data: recentUsersData },
        { data: pendingWinnersData },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('charities').select('*', { count: 'exact', head: true }).eq('active', true),
        supabase.from('winners').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
        supabase.from('draws').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('id, full_name, email, role, created_at').order('created_at', { ascending: false }).limit(5),
        supabase.from('winners').select('*, user:profiles(full_name, email), draw:draws(draw_date)').eq('verification_status', 'pending').order('created_at', { ascending: false }).limit(5),
      ])

      const prizePool = (activeSubscriptions || 0) * 10 * 0.40
      const charityTotal = (activeSubscriptions || 0) * 10 * 0.10

      setStats({
        totalUsers: totalUsers || 0,
        activeSubscriptions: activeSubscriptions || 0,
        totalCharities: totalCharities || 0,
        pendingVerifications: pendingVerifications || 0,
        totalDraws: totalDraws || 0,
        prizePool,
        charityTotal,
      })
      setRecentUsers(recentUsersData || [])
      setPendingWinners(pendingWinnersData || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers, icon: Users, color: 'blue', href: '/admin/users' },
    { label: 'Active Subscriptions', value: stats?.activeSubscriptions, icon: TrendingUp, color: 'green', href: '/admin/users' },
    { label: 'Prize Pool (Est.)', value: `£${(stats?.prizePool || 0).toFixed(2)}`, icon: Trophy, color: 'amber', href: '/admin/draws' },
    { label: 'Charity Contributions', value: `£${(stats?.charityTotal || 0).toFixed(2)}`, icon: Heart, color: 'pink', href: '/admin/charities' },
    { label: 'Active Charities', value: stats?.totalCharities, icon: Heart, color: 'rose', href: '/admin/charities' },
    { label: 'Pending Verifications', value: stats?.pendingVerifications, icon: AlertCircle, color: 'red', href: '/admin/winners' },
    { label: 'Total Draws Run', value: stats?.totalDraws, icon: Award, color: 'purple', href: '/admin/draws' },
    { label: 'Reports', value: 'View', icon: BarChart3, color: 'gray', href: '/admin/reports' },
  ]

  const colorMap = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    amber: 'bg-amber-100 text-amber-600',
    pink: 'bg-pink-100 text-pink-600',
    rose: 'bg-rose-100 text-rose-600',
    red: 'bg-red-100 text-red-600',
    purple: 'bg-purple-100 text-purple-600',
    gray: 'bg-gray-100 text-gray-600',
  }

  if (loading) return <AdminLayout><div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div></AdminLayout>

  return (
    <AdminLayout>
      <div className="space-y-8">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">Full platform control — users, draws, charities, winners, reports.</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link to={card.href} className="block card hover:shadow-xl transition-all duration-200 group">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colorMap[card.color]}`}>
                  <card.icon size={20} />
                </div>
                <div className="text-2xl font-bold text-gray-900 group-hover:text-primary-600 transition-colors">
                  {card.value ?? '—'}
                </div>
                <div className="text-xs text-gray-500 mt-1">{card.label}</div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Two column: recent users + pending winners */}
        <div className="grid lg:grid-cols-2 gap-6">

          {/* Recent Signups */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Users size={20} className="text-blue-500" /> Recent Signups
              </h2>
              <Link to="/admin/users" className="text-sm text-primary-600 hover:underline">View all →</Link>
            </div>
            {recentUsers.length === 0 ? (
              <p className="text-gray-400 text-sm py-6 text-center">No users yet</p>
            ) : (
              <div className="space-y-3">
                {recentUsers.map(u => (
                  <div key={u.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{u.full_name || '—'}</div>
                      <div className="text-xs text-gray-500">{u.email}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                      <div className="text-xs text-gray-400 mt-1">{format(new Date(u.created_at), 'MMM d, yyyy')}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Pending Verifications */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <AlertCircle size={20} className="text-red-500" /> Pending Verifications
              </h2>
              <Link to="/admin/winners" className="text-sm text-primary-600 hover:underline">View all →</Link>
            </div>
            {pendingWinners.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-gray-400">
                <CheckCircle size={36} className="mb-2 text-green-300" />
                <p className="text-sm">All clear — no pending verifications</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingWinners.map(w => (
                  <div key={w.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{w.user?.full_name || '—'}</div>
                      <div className="text-xs text-gray-500">{w.match_type} · £{parseFloat(w.prize_amount).toFixed(2)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">Pending</span>
                      <Link to="/admin/winners" className="text-xs text-primary-600 hover:underline">Review</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Manage Users', icon: Users, href: '/admin/users', color: 'bg-blue-50 hover:bg-blue-100 text-blue-700' },
              { label: 'Run Draw', icon: Trophy, href: '/admin/draws', color: 'bg-amber-50 hover:bg-amber-100 text-amber-700' },
              { label: 'Add Charity', icon: Heart, href: '/admin/charities', color: 'bg-pink-50 hover:bg-pink-100 text-pink-700' },
              { label: 'Verify Winners', icon: Award, href: '/admin/winners', color: 'bg-green-50 hover:bg-green-100 text-green-700' },
              { label: 'View Reports', icon: BarChart3, href: '/admin/reports', color: 'bg-purple-50 hover:bg-purple-100 text-purple-700' },
            ].map(a => (
              <Link key={a.label} to={a.href} className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-all ${a.color}`}>
                <a.icon size={24} />
                <span className="text-sm font-semibold text-center">{a.label}</span>
              </Link>
            ))}
          </div>
        </motion.div>

      </div>
    </AdminLayout>
  )
}
