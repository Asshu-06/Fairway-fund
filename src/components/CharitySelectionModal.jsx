import { useState, useEffect } from 'react'
import { X, Heart, AlertCircle, Search } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useCharitiesStore } from '@/stores/charitiesStore'
import LoadingSpinner from './LoadingSpinner'

export default function CharitySelectionModal({ onClose, onSuccess }) {
  const { user } = useAuthStore()
  const { charities, userContribution, loadCharities, setUserContribution, updateContributionPercentage } = useCharitiesStore()
  
  const [selectedCharityId, setSelectedCharityId] = useState('')
  const [percentage, setPercentage] = useState(10)
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        await loadCharities()
        if (userContribution) {
          setSelectedCharityId(userContribution.charity_id)
          setPercentage(userContribution.percentage)
        }
      } catch (err) {
        setError('Failed to load charities')
      } finally {
        setDataLoading(false)
      }
    }
    loadData()
  }, [])

  const filteredCharities = charities.filter(charity =>
    charity.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!selectedCharityId) {
      setError('Please select a charity')
      return
    }

    setLoading(true)
    try {
      if (userContribution && userContribution.charity_id === selectedCharityId) {
        // Just update percentage
        await updateContributionPercentage(user.id, percentage)
      } else {
        // Set new charity and percentage
        await setUserContribution(user.id, selectedCharityId, percentage)
      }
      onSuccess()
    } catch (err) {
      setError(err.message || 'Failed to update charity selection')
    } finally {
      setLoading(false)
    }
  }

  const selectedCharity = charities.find(c => c.id === selectedCharityId)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 my-8 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Heart size={24} className="text-red-600" />
            Select Your Charity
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

        {dataLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search charities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>

            {/* Charity Selection */}
            <div className="max-h-96 overflow-y-auto space-y-3">
              {filteredCharities.length === 0 ? (
                <p className="text-center text-gray-600 py-8">No charities found</p>
              ) : (
                filteredCharities.map((charity) => (
                  <label
                    key={charity.id}
                    className={`block p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedCharityId === charity.id
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <input
                        type="radio"
                        name="charity"
                        value={charity.id}
                        checked={selectedCharityId === charity.id}
                        onChange={(e) => setSelectedCharityId(e.target.value)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <img
                          src={charity.image_url}
                          alt={charity.name}
                          className="w-full h-32 object-cover rounded-lg mb-3"
                        />
                        <h3 className="font-bold text-gray-900 mb-1">{charity.name}</h3>
                        <p className="text-sm text-gray-600">{charity.description}</p>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>

            {/* Contribution Percentage */}
            <div>
              <label htmlFor="percentage" className="label">
                Contribution Percentage: {percentage}%
              </label>
              <input
                id="percentage"
                type="range"
                min="10"
                max="100"
                value={percentage}
                onChange={(e) => setPercentage(parseInt(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-gray-600 mt-2">
                <span>10% (Minimum)</span>
                <span>100% (Maximum)</span>
              </div>
              {selectedCharity && (
                <div className="mt-4 p-4 bg-primary-50 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">{percentage}%</span> of your subscription will support{' '}
                    <span className="font-semibold">{selectedCharity.name}</span>
                  </p>
                </div>
              )}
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
                disabled={loading || !selectedCharityId}
                className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Save Selection'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
