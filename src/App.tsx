import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { localDB } from './lib/localdb';
import SplashScreen from './components/SplashScreen';
import OnboardingFlow from './components/OnboardingFlow';
import RoleSelectionPage from './components/RoleSelectionPage';
import LoginPage from './components/LoginPage';
import AdminDashboard from './components/AdminDashboard';
import CounterDashboard from './components/CounterDashboard';
import LicenseExpiryModal from './components/LicenseExpiryModal';

function AppContent() {
  const { user, loading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [shopName, setShopName] = useState('');
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [selectedRole, setSelectedRole] = useState<'admin' | 'counter' | null>(null);

  useEffect(() => {
    checkOnboardingStatus();
  }, []);

  const checkOnboardingStatus = async () => {
    try {
      const configCheck = await localDB.checkIfConfigured();

      if (configCheck.configured && configCheck.config) {
        setIsOnboarded(true);
        setShopName(configCheck.config.shop_name);
        setShowSplash(false);
      } else {
        setIsOnboarded(false);
      }
    } catch (error) {
      console.error('Error checking onboarding:', error);
      setIsOnboarded(false);
    } finally {
      setCheckingOnboarding(false);
    }
  };

  if (checkingOnboarding) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-swiggy-500 to-swiggy-700 flex items-center justify-center">
        <div className="text-white text-2xl font-bold">Loading...</div>
      </div>
    );
  }

  if (showSplash && !isOnboarded) {
    return <SplashScreen onContinue={() => setShowSplash(false)} />;
  }

  if (!isOnboarded) {
    return (
      <OnboardingFlow
        onComplete={() => {
          checkOnboardingStatus();
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-swiggy-50 to-swiggy-100 flex items-center justify-center">
        <div className="text-gray-800 text-2xl font-bold">Loading...</div>
      </div>
    );
  }

  // Render the main app with proper structure
  return (
    <>
      {/* License Modal - Rendered once at top level */}
      <LicenseExpiryModal />
      
      {/* Main Content - Properly isolated */}
      <div className="app-content" style={{ position: 'relative', zIndex: 1 }}>
        {!user ? (
          // Not logged in
          !selectedRole ? (
            <RoleSelectionPage shopName={shopName} onRoleSelect={setSelectedRole} />
          ) : (
            <LoginPage shopName={shopName} role={selectedRole} onBack={() => setSelectedRole(null)} />
          )
        ) : (
          // Logged in
          user.role === 'admin' ? (
            <AdminDashboard />
          ) : (
            <CounterDashboard />
          )
        )}
      </div>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;