import { BarChart3 } from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'

export default function AdminReports() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 size={32} />
            Reports & Analytics
          </h1>
          <p className="text-gray-600 mt-2">View platform statistics and generate reports</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">User Analytics</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">New Users (This Month)</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Active Subscriptions</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Retention Rate</span>
                <span className="font-semibold">0%</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Financial Overview</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Monthly Revenue</span>
                <span className="font-semibold">£0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Prize Pool</span>
                <span className="font-semibold">£0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Charity Contributions</span>
                <span className="font-semibold">£0</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Draw Statistics</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Draws</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Winners</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Prizes Awarded</span>
                <span className="font-semibold">£0</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Charity Impact</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Active Charities</span>
                <span className="font-semibold">5</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Contributions</span>
                <span className="font-semibold">£0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Avg. Contribution %</span>
                <span className="font-semibold">10%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
