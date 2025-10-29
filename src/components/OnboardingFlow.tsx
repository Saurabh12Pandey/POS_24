import { useState } from 'react';
import { Store, Check, CreditCard, ArrowLeft, Key } from 'lucide-react';
import { localDB } from '../lib/localdb';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const PLANS = [
  {
    id: 'basic',
    name: 'Basic Plan',
    price: 6999,
    maxUsers: 2,
    features: [
      'Up to 50 products',
      'Up to 2 users',
      'Product photos & descriptions',
      'Basic billing & invoicing',
      'GST calculations',
      'Email support'
    ]
  },
  {
    id: 'standard',
    name: 'Standard Plan',
    price: 9999,
    maxUsers: 3,
    features: [
      'Up to 200 products',
      'Up to 3 users',
      'Everything in Basic',
      'Analytics dashboard',
      'Inventory management (30 items)',
      'Low stock alerts',
      'Credit (Udhar) tracking',
      'Bulk import & data export'
    ]
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    price: 13999,
    maxUsers: 999999,
    features: [
      'Unlimited products',
      'Unlimited users',
      'Everything in Standard',
      'Unlimited inventory management',
      'Advanced analytics & forecasting',
      'Custom reports',
      'Priority support'
    ]
  }
];

export default function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [shopName, setShopName] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'standard' | 'premium'>('basic');
  const [licenseKey, setLicenseKey] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [adminUserId, setAdminUserId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleShopNameSubmit = () => {
    if (shopName.trim().length < 3) {
      setError('Shop name must be at least 3 characters');
      return;
    }
    setError('');
    setStep(2);
  };

  const handlePlanSelect = (planId: 'basic' | 'standard' | 'premium') => {
    setSelectedPlan(planId);
  };

  const handlePlanContinue = () => {
    setStep(3);
  };

  const handleLicenseValidation = async () => {
    if (!licenseKey.trim()) {
      setError('Please enter license key');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const isValid = await localDB.validateLicenseKey(licenseKey);

      if (!isValid) {
        setError('Invalid license key. Please contact AECBYTE support.');
        setLoading(false);
        return;
      }

      // License is valid, proceed to next step
      setStep(4);
    } catch (err) {
      console.error('License validation error:', err);
      setError('Failed to validate license. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSetup = async () => {
    if (!adminUserId.trim() || !adminPassword.trim() || !email.trim() || !fullName.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    if (adminPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Calculate expiry date (1 year from now)
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);

      // Initialize database with license
      const initResult = await localDB.initializeDatabase(
        shopName,
        licenseKey,
        selectedPlan,
        expiryDate.toISOString()
      );

      if (!initResult.success) {
        setError(initResult.error || 'Failed to initialize database');
        setLoading(false);
        return;
      }

      // Create admin user
      const userResult = await localDB.createUser(
        adminUserId,
        adminPassword,
        'admin',
        fullName,
        email,
        phoneNumber || null
      );

      if (!userResult.success) {
        setError(userResult.error || 'Failed to create admin account');
        setLoading(false);
        return;
      }

      alert(`🎉 Setup Complete!

Your AECBYTE POSH system is ready to use.

📋 License Details:
- Plan: ${PLANS.find(p => p.id === selectedPlan)?.name}
- Max Users: ${PLANS.find(p => p.id === selectedPlan)?.maxUsers === 999999 ? 'Unlimited' : PLANS.find(p => p.id === selectedPlan)?.maxUsers}
- Valid Until: ${expiryDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}

You can now login with your admin credentials.`);

      onComplete();
    } catch (err) {
      console.error('Admin setup error:', err);
      setError('Failed to complete setup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-100 rounded-full mb-4">
          <Store className="w-8 h-8 text-orange-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to AECBYTE POSH</h2>
        <p className="text-gray-600">Let's set up your shop</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Name
          </label>
          <input
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Enter your shop name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleShopNameSubmit}
          className="w-full bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="max-w-5xl mx-auto">
      <button
        onClick={() => setStep(1)}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back
      </button>

      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Plan</h2>
        <p className="text-gray-600">Select the plan that best fits your business needs</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            onClick={() => handlePlanSelect(plan.id as any)}
            className={`relative p-6 border-2 rounded-xl cursor-pointer transition-all ${
              selectedPlan === plan.id
                ? 'border-orange-600 bg-orange-50 shadow-lg'
                : 'border-gray-200 hover:border-orange-300'
            }`}
          >
            {selectedPlan === plan.id && (
              <div className="absolute top-4 right-4">
                <div className="bg-orange-600 text-white rounded-full p-1">
                  <Check className="w-5 h-5" />
                </div>
              </div>
            )}

            <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
            <div className="mb-4">
              <span className="text-3xl font-bold text-orange-600">₹{plan.price.toLocaleString()}</span>
              <span className="text-gray-600">/year</span>
            </div>

            <ul className="space-y-2">
              {plan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start text-sm">
                  <Check className="w-4 h-4 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="text-center">
        <button
          onClick={handlePlanContinue}
          className="bg-orange-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
        >
          Continue with {PLANS.find(p => p.id === selectedPlan)?.name}
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="max-w-md mx-auto">
      <button
        onClick={() => setStep(2)}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back
      </button>

      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-100 rounded-full mb-4">
          <Key className="w-8 h-8 text-orange-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Enter License Key</h2>
        <p className="text-gray-600">Activate your subscription</p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-blue-900 mb-2">💳 Payment Instructions</h3>
        <div className="text-sm text-blue-800 space-y-2">
          <p><strong>Selected Plan:</strong> {PLANS.find(p => p.id === selectedPlan)?.name}</p>
          <p><strong>Amount:</strong> ₹{PLANS.find(p => p.id === selectedPlan)?.price.toLocaleString()}/year</p>
          <hr className="my-2 border-blue-300" />
          <p className="font-semibold">Please complete payment via:</p>
          <p className="font-mono bg-white p-2 rounded text-xs">
            Bank Transfer / Kotak Mahindra<br/>
            Account: AECBYTE <br/>
            Account number: 8650465637
            Swift code:KKBINBB
          </p>
          <p className="text-xs mt-2 text-blue-700">
            ⚠️ After payment verification, our team will provide you with the license key via phone/email.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            License Key <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={licenseKey}
            onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent font-mono text-center text-lg"
            maxLength={19}
          />
          <p className="text-xs text-gray-500 mt-1">
            Enter the license key provided by AECBYTE support after payment verification
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleLicenseValidation}
          disabled={loading || !licenseKey.trim()}
          className="w-full bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Validating...' : 'Validate License Key'}
        </button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
          <Check className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">License Verified!</h2>
        <p className="text-gray-600">Create your admin account</p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <p className="text-sm text-green-800 mb-2">
          <strong>✅ License Activated</strong>
        </p>
        <p className="text-xs text-green-700">
          Plan: {PLANS.find(p => p.id === selectedPlan)?.name} | 
          Max Users: {PLANS.find(p => p.id === selectedPlan)?.maxUsers === 999999 ? 'Unlimited' : PLANS.find(p => p.id === selectedPlan)?.maxUsers}
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number (Optional)
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+91 XXXXX XXXXX"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Admin User ID <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={adminUserId}
            onChange={(e) => setAdminUserId(e.target.value)}
            placeholder="Choose a user ID"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Password <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            placeholder="Create a strong password (min 6 characters)"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleAdminSetup}
          disabled={loading}
          className="w-full bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Creating Account...' : 'Complete Setup'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-orange-100 py-12 px-4">
      <div className="mb-8">
        <div className="flex justify-center mb-4">
          <div className="flex items-center space-x-2">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step >= s
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-300 text-gray-600'
                  }`}
                >
                  {s}
                </div>
                {s < 4 && (
                  <div
                    className={`w-16 h-1 ${
                      step > s ? 'bg-orange-600' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="text-center text-sm text-gray-600">
          Step {step} of 4
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xl p-8">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </div>
    </div>
  );
}