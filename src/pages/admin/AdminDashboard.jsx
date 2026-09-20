import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, DollarSign, Heart, Trophy, TrendingUp, Calendar } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSubscriptions: 0,
    totalPrizePool: 0,
    totalCharityContributions: 0,
    totalCharities: 0,
    pendingWinners: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      // Total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

      // Active subscriptions
      const { count: activeSubscriptions } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')

      // Total charities
      const { count: totalCharities } = await supabase
        .from('charities')
        .select('*', { count: 'exact', head: true })
        .eq('active', true)

      // Pending winners
      const { count: pendingWinners } = await supabase
        .from('winners')
        .select('*', { count: 'exact', head: true })
        .eq('verification_status', 'pending')

      // Calculate estimated prize pool (£10 per active subscription * 40%)
      const totalPrizePool = (activeSubscriptions || 0) * 10 * 0.4

      // Calculate estimated charity contributions (£10 per active subscription * 10% minimum)
      const totalCharityContributions = (activeSubscriptions || 0) * 10 * 0.1

      setStats({
        totalUsers: totalUsers || 0,
        activeSubscriptions: activeSubscriptions || 0,
        totalPrizePool,
        totalCharityContributions,
        totalCharities: totalCharities || 0,
        pendingWinners: pendingWinners || 0
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      title: 'Active Subscriptions',
      value: stats.activeSubscriptions,
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Prize Pool',
      value: `£${stats.totalPrizePool.toFixed(2)}`,
      icon: Trophy,
      color: 'text-accent-600',
      bgColor: 'bg-accent-100'
    },
    {
      title: 'Charity Contributions',
      value: `£${stats.totalCharityContributions.toFixed(2)}`,
      icon: Heart,
      color: 'text-red-600',
      bgColor: 'bg-red-100'
    },
    {
      title: 'Active Charities',
      value: stats.totalCharities,
      icon: Heart,
      color: 'text-pink-600',
      bgColor: 'bg-pink-100'
    },
    {
      title: 'Pending Verifications',
      value: stats.pendingWinners,
      icon: Calendar,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    }
  ]

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">
            Welcome to the Digital Heroes admin panel. Monitor platform activity and manage operations.
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {statCards.map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="card"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 ${stat.bgColor} rounded-xl flex items-center justify-center`}>
                  <stat.icon className={stat.color} size={24} />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</div>
              <div className="text-sm text-gray-600">{stat.title}</div>
            </motion.div>
          ))}
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card"
        >
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="/admin/users"
              className="p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Users className="text-blue-600 mb-2" size={24} />
              <div className="font-semibold text-gray-900">Manage Users</div>
            </a>
            <a
              href="/admin/draws"
              className="p-4 bg-accent-50 rounded-lg hover:bg-accent-100 transition-colors"
            >
              <Trophy className="text-accent-600 mb-2" size={24} />
              <div className="font-semibold text-gray-900">Run Draw</div>
            </a>
            <a
              href="/admin/charities"
              className="p-4 bg-pink-50 rounded-lg hover:bg-pink-100 transition-colors"
            >
              <Heart className="text-pink-600 mb-2" size={24} />
              <div className="font-semibold text-gray-900">Manage Charities</div>
            </a>
            <a
              href="/admin/winners"
              className="p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <Trophy className="text-green-600 mb-2" size={24} />
              <div className="font-semibold text-gray-900">Verify Winners</div>
            </a>
          </div>
        </motion.div>

        {/* Recent Activity Placeholder */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="card"
        >
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
          <div className="text-center py-12 text-gray-600">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p>Activity log coming soon</p>
          </div>
        </motion.div>
      </div>
    </AdminLayout>
  )
}
