import { useEffect } from 'react'
import { Heart, Plus } from 'lucide-react'
import { useCharitiesStore } from '@/stores/charitiesStore'
import AdminLayout from '@/components/AdminLayout'
import LoadingSpinner from '@/components/LoadingSpinner'

export default function AdminCharities() {
  const { charities, loadCharities, loading } = useCharitiesStore()

  useEffect(() => {
    loadCharities()
  }, [])

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Heart size={32} />
              Charity Management
            </h1>
            <p className="text-gray-600 mt-2">Manage partner charities and their content</p>
          </div>
          <button className="btn-primary">
            <Plus size={20} className="inline mr-2" />
            Add Charity
          </button>
        </div>

        <div className="card">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {charities.map((charity) => (
                <div key={charity.id} className="border rounded-lg p-4">
                  <img
                    src={charity.image_url}
                    alt={charity.name}
                    className="w-full h-32 object-cover rounded-lg mb-3"
                  />
                  <h3 className="font-bold text-gray-900 mb-2">{charity.name}</h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {charity.description}
                  </p>
                  <div className="flex gap-2">
                    <button className="flex-1 btn-secondary text-sm">Edit</button>
                    <button className="px-3 py-2 border rounded-lg hover:bg-gray-50">
                      {charity.featured ? '★' : '☆'}
                    </button>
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
