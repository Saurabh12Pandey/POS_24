import { useState } from 'react';
import { Shield, Users } from 'lucide-react';

interface RoleSelectionPageProps {
  shopName: string;
  onRoleSelect: (role: 'admin' | 'counter') => void;
}

export default function RoleSelectionPage({ shopName, onRoleSelect }: RoleSelectionPageProps) {
  const [selectedRole, setSelectedRole] = useState<'admin' | 'counter' | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-orange-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {shopName || 'AECBYTE POSH'}
          </h1>
          <p className="text-gray-600">Select your login type</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Admin Login */}
          <div
            onClick={() => setSelectedRole('admin')}
            className={`cursor-pointer p-8 rounded-xl border-2 transition-all ${
              selectedRole === 'admin'
                ? 'border-orange-600 bg-orange-50 shadow-lg'
                : 'border-gray-200 hover:border-orange-300 hover:shadow-md'
            }`}
          >
            <div className="flex flex-col items-center text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
                selectedRole === 'admin' ? 'bg-orange-600' : 'bg-orange-100'
              }`}>
                <Shield className={`w-10 h-10 ${
                  selectedRole === 'admin' ? 'text-white' : 'text-orange-600'
                }`} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Admin</h3>
              <p className="text-gray-600 mb-4">
                Full system access and management
              </p>
              <ul className="text-left text-sm text-gray-600 space-y-2">
                <li>• Manage products & inventory</li>
                <li>• User management</li>
                <li>• Analytics & reports</li>
                <li>• Settings & configuration</li>
              </ul>
            </div>
          </div>

          {/* Counter Login */}
          <div
            onClick={() => setSelectedRole('counter')}
            className={`cursor-pointer p-8 rounded-xl border-2 transition-all ${
              selectedRole === 'counter'
                ? 'border-orange-600 bg-orange-50 shadow-lg'
                : 'border-gray-200 hover:border-orange-300 hover:shadow-md'
            }`}
          >
            <div className="flex flex-col items-center text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
                selectedRole === 'counter' ? 'bg-orange-600' : 'bg-blue-100'
              }`}>
                <Users className={`w-10 h-10 ${
                  selectedRole === 'counter' ? 'text-white' : 'text-blue-600'
                }`} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Counter</h3>
              <p className="text-gray-600 mb-4">
                Point of sale operations
              </p>
              <ul className="text-left text-sm text-gray-600 space-y-2">
                <li>• Process sales & billing</li>
                <li>• Product selection</li>
                <li>• Payment processing</li>
                <li>• Transaction history</li>
              </ul>
            </div>
          </div>
        </div>

        <button
          onClick={() => selectedRole && onRoleSelect(selectedRole)}
          disabled={!selectedRole}
          className="w-full bg-orange-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Continue to Login
        </button>

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            © 2025 AECBYTE. All rights reserved www.aecbyte.com.
          </p>
        </div>
      </div>
    </div>
  );
}