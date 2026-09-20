import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Heart, TrendingUp, Calendar, Award, DollarSign, LogOut } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { useScoresStore } from '@/stores/scoresStore'
import { useCharitiesStore } from '@/stores/charitiesStore'
import DashboardLayout from '@/components/DashboardLayout'
import ScoreEntryModal from '@/components/ScoreEntryModal'
import CharitySelectionModal from '@/components/CharitySelectionModal'
import LoadingSpinner from '@/components/LoadingSpinner'
import { format } from 'date-fns'

export default function DashboardPage() {
  const { user, profile, subscription } = useAuthStore()
  const { scores, loadScores } = useScoresStore()
  const { userContribution, loadUserContribution } = useCharitiesStore()
  
  const [showScoreModal, setShowScoreModal] = useState(false)
  const [showCharityModal, setShowCharityModal] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      if (user) {
        try {
          await Promise.all([
            loadScores(user.id),
            loadUserContribution(user.id)
          ])
        } catch (error) {
          console.error('Error loading dashboard data:', error)
        } finally {
          setLoading(false)
        }
      }
    }
    loadData()
  }, [user])

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      </DashboardLayout>
    )
  }

  const subscriptionStatus = subscription?.status || 'inactive'
  const nextBillingDate = subscription?.current_period_end
    ? format(new Date(subscription.current_period_end), 'MMM dd, yyyy')
    : 'N/A'

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-8 text-white"
        >
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, {profile?.full_name || 'Golfer'}!
          </h1>
          <p className="text-primary-100">
            Track your scores, manage your charity contributions, and check your prize winnings.
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-2">
              <Trophy className="text-primary-600" size={24} />
              <span className="text-xs text-gray-500">STATUS</span>
            </div>
            <div className="text-2xl font-bold text-gray-900 capitalize">{subscriptionStatus}</div>
            <div className="text-sm text-gray-600 mt-1">Subscription</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="text-green-600" size={24} />
              <span className="text-xs text-gray-500">SCORES</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{scores.length}/5</div>
            <div className="text-sm text-gray-600 mt-1">Scores Entered</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-2">
              <Heart className="text-red-600" size={24} />
              <span className="text-xs text-gray-500">CHARITY</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {userContribution?.percentage || 10}%
            </div>
            <div className="text-sm text-gray-600 mt-1">Contribution</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-2">
              <Award className="text-accent-600" size={24} />
              <span className="text-xs text-gray-500">WINNINGS</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">£0</div>
            <div className="text-sm text-gray-600 mt-1">Total Won</div>
          </motion.div>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Scores Section */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="card"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <TrendingUp size={24} />
                  My Golf Scores
                </h2>
                <button
                  onClick={() => setShowScoreModal(true)}
                  className="btn-primary"
                >
                  Add Score
                </button>
              </div>

              {scores.length === 0 ? (
                <div className="text-center py-12">
                  <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No scores entered yet</p>
                  <button
                    onClick={() => setShowScoreModal(true)}
                    className="btn-primary"
                  >
                    Enter Your First Score
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {scores.map((score, idx) => (
                    <div
                      key={score.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                          <span className="text-lg font-bold text-primary-600">{score.score}</span>
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">
                            {format(new Date(score.date), 'MMMM dd, yyyy')}
                          </div>
                          <div className="text-sm text-gray-600">Stableford Score</div>
                        </div>
                      </div>
                      <div className="text-sm text-gray-500">
                        #{idx + 1}
                      </div>
                    </div>
                  ))}
                  {scores.length < 5 && (
                    <div className="text-center py-4 text-sm text-gray-600">
                      Enter {5 - scores.length} more score{5 - scores.length !== 1 ? 's' : ''} to complete your profile
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Subscription Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="card"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Calendar size={20} />
                Subscription
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Plan</span>
                  <span className="font-semibold capitalize">
                    {subscription?.plan_type || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status</span>
                  <span className={`font-semibold capitalize ${
                    subscriptionStatus === 'active' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {subscriptionStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Next Billing</span>
                  <span className="font-semibold">{nextBillingDate}</span>
                </div>
              </div>
            </motion.div>

            {/* Charity Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="card"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Heart size={20} className="text-red-600" />
                My Charity
              </h3>
              {userContribution ? (
                <div>
                  <img
                    src={userContribution.charity.image_url}
                    alt={userContribution.charity.name}
                    className="w-full h-32 object-cover rounded-lg mb-3"
                  />
                  <h4 className="font-bold text-gray-900 mb-2">
                    {userContribution.charity.name}
                  </h4>
                  <p className="text-sm text-gray-600 mb-3">
                    {userContribution.charity.description}
                  </p>
                  <div className="bg-primary-50 rounded-lg p-3 mb-3">
                    <div className="text-sm text-gray-600 mb-1">Your Contribution</div>
                    <div className="text-2xl font-bold text-primary-600">
                      {userContribution.percentage}%
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCharityModal(true)}
                    className="w-full btn-secondary text-sm"
                  >
                    Change Charity
                  </button>
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-gray-600 mb-4">No charity selected</p>
                  <button
                    onClick={() => setShowCharityModal(true)}
                    className="btn-primary w-full"
                  >
                    Select Charity
                  </button>
                </div>
              )}
            </motion.div>

            {/* Upcoming Draw */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="card bg-gradient-to-br from-accent-50 to-accent-100 border-accent-200"
            >
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Trophy size={20} className="text-accent-600" />
                Next Draw
              </h3>
              <div className="text-center py-4">
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {format(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1), 'MMM dd')}
                </div>
                <div className="text-sm text-gray-600 mb-4">Monthly Draw Date</div>
                <div className="bg-white rounded-lg p-3">
                  <div className="text-sm text-gray-600 mb-1">Estimated Prize Pool</div>
                  <div className="text-2xl font-bold text-accent-600">£5,000</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showScoreModal && (
        <ScoreEntryModal
          onClose={() => setShowScoreModal(false)}
          onSuccess={() => {
            setShowScoreModal(false)
            loadScores(user.id)
          }}
        />
      )}

      {showCharityModal && (
        <CharitySelectionModal
          onClose={() => setShowCharityModal(false)}
          onSuccess={() => {
            setShowCharityModal(false)
            loadUserContribution(user.id)
          }}
        />
      )}
    </DashboardLayout>
  )
}
