import { useState } from 'react'
import { X, TrendingUp, AlertCircle } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useScoresStore } from '@/stores/scoresStore'
import { format } from 'date-fns'

export default function ScoreEntryModal({ onClose, onSuccess }) {
  const { user } = useAuthStore()
  const { addScore } = useScoresStore()
  
  const [score, setScore] = useState('')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const scoreValue = parseInt(score)
    if (scoreValue < 1 || scoreValue > 45) {
      setError('Score must be between 1 and 45 (Stableford format)')
      return
    }

    setLoading(true)
    try {
      await addScore(user.id, scoreValue, date)
      onSuccess()
    } catch (err) {
      setError(err.message || 'Failed to add score')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp size={24} className="text-primary-600" />
            Add Golf Score
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="score" className="label">
              Stableford Score (1-45)
            </label>
            <input
              id="score"
              type="number"
              min="1"
              max="45"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="input-field"
              placeholder="Enter your score"
              required
            />
            <p className="text-sm text-gray-600 mt-2">
              Enter your score in Stableford format (typical range: 15-40)
            </p>
          </div>

          <div>
            <label htmlFor="date" className="label">
              Date Played
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={format(new Date(), 'yyyy-MM-dd')}
              className="input-field"
              required
            />
            <p className="text-sm text-gray-600 mt-2">
              Only one score per date is allowed
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding...' : 'Add Score'}
            </button>
          </div>
        </form>

        <div className="mt-6 p-4 bg-primary-50 rounded-lg">
          <h3 className="font-semibold text-gray-900 mb-2">Scoring Info</h3>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>• Only your last 5 scores are kept</li>
            <li>• New scores replace the oldest automatically</li>
            <li>• Scores are used for monthly draw entries</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
