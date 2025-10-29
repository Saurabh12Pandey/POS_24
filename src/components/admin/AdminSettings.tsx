import { useState } from 'react';
import { ShopConfig } from '../../lib/localdb';
import { Store, Key, Wifi } from 'lucide-react';

interface AdminSettingsProps {
  shopConfig: ShopConfig | null;
  onUpdate: () => void;
}

export default function AdminSettings({ shopConfig, onUpdate }: AdminSettingsProps) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Settings</h2>

      <div className="space-y-6">
        {/* Shop Information */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Store className="w-6 h-6 text-swiggy-600" />
            <h3 className="text-lg font-bold text-gray-800">Shop Information</h3>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-600">Shop Name</label>
              <p className="text-lg font-semibold text-gray-800">{shopConfig?.shop_name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">License Email</label>
              <p className="text-lg text-gray-800">{shopConfig?.license_email}</p>
            </div>
          </div>
        </div>

        {/* License Information */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Key className="w-6 h-6 text-swiggy-600" />
            <h3 className="text-lg font-bold text-gray-800">License Information</h3>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Contact Admin</strong> for license key and activation details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}