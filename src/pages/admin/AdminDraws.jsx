import { useEffect, useState } from 'react'
import { Trophy, Play, Eye } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function AdminDraws() {
  const [draws, setDraws] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDraws()
  }, [])

  const loadDraws = async () => {
    try {
      const { data, error } = await supabase
        .from('draws')
        .select('*')
        .order('draw_date', { ascending: false })

      if (error) throw error
      setDraws(data || [])
    } catch (error) {
      console.error('Error loading draws:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateDraw = async () => {
    // Simulate draw creation
    alert('Draw system implementation - generates random/algorithmic winning numbers')
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Trophy size={32} />
              Draw Management
            </h1>
            <p className="text-gray-600 mt-2">Configure and run monthly prize draws</p>
          </div>
          <button onClick={handleCreateDraw} className="btn-primary">
            <Play size={20} className="inline mr-2" />
            Create New Draw
          </button>
        </div>

        {/* Draw Configuration */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Draw Configuration</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Draw Type</label>
              <select className="input-field">
                <option value="random">Random (Lottery-style)</option>
                <option value="algorithmic">Algorithmic (Score-weighted)</option>
              </select>
            </div>
            <div>
              <label className="label">Draw Date</label>
              <input type="date" className="input-field" />
            </div>
          </div>
        </div>

        {/* Draws List */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Draws</h2>
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : draws.length === 0 ? (
            <div className="text-center py-12 text-gray-600">
              <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p>No draws created yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {draws.map((draw) => (
                <div key={draw.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-gray-900">
                        Draw - {format(new Date(draw.draw_date), 'MMMM dd, yyyy')}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        Type: {draw.draw_type} | Pool: £{draw.total_prize_pool}
                      </div>
                      <div className="text-sm text-gray-600">
                        Winning Numbers: {draw.winning_numbers.join(', ')}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      draw.status === 'published' ? 'bg-green-100 text-green-700' :
                      draw.status === 'simulated' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {draw.status}
                    </span>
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
