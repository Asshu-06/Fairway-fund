import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Heart, Search, Globe, Calendar } from 'lucide-react'
import { useCharitiesStore } from '@/stores/charitiesStore'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import LoadingSpinner from '@/components/LoadingSpinner'

export default function CharitiesPage() {
  const { charities, featuredCharities, loadCharities, loading } = useCharitiesStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredCharities, setFilteredCharities] = useState([])

  useEffect(() => {
    loadCharities()
  }, [])

  useEffect(() => {
    if (searchTerm) {
      setFilteredCharities(
        charities.filter(charity =>
          charity.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          charity.description?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    } else {
      setFilteredCharities(charities)
    }
  }, [searchTerm, charities])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-primary-50">
      <Navbar />

      {/* Hero Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Heart className="w-16 h-16 mx-auto mb-6" fill="white" />
            <h1 className="text-5xl font-bold mb-6">Our Partner Charities</h1>
            <p className="text-xl text-primary-100 max-w-2xl mx-auto">
              Every subscription supports a cause you believe in. Choose your charity and make a lasting impact through golf.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Search Section */}
      <section className="py-8 px-4 bg-white border-b">
        <div className="max-w-7xl mx-auto">
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search charities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
            />
          </div>
        </div>
      </section>

      {/* Featured Charities Section */}
      {featuredCharities.length > 0 && !searchTerm && (
        <section className="py-12 px-4">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Featured Charities</h2>
            <div className="grid md:grid-cols-2 gap-8">
              {featuredCharities.map((charity, idx) => (
                <motion.div
                  key={charity.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="card hover:shadow-2xl transition-all duration-300"
                >
                  <div className="relative">
                    <img
                      src={charity.image_url}
                      alt={charity.name}
                      className="w-full h-48 object-cover rounded-lg mb-4"
                    />
                    <div className="absolute top-4 right-4 bg-accent-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                      Featured
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{charity.name}</h3>
                  <p className="text-gray-600 mb-4">{charity.description}</p>
                  
                  {charity.upcoming_events && charity.upcoming_events.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                        <Calendar size={16} />
                        Upcoming Events
                      </div>
                      <ul className="space-y-1">
                        {charity.upcoming_events.map((event, i) => (
                          <li key={i} className="text-sm text-gray-600 pl-4">• {event}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {charity.website_url && (
                    <a
                      href={charity.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-semibold"
                    >
                      <Globe size={16} />
                      Visit Website
                    </a>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All Charities Section */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">
            {searchTerm ? 'Search Results' : 'All Charities'}
          </h2>

          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredCharities.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 text-lg">No charities found matching your search.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCharities.filter(c => !c.featured).map((charity, idx) => (
                <motion.div
                  key={charity.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  className="card hover:shadow-xl transition-all duration-300"
                >
                  <img
                    src={charity.image_url}
                    alt={charity.name}
                    className="w-full h-40 object-cover rounded-lg mb-4"
                  />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{charity.name}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">{charity.description}</p>
                  
                  {charity.website_url && (
                    <a
                      href={charity.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-semibold text-sm"
                    >
                      <Globe size={14} />
                      Learn More
                    </a>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  )
}
