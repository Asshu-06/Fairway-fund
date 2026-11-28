import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Trophy, Users, TrendingUp, ArrowRight, Check } from 'lucide-react'
import { useCharitiesStore } from '@/stores/charitiesStore'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'

export default function HomePage() {
  const { featuredCharities, loadCharities } = useCharitiesStore()
  const [activeCharity, setActiveCharity] = useState(0)

  useEffect(() => {
    loadCharities()
  }, [])

  useEffect(() => {
    if (featuredCharities.length > 0) {
      const interval = setInterval(() => {
        setActiveCharity((prev) => (prev + 1) % featuredCharities.length)
      }, 5000)
      return () => clearInterval(interval)
    }
  }, [featuredCharities.length])

  const features = [
    {
      icon: Trophy,
      title: 'Win Monthly Prizes',
      description: 'Enter your golf scores and compete for cash prizes every month with our unique draw system.'
    },
    {
      icon: Heart,
      title: 'Support Causes',
      description: 'Choose a charity and contribute a portion of your subscription to make a real difference.'
    },
    {
      icon: TrendingUp,
      title: 'Track Performance',
      description: 'Monitor your golf scores and see your improvement over time with our simple tracking system.'
    },
    {
      icon: Users,
      title: 'Join the Community',
      description: 'Be part of a growing community that combines performance, competition, and charitable giving.'
    }
  ]

  const howItWorks = [
    { step: '01', title: 'Subscribe', description: 'Choose monthly or yearly plan and select your preferred charity' },
    { step: '02', title: 'Enter Scores', description: 'Submit your last 5 golf scores in Stableford format' },
    { step: '03', title: 'Join Monthly Draw', description: 'Automatically enter prize draws with chances to win' },
    { step: '04', title: 'Make Impact', description: 'Your subscription supports your chosen charity every month' }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-primary-50">
      <Navbar />

      {/* Demo Credentials Banner */}
      <div className="bg-gradient-to-r from-primary-600 to-accent-500 text-white py-3 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-center">
          <span className="font-semibold text-white/90 uppercase tracking-wide text-xs">🎮 Try the Demo</span>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="bg-white/20 rounded-lg px-4 py-1.5">
              <span className="font-semibold">👤 User: </span>
              <span className="font-mono">demo@fairwayfund.com</span>
              <span className="mx-2 opacity-60">|</span>
              <span className="font-mono">Demo@1234</span>
            </div>
            <div className="bg-white/20 rounded-lg px-4 py-1.5">
              <span className="font-semibold">🔧 Admin: </span>
              <span className="font-mono">admin@fairwayfund.com</span>
              <span className="mx-2 opacity-60">|</span>
              <span className="font-mono">Admin@1234</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                Play for Purpose.
                <span className="block text-primary-600">Win for Good.</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Track your golf performance, compete for monthly prizes, and support charities you care about—all in one platform.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/signup" className="btn-primary text-center">
                  Get Started <ArrowRight className="inline ml-2" size={20} />
                </Link>
                <Link to="/charities" className="btn-secondary text-center">
                  Explore Charities
                </Link>
              </div>
              <div className="mt-8 flex items-center gap-8">
                <div>
                  <div className="text-3xl font-bold text-gray-900">£50K+</div>
                  <div className="text-sm text-gray-600">Total Prize Pool</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-gray-900">5+</div>
                  <div className="text-sm text-gray-600">Partner Charities</div>
                </div>
              </div>
            </motion.div>

            {/* Right Column - Featured Charity Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              {featuredCharities.length > 0 && (
                <div className="relative bg-white rounded-2xl shadow-2xl overflow-hidden">
                  <div className="absolute top-4 right-4 bg-accent-500 text-white px-4 py-1 rounded-full text-sm font-semibold z-10">
                    Featured Charity
                  </div>
                  <img
                    src={featuredCharities[activeCharity]?.image_url}
                    alt={featuredCharities[activeCharity]?.name}
                    className="w-full h-64 object-cover"
                  />
                  <div className="p-6">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">
                      {featuredCharities[activeCharity]?.name}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {featuredCharities[activeCharity]?.description}
                    </p>
                    <Link to="/charities" className="text-primary-600 font-semibold hover:text-primary-700">
                      Learn More →
                    </Link>
                  </div>
                  <div className="flex gap-2 justify-center pb-4">
                    {featuredCharities.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveCharity(idx)}
                        className={`w-2 h-2 rounded-full transition-all ${
                          idx === activeCharity ? 'bg-primary-600 w-8' : 'bg-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-20 right-10 w-72 h-72 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float"></div>
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-accent-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" style={{ animationDelay: '2s' }}></div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why Digital Heroes?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              More than just a golf platform—it's a movement combining performance, competition, and charitable impact.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="card group hover:shadow-xl transition-all duration-300"
              >
                <div className="w-14 h-14 bg-primary-100 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-600 transition-colors duration-300">
                  <feature.icon className="text-primary-600 group-hover:text-white transition-colors duration-300" size={28} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-4 bg-gradient-to-br from-primary-50 to-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Get started in minutes and begin making an impact today.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {howItWorks.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="relative"
              >
                <div className="text-6xl font-bold text-primary-100 mb-4">{item.step}</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
                {idx < howItWorks.length - 1 && (
                  <div className="hidden lg:block absolute top-8 -right-4 text-primary-300">
                    <ArrowRight size={32} />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-6">
              Ready to Make a Difference?
            </h2>
            <p className="text-xl mb-8 text-primary-100">
              Join Digital Heroes today and be part of a community that plays for purpose.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/signup"
                className="px-8 py-4 bg-white text-primary-600 font-bold rounded-lg hover:bg-gray-100 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                Start Your Journey
              </Link>
              <Link
                to="/charities"
                className="px-8 py-4 bg-transparent border-2 border-white text-white font-bold rounded-lg hover:bg-white hover:text-primary-600 transition-all duration-200"
              >
                View Charities
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
