import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { localDB } from '../lib/localdb';

export default function LicenseExpiryModal() {
  const [showModal, setShowModal] = useState(false);
  const [licenseKey, setLicenseKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expiryInfo, setExpiryInfo] = useState<any>(null);

  useEffect(() => {
    checkLicenseExpiry();
  }, []);

  const checkLicenseExpiry = async () => {
    const result = await localDB.checkLicenseExpiry();
    if (result.isExpired) {
      setShowModal(true);
      setExpiryInfo(result);
    }
  };

  const handleReactivate = async () => {
    if (!licenseKey.trim()) {
      setError('Please enter license key');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await localDB.reactivateLicense(licenseKey);
      
      if (result.success) {
        alert(result.message);
        setShowModal(false);
        window.location.reload();
      } else {
        setError(result.message || 'Invalid license key');
      }
    } catch (err) {
      setError('Failed to reactivate license');
    } finally {
      setLoading(false);
    }
  };

  if (!showModal) return null;

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ 
        zIndex: 9999,
        pointerEvents: 'auto'
      }}
    >
      {/* Backdrop - blocks interaction with background */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        style={{ 
          pointerEvents: 'auto'
        }}
      />
      
      {/* Modal Content - fully interactive */}
      <div 
        className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative"
        style={{ 
          zIndex: 10000,
          pointerEvents: 'auto'
        }}
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">License Expired</h2>
          <p className="text-gray-600">
            Your license expired on {expiryInfo?.expiresAt && new Date(expiryInfo.expiresAt).toLocaleDateString()}
          </p>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-red-800">
            ⚠️ Your system access has been blocked. Please contact AECBYTE support to renew your license.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter New License Key
            </label>
            <input
              type="text"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent font-mono text-center"
              maxLength={19}
              style={{ 
                pointerEvents: 'auto',
                position: 'relative',
                zIndex: 1
              }}
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={handleReactivate}
            disabled={loading || !licenseKey.trim()}
            className="w-full bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            style={{ 
              pointerEvents: 'auto',
              position: 'relative',
              zIndex: 1
            }}
          >
            {loading ? 'Validating...' : 'Reactivate License'}
          </button>

          <p className="text-xs text-center text-gray-500">
            Contact: support@aecbyte.com | +91-XXXX-XXXXXX
          </p>
        </div>
      </div>
    </div>
  );
}