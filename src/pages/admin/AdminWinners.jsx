import { useEffect, useState } from 'react'
import { Award, Check, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'

export default function AdminWinners() {
  const [winners, setWinners] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadWinners()
  }, [])

  const loadWinners = async () => {
    try {
      const { data, error } = await supabase
        .from('winners')
        .select(`
          *,
          user:profiles(*),
          draw:draws(*)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setWinners(data || [])
    } catch (error) {
      console.error('Error loading winners:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Award size={32} />
            Winner Verification
          </h1>
          <p className="text-gray-600 mt-2">Review and verify prize winners</p>
        </div>

        <div className="card">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : winners.length === 0 ? (
            <div className="text-center py-12 text-gray-600">
              <Award className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p>No winners to verify</p>
            </div>
          ) : (
            <div className="space-y-4">
              {winners.map((winner) => (
                <div key={winner.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-gray-900">
                        {winner.user?.full_name || 'User'}
                      </div>
                      <div className="text-sm text-gray-600">
                        {winner.match_type} | Prize: £{winner.prize_amount}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200">
                        <Check size={20} />
                      </button>
                      <button className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200">
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
