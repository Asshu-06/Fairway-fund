import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, Users, Trophy, Heart, DollarSign, TrendingUp, RefreshCw, Download } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'

export default function AdminReports() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadReport() }, [])

  const loadReport = async () => {
    setLoading(true)
    try {
      const now = new Date()
      const monthStart = startOfMonth(now).toISOString()
      const monthEnd = endOfMonth(now).toISOString()

      const [
        { count: totalUsers },
        { count: newUsersThisMonth },
        { count: activeSubs },
        { count: monthlySubs },
        { count: yearlySubs },
        { count: cancelledSubs },
        { count: totalCharities },
        { data: charityContribs },
        { count: totalDraws },
        { count: publishedDraws },
        { data: winnerData },
        { data: topCharities },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', monthStart),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('plan_type', 'monthly').eq('status', 'active'),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('plan_type', 'yearly').eq('status', 'active'),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'cancelled'),
        supabase.from('charities').select('*', { count: 'exact', head: true }).eq('active', true),
        supabase.from('charity_contributions').select('percentage, charity:charities(name)'),
        supabase.from('draws').select('*', { count: 'exact', head: true }),
        supabase.from('draws').select('*', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('winners').select('prize_amount, payment_status, verification_status, match_type'),
        supabase.from('charity_contributions').select('charity_id, charity:charities(name)').limit(1000),
      ])

      // Revenue calculations
      const monthlyRevenue = (monthlySubs || 0) * 10 + (yearlySubs || 0) * (100 / 12)
      const totalPrizePool = monthlyRevenue * 0.40
      const totalCharityPool = (charityContribs || []).reduce((sum, c) => {
        const base = 10 // estimate per subscriber
        return sum + base * (c.percentage / 100)
      }, 0)

      // Winner stats
      const allWinners = winnerData || []
      const totalPrizeAwarded = allWinners.filter(w => w.payment_status === 'paid')
        .reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0)
      const pendingPrize = allWinners.filter(w => w.payment_status === 'pending' && w.verification_status === 'approved')
        .reduce((s, w) => s + parseFloat(w.prize_amount || 0), 0)

      // Match type breakdown
      const matchBreakdown = {
        '5-match': allWinners.filter(w => w.match_type === '5-match').length,
        '4-match': allWinners.filter(w => w.match_type === '4-match').length,
        '3-match': allWinners.filter(w => w.match_type === '3-match').length,
      }

      // Top charities by subscriber count
      const charityCounts = {}
      ;(topCharities || []).forEach(c => {
        const name = c.charity?.name || 'Unknown'
        charityCounts[name] = (charityCounts[name] || 0) + 1
      })
      const topCharityList = Object.entries(charityCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)

      setData({
        totalUsers, newUsersThisMonth,
        activeSubs, monthlySubs, yearlySubs, cancelledSubs,
        monthlyRevenue, totalPrizePool, totalCharityPool,
        totalCharities, totalDraws, publishedDraws,
        totalPrizeAwarded, pendingPrize,
        totalWinners: allWinners.length,
        matchBreakdown,
        topCharityList,
      })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const Section = ({ title, icon: Icon, color, children }) => (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
      <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Icon size={20} className={color} /> {title}
      </h2>
      {children}
    </motion.div>
  )

  const Row = ({ label, value, highlight }) => (
    <div className="flex justify-between items-center py-2.5 border-b last:border-0">
      <span className="text-gray-600 text-sm">{label}</span>
      <span className={`font-bold text-sm ${highlight ? 'text-primary-600 text-base' : 'text-gray-900'}`}>{value}</span>
    </div>
  )

  if (loading) return <AdminLayout><div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div></AdminLayout>

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <BarChart3 size={30} className="text-purple-500" /> Reports & Analytics
            </h1>
            <p className="text-gray-500 mt-1">Platform-wide statistics as of {format(new Date(), 'MMMM d, yyyy')}</p>
          </div>
          <button onClick={loadReport} className="btn-secondary text-sm flex items-center gap-1">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Top summary bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: data.totalUsers, icon: Users, color: 'bg-blue-100 text-blue-600' },
            { label: 'Active Subscriptions', value: data.activeSubs, icon: TrendingUp, color: 'bg-green-100 text-green-600' },
            { label: 'Est. Monthly Revenue', value: `£${data.monthlyRevenue.toFixed(2)}`, icon: DollarSign, color: 'bg-amber-100 text-amber-600' },
            { label: 'Total Prize Awarded', value: `£${data.totalPrizeAwarded.toFixed(2)}`, icon: Trophy, color: 'bg-purple-100 text-purple-600' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="card p-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${s.color}`}>
                <s.icon size={20} />
              </div>
              <div className="text-2xl font-bold text-gray-900">{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">

          {/* User analytics */}
          <Section title="User Analytics" icon={Users} color="text-blue-500">
            <Row label="Total Users" value={data.totalUsers} />
            <Row label="New Users This Month" value={data.newUsersThisMonth} />
            <Row label="Active Subscriptions" value={data.activeSubs} highlight />
            <Row label="Monthly Plan Subscribers" value={data.monthlySubs} />
            <Row label="Yearly Plan Subscribers" value={data.yearlySubs} />
            <Row label="Cancelled Subscriptions" value={data.cancelledSubs} />
          </Section>

          {/* Financial overview */}
          <Section title="Financial Overview" icon={DollarSign} color="text-amber-500">
            <Row label="Est. Monthly Revenue" value={`£${data.monthlyRevenue.toFixed(2)}`} highlight />
            <Row label="Total Prize Pool (est.)" value={`£${data.totalPrizePool.toFixed(2)}`} />
            <Row label="Jackpot Tier (40%)" value={`£${(data.totalPrizePool * 0.40).toFixed(2)}`} />
            <Row label="4-Match Tier (35%)" value={`£${(data.totalPrizePool * 0.35).toFixed(2)}`} />
            <Row label="3-Match Tier (25%)" value={`£${(data.totalPrizePool * 0.25).toFixed(2)}`} />
            <Row label="Total Prizes Paid Out" value={`£${data.totalPrizeAwarded.toFixed(2)}`} />
            <Row label="Prizes Pending Payment" value={`£${data.pendingPrize.toFixed(2)}`} />
          </Section>

          {/* Draw statistics */}
          <Section title="Draw Statistics" icon={Trophy} color="text-amber-500">
            <Row label="Total Draws Created" value={data.totalDraws} />
            <Row label="Published Draws" value={data.publishedDraws} />
            <Row label="Total Winners" value={data.totalWinners} highlight />
            <Row label="5-Number Match Winners" value={data.matchBreakdown['5-match']} />
            <Row label="4-Number Match Winners" value={data.matchBreakdown['4-match']} />
            <Row label="3-Number Match Winners" value={data.matchBreakdown['3-match']} />
          </Section>

          {/* Charity impact */}
          <Section title="Charity Impact" icon={Heart} color="text-pink-500">
            <Row label="Active Partner Charities" value={data.totalCharities} />
            <div className="mt-3">
              <div className="text-sm font-semibold text-gray-700 mb-2">Top Charities by Subscribers</div>
              {data.topCharityList.length === 0 ? (
                <p className="text-sm text-gray-400">No contributions yet</p>
              ) : (
                <div className="space-y-2">
                  {data.topCharityList.map(([name, count], i) => (
                    <div key={name} className="flex items-center gap-3">
                      <div className="text-sm font-bold text-gray-400 w-4">{i + 1}</div>
                      <div className="flex-1">
                        <div className="flex justify-between text-sm mb-0.5">
                          <span className="font-semibold text-gray-800 truncate">{name}</span>
                          <span className="text-gray-500 ml-2">{count} subscribers</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full">
                          <div
                            className="h-1.5 bg-primary-500 rounded-full transition-all"
                            style={{ width: `${(count / (data.topCharityList[0][1] || 1)) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

        </div>
      </div>
    </AdminLayout>
  )
}
