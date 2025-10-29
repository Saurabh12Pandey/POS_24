import { useState, useEffect } from 'react';
import { User, Phone, Mail, Key, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { localDB } from '../../lib/localdb';

interface ShopConfig {
  shop_name: string;
  license_key: string;
  plan_type: string;
  license_email: string;
  activated_at: string;
}

export default function Profile() {
  const { user } = useAuth();
  const [shopConfig, setShopConfig] = useState<ShopConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadShopConfig();
  }, []);

  const loadShopConfig = async () => {
    try {
      const result = await localDB.executeQuery(
        'SELECT * FROM shop_config LIMIT 1'
      );

      if (result.success && result.data && result.data.length > 0) {
        setShopConfig(result.data[0] as ShopConfig);
      }
    } catch (error) {
      console.error('Error loading shop config:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Profile</h2>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-swiggy-500 to-swiggy-700 px-6 py-8">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center text-3xl font-bold text-swiggy-600 shadow-lg">
              {user?.profile_photo ? (
                <img
                  src={user.profile_photo}
                  alt={user.full_name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                getInitials(user?.full_name || 'U')
              )}
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white">{user?.full_name}</h3>
              <p className="text-swiggy-100 text-sm mt-1">
                {user?.role === 'admin' ? 'Administrator' : 'Counter Staff'}
              </p>
              <p className="text-swiggy-50 text-xs mt-2">User ID: {user?.user_id_display}</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-swiggy-100 flex items-center justify-center">
                <Mail className="w-5 h-5 text-swiggy-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium text-gray-800">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-swiggy-100 flex items-center justify-center">
                <Phone className="w-5 h-5 text-swiggy-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Phone Number</p>
                <p className="text-sm font-medium text-gray-800">
                  {user?.phone_number || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-swiggy-100 flex items-center justify-center">
                <Key className="w-5 h-5 text-swiggy-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">License Key</p>
                <p className="text-sm font-medium text-blue-600">
                  Contact Admin
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-swiggy-100 flex items-center justify-center">
                <User className="w-5 h-5 text-swiggy-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Role</p>
                <p className="text-sm font-medium text-gray-800 capitalize">
                  {user?.role}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {shopConfig && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-swiggy-100 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-swiggy-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800">Restaurant Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Restaurant Name</p>
              <p className="text-base font-medium text-gray-800 mt-1">
                {shopConfig.shop_name}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Subscription Plan</p>
              <p className="text-base font-medium text-gray-800 mt-1 capitalize">
                {shopConfig.plan_type}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Activated On</p>
              <p className="text-base font-medium text-gray-800 mt-1">
                {new Date(shopConfig.activated_at).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> To update your profile information, please contact support at support@aecbyte.com
        </p>
      </div>
    </div>
  );
}