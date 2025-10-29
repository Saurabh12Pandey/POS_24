import { Book } from 'lucide-react';

interface SetupGuideProps {
  onClose: () => void;
}

export default function SetupGuide({ onClose }: SetupGuideProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Book className="w-8 h-8 text-swiggy-600" />
            <h2 className="text-2xl font-bold text-gray-800">Quick Setup Guide</h2>
          </div>

          <div className="space-y-6">
            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">Getting Started</h3>
              <ol className="list-decimal list-inside space-y-2 text-gray-700">
                <li>Complete the onboarding flow by entering your shop name</li>
                <li>Select a subscription plan (Basic/Standard/Premium)</li>
                <li>Enter your email and receive a license key</li>
                <li>Activate your license to access the system</li>
              </ol>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">Initial Admin Setup</h3>
              <div className="bg-swiggy-50 border border-swiggy-200 rounded-lg p-4 space-y-2">
                <p className="text-sm text-gray-700">
                  After activating your license, you need to create an admin account:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700 ml-4">
                  <li>Go to the Supabase Authentication page</li>
                  <li>Create your first user with email and password</li>
                  <li>Copy the user ID from Supabase</li>
                  <li>Add a record to the users table with your details</li>
                </ol>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">Admin Features</h3>
              <ul className="list-disc list-inside space-y-2 text-gray-700">
                <li>Manage products with pricing, GST rates, and stock levels</li>
                <li>Create counter user accounts for cashiers</li>
                <li>View comprehensive analytics and reports</li>
                <li>Track inventory and low stock alerts</li>
                <li>Monitor all transactions and sales</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">Counter User Features</h3>
              <ul className="list-disc list-inside space-y-2 text-gray-700">
                <li>Browse products and add items to cart</li>
                <li>Adjust quantities and remove items</li>
                <li>Automatic GST calculation on all items</li>
                <li>Support for multiple payment methods</li>
                <li>Print bills for customers</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-3">Subscription Plans</h3>
              <div className="space-y-3">
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className="font-bold text-gray-800">Basic Plan (₹7,000)</p>
                  <p className="text-sm text-gray-600">Core POS features with product and sales management</p>
                </div>
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className="font-bold text-gray-800">Standard Plan (₹12,000)</p>
                  <p className="text-sm text-gray-600">Includes inventory management and stock tracking</p>
                </div>
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className="font-bold text-gray-800">Premium Plan (₹18,000)</p>
                  <p className="text-sm text-gray-600">Full analytics suite with forecasting and trends</p>
                </div>
              </div>
            </section>
          </div>

          <button
            onClick={onClose}
            className="w-full mt-6 bg-swiggy-600 text-white py-3 rounded-lg font-semibold hover:bg-swiggy-700 transition-colors"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
}