import { Link } from 'react-router-dom'
import { Heart, Mail, Globe } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-lg flex items-center justify-center">
                <Heart className="text-white" size={24} fill="white" />
              </div>
              <span className="text-xl font-bold text-white">
                Digital <span className="text-primary-500">Heroes</span>
              </span>
            </div>
            <p className="text-sm">
              Play for purpose. Win for good. Making a difference through golf.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-white font-semibold mb-4">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/charities" className="hover:text-primary-500 transition-colors">
                  Charities
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-primary-500 transition-colors">
                  Get Started
                </Link>
              </li>
              <li>
                <Link to="/signin" className="hover:text-primary-500 transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white font-semibold mb-4">Support</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="mailto:support@digitalheroes.co.in" className="hover:text-primary-500 transition-colors flex items-center gap-2">
                  <Mail size={16} /> Contact Us
                </a>
              </li>
              <li>
                <a href="https://digitalheroes.co.in" className="hover:text-primary-500 transition-colors flex items-center gap-2">
                  <Globe size={16} /> Website
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-white font-semibold mb-4">Legal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#" className="hover:text-primary-500 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-primary-500 transition-colors">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 text-center text-sm">
          <p>&copy; {new Date().getFullYear()} Digital Heroes. All rights reserved.</p>
          <p className="mt-2 text-gray-500">
            Sample Assignment - Selection Process Only
          </p>
        </div>
      </div>
    </footer>
  )
}
