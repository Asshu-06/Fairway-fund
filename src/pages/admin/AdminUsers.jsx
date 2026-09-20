import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users, Search, Edit2, Save, X, ChevronDown, ChevronUp,
  CheckCircle, XCircle, Mail, Calendar, CreditCard, TrendingUp
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [expandedUser, setExpandedUser] = useState(null)
  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => { loadUsers() }, [])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadUsers = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          subscription:subscriptions(*),
          scores:golf_scores(id, score, date),
          charity_contribution:charity_contributions(percentage, charity:charities(name))
        `)
        .order('created_at', { ascending: false })
      if (error) throw error
      setUsers(data || [])
    } catch (err) {
      showToast('Failed to load users', 'error')
    } finally {
      setLoading(false)
    }
  }

  const startEdit = (user) => {
    setEditingUser(user.id)
    setEditForm({
      full_name: user.full_name || '',
      role: user.role || 'user',
      sub_status: user.subscription?.[0]?.status || 'inactive',
      plan_type: user.subscription?.[0]?.plan_type || 'monthly',
    })
  }

  const cancelEdit = () => { setEditingUser(null); setEditForm({}) }

  const saveUser = async (user) => {
    setSaving(true)
    try {
      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: editForm.full_name, role: editForm.role })
        .eq('id', user.id)
      if (profileError) throw profileError

      // Update or insert subscription
      if (user.subscription?.[0]) {
        const { error: subError } = await supabase
          .from('subscriptions')
          .update({ status: editForm.sub_status, plan_type: editForm.plan_type })
          .eq('user_id', user.id)
        if (subError) throw subError
      } else if (editForm.sub_status === 'active') {
        const now = new Date()
        const end = new Date(now)
        editForm.plan_type === 'yearly'
          ? end.setFullYear(end.getFullYear() + 1)
          : end.setMonth(end.getMonth() + 1)
        const { error: subError } = await supabase
          .from('subscriptions')
          .insert({
            user_id: user.id,
            plan_type: editForm.plan_type,
            status: 'active',
            current_period_start: now.toISOString(),
            current_period_end: end.toISOString()
          })
        if (subError) throw subError
      }

      showToast('User updated successfully')
      setEditingUser(null)
      await loadUsers()
    } catch (err) {
      showToast(err.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const deleteScore = async (scoreId, userId) => {
    if (!confirm('Delete this score?')) return
    const { error } = await supabase.from('golf_scores').delete().eq('id', scoreId)
    if (error) { showToast('Failed to delete score', 'error'); return }
    showToast('Score deleted')
    await loadUsers()
  }

  const filtered = users.filter(u => {
    const matchSearch =
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
    const sub = u.subscription?.[0]
    const matchStatus =
      filterStatus === 'all' ||
      (filterStatus === 'active' && sub?.status === 'active') ||
      (filterStatus === 'inactive' && (!sub || sub.status !== 'active')) ||
      (filterStatus === 'admin' && u.role === 'admin')
    return matchSearch && matchStatus
  })

  return (
    <AdminLayout>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-white font-semibold text-sm ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Users size={30} className="text-blue-500" /> User Management
            </h1>
            <p className="text-gray-500 mt-1">View profiles, edit scores, manage subscriptions</p>
          </div>
          <button onClick={loadUsers} className="btn-secondary text-sm">↻ Refresh</button>
        </div>

        {/* Filters */}
        <div className="card p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text" placeholder="Search by name or email..."
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="input-field pl-10 py-2"
            />
          </div>
          <select
            value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="input-field w-full sm:w-44 py-2"
          >
            <option value="all">All Users</option>
            <option value="active">Active Subs</option>
            <option value="inactive">Inactive</option>
            <option value="admin">Admins Only</option>
          </select>
        </div>

        {/* Summary row */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Users', value: users.length, color: 'text-blue-600' },
            { label: 'Active Subscriptions', value: users.filter(u => u.subscription?.[0]?.status === 'active').length, color: 'text-green-600' },
            { label: 'Admins', value: users.filter(u => u.role === 'admin').length, color: 'text-purple-600' },
          ].map(s => (
            <div key={s.label} className="card p-4 text-center">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Users list */}
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">No users found</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((user, idx) => {
              const sub = user.subscription?.[0]
              const isExpanded = expandedUser === user.id
              const isEditing = editingUser === user.id
              const scores = (user.scores || []).sort((a, b) => new Date(b.date) - new Date(a.date))

              return (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="card p-0 overflow-hidden"
                >
                  {/* Row */}
                  <div className="flex items-center gap-4 p-4">
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                      {(user.full_name || user.email || '?')[0].toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex flex-wrap gap-2">
                          <input
                            value={editForm.full_name}
                            onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))}
                            className="input-field py-1 text-sm w-40"
                            placeholder="Full name"
                          />
                          <select
                            value={editForm.role}
                            onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                            className="input-field py-1 text-sm w-28"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                          <select
                            value={editForm.sub_status}
                            onChange={e => setEditForm(f => ({ ...f, sub_status: e.target.value }))}
                            className="input-field py-1 text-sm w-28"
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="lapsed">Lapsed</option>
                          </select>
                          <select
                            value={editForm.plan_type}
                            onChange={e => setEditForm(f => ({ ...f, plan_type: e.target.value }))}
                            className="input-field py-1 text-sm w-28"
                          >
                            <option value="monthly">Monthly</option>
                            <option value="yearly">Yearly</option>
                          </select>
                        </div>
                      ) : (
                        <>
                          <div className="font-semibold text-gray-900 truncate">
                            {user.full_name || <span className="text-gray-400 italic">No name</span>}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center gap-1 truncate">
                            <Mail size={12} /> {user.email}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Badges */}
                    {!isEditing && (
                      <div className="hidden md:flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                          {user.role}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${sub?.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                          {sub?.status || 'no sub'}
                        </span>
                        <span className="text-xs text-gray-400 hidden lg:inline">
                          {scores.length}/5 scores
                        </span>
                        <span className="text-xs text-gray-400 hidden lg:inline">
                          {format(new Date(user.created_at), 'MMM d, yyyy')}
                        </span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {isEditing ? (
                        <>
                          <button onClick={() => saveUser(user)} disabled={saving}
                            className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors">
                            {saving ? <LoadingSpinner size="sm" /> : <Save size={16} />}
                          </button>
                          <button onClick={cancelEdit} className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors">
                            <X size={16} />
                          </button>
                        </>
                      ) : (
                        <button onClick={() => startEdit(user)} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors">
                          <Edit2 size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => setExpandedUser(isExpanded ? null : user.id)}
                        className="p-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded detail */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t bg-gray-50"
                      >
                        <div className="p-4 grid md:grid-cols-3 gap-4">
                          {/* Subscription detail */}
                          <div>
                            <h4 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
                              <CreditCard size={14} /> Subscription
                            </h4>
                            {sub ? (
                              <div className="space-y-1 text-sm">
                                <div className="flex justify-between"><span className="text-gray-500">Plan</span><span className="font-semibold capitalize">{sub.plan_type}</span></div>
                                <div className="flex justify-between"><span className="text-gray-500">Status</span>
                                  <span className={`font-semibold capitalize ${sub.status === 'active' ? 'text-green-600' : 'text-red-500'}`}>{sub.status}</span>
                                </div>
                                {sub.current_period_end && (
                                  <div className="flex justify-between"><span className="text-gray-500">Expires</span><span className="font-semibold">{format(new Date(sub.current_period_end), 'MMM d, yyyy')}</span></div>
                                )}
                              </div>
                            ) : (
                              <p className="text-sm text-gray-400">No subscription</p>
                            )}
                          </div>

                          {/* Golf scores */}
                          <div>
                            <h4 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
                              <TrendingUp size={14} /> Golf Scores ({scores.length}/5)
                            </h4>
                            {scores.length === 0 ? (
                              <p className="text-sm text-gray-400">No scores entered</p>
                            ) : (
                              <div className="space-y-1">
                                {scores.map(s => (
                                  <div key={s.id} className="flex items-center justify-between text-sm bg-white rounded-lg px-3 py-1.5">
                                    <div className="flex items-center gap-2">
                                      <span className="w-8 h-8 bg-primary-100 text-primary-700 rounded-lg flex items-center justify-center font-bold text-xs">{s.score}</span>
                                      <span className="text-gray-600">{format(new Date(s.date), 'MMM d, yyyy')}</span>
                                    </div>
                                    <button onClick={() => deleteScore(s.id, user.id)} className="text-red-400 hover:text-red-600 transition-colors">
                                      <X size={14} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Charity */}
                          <div>
                            <h4 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
                              <Heart size={14} className="text-red-500" /> Charity Contribution
                            </h4>
                            {user.charity_contribution?.[0] ? (
                              <div className="space-y-1 text-sm">
                                <div className="flex justify-between"><span className="text-gray-500">Charity</span><span className="font-semibold">{user.charity_contribution[0].charity?.name}</span></div>
                                <div className="flex justify-between"><span className="text-gray-500">Percentage</span><span className="font-semibold text-primary-600">{user.charity_contribution[0].percentage}%</span></div>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-400">No charity selected</p>
                            )}
                            <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
                              <Calendar size={12} /> Joined {format(new Date(user.created_at), 'MMM d, yyyy')}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
