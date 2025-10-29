import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { localDB as supabase, ShopConfig } from '../lib/localdb';
import { LayoutDashboard, Package, Users, BarChart3, LogOut, Settings, ArrowLeft, UserCircle, Archive, CreditCard, ClipboardList } from 'lucide-react';
import ProductManagement from './admin/ProductManagement';
import UserManagement from './admin/UserManagement';
import Analytics from './admin/Analytics';
import AdminSettings from './admin/AdminSettings';
import Profile from './admin/Profile';
import InventoryManagement from './admin/InventoryManagement';
import LedgerSystem from './admin/LedgerSystem';
export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [shopConfig, setShopConfig] = useState<ShopConfig | null>(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalUsers: 0,
    todaySales: 0,
    totalRevenue: 0
  });

  useEffect(() => {
    loadShopConfig();
    loadStats();
  }, []);

  useEffect(() => {
    // Reload stats when switching back to dashboard
    if (activeTab === 'dashboard') {
      loadStats();
    }
  }, [activeTab]);

  const loadShopConfig = async () => {
    try {
      const result = await supabase.executeQuery('SELECT * FROM shop_config LIMIT 1');
      
      if (result.success && result.data && result.data.length > 0) {
        setShopConfig(result.data[0] as ShopConfig);
        console.log('Shop config loaded:', result.data[0]);
      }
    } catch (error) {
      console.error('Error loading shop config:', error);
    }
  };

  const loadStats = async () => {
    try {
      console.log('📊 Loading dashboard stats...');

      // Get total products
      const productsResult = await supabase.getAllProducts();
      const totalProducts = productsResult.success && productsResult.products ? productsResult.products.length : 0;

      // Get total users
      const usersResult = await supabase.getAllUsers();
      const totalUsers = usersResult.success && usersResult.users ? usersResult.users.length : 0;

      // Get today's sales - FIXED VERSION
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      
      console.log('📅 Today date:', todayStr);

      const todaySalesResult = await supabase.executeQuery(
        "SELECT COALESCE(SUM(total_amount), 0) as total, COALESCE(SUM(discount_amount), 0) as discount FROM transactions WHERE DATE(transaction_date) = DATE(?)",
        [todayStr]
      );
      
      // EXPANDED LOGGING - SEE ACTUAL DATA
      console.log('💰 Today sales query result:', JSON.stringify(todaySalesResult, null, 2));
      console.log('💰 Today sales data array:', todaySalesResult.data);
      
      const todaySales = todaySalesResult.success && todaySalesResult.data && todaySalesResult.data[0] 
        ? parseFloat(todaySalesResult.data[0].total) || 0
        : 0;

      const todayDiscount = todaySalesResult.success && todaySalesResult.data && todaySalesResult.data[0]
        ? parseFloat(todaySalesResult.data[0].discount) || 0
        : 0;

      console.log('💰 Parsed today sales:', todaySales, 'Discount:', todayDiscount);

      // Get total revenue - FIXED VERSION
      const totalRevenueResult = await supabase.executeQuery(
        "SELECT COALESCE(SUM(total_amount), 0) as total FROM transactions"
      );
      
      // EXPANDED LOGGING - SEE ACTUAL DATA
      console.log('💵 Total revenue query result:', JSON.stringify(totalRevenueResult, null, 2));
      console.log('💵 Total revenue data array:', totalRevenueResult.data);
      
      const totalRevenue = totalRevenueResult.success && totalRevenueResult.data && totalRevenueResult.data[0]
        ? parseFloat(totalRevenueResult.data[0].total) || 0
        : 0;

      console.log('💵 Parsed total revenue:', totalRevenue);

      setStats({
        totalProducts,
        totalUsers,
        todaySales,
        totalRevenue
      });

      // EXPANDED LOGGING - SEE FINAL VALUES
      console.log('✅ Stats loaded:', JSON.stringify({ 
        totalProducts, 
        totalUsers, 
        todaySales, 
        totalRevenue 
      }, null, 2));
    } catch (error) {
      console.error('❌ Error loading stats:', error);
    }
  };

  const getPlanFeatures = (planType: string) => {
    const features = {
      basic: ['dashboard', 'products', 'users', 'profile', 'settings'],
      standard: ['dashboard', 'products', 'users', 'ledger', 'inventory', 'analytics', 'profile', 'settings'],
      premium: ['dashboard', 'products', 'users', 'ledger', 'inventory', 'analytics', 'profile', 'settings']
    };
    return features[planType as keyof typeof features] || features.basic;
  };

  const tabs = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, requiredPlan: 'basic' },
    { id: 'products', name: 'Products', icon: Package, requiredPlan: 'basic' },
    { id: 'users', name: 'Users', icon: Users, requiredPlan: 'basic' },
    { id: 'ledger', name: 'Ledger (Khata)', icon: CreditCard, requiredPlan: 'standard' },
    { id: 'inventory', name: 'Inventory', icon: Archive, requiredPlan: 'standard' },
    { id: 'analytics', name: 'Analytics', icon: BarChart3, requiredPlan: 'standard' },
    { id: 'profile', name: 'Profile', icon: UserCircle, requiredPlan: 'basic' },
    { id: 'settings', name: 'Settings', icon: Settings, requiredPlan: 'basic' }
  ];

  const availableFeatures = getPlanFeatures(shopConfig?.plan_type || 'basic');
  const filteredTabs = tabs.filter(tab => availableFeatures.includes(tab.id));

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                {shopConfig?.shop_name || 'AECBYTE POSH'}
              </h1>
              <p className="text-sm text-gray-600">
                Admin Panel - <span className="font-bold uppercase text-swiggy-600">{shopConfig?.plan_type || 'basic'}</span> Plan
              </p>
            </div>
            <div className="flex items-center gap-4">
              {user?.profile_photo ? (
                <img
                  src={user.profile_photo}
                  alt={user.full_name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-swiggy-200"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-swiggy-100 flex items-center justify-center text-sm font-bold text-swiggy-600 border-2 border-swiggy-200">
                  {user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
              )}
              <div className="text-right">
                <p className="text-sm font-medium text-gray-800">{user?.full_name}</p>
                <p className="text-xs text-gray-600">{user?.user_id_display}</p>
              </div>
              <button
                onClick={signOut}
                className="flex items-center gap-2 px-4 py-2 bg-swiggy-700 text-white rounded-lg hover:bg-swiggy-800 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        <aside className="w-64 bg-white min-h-[calc(100vh-73px)] border-r border-gray-200">
          <nav className="p-4 space-y-2">
            {filteredTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-swiggy-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{tab.name}</span>
                </button>
              );
            })}
          </nav>

          {/* Plan Upgrade Prompt for Basic Users */}
          {shopConfig?.plan_type === 'basic' && (
            <div className="p-4 m-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg border-2 border-orange-200">
              <div className="text-center">
                <Package className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-orange-900 mb-1">Unlock More Features</p>
                <p className="text-xs text-orange-700 mb-2">Upgrade to Standard or Premium</p>
                <button
                  onClick={() => setActiveTab('settings')}
                  className="w-full text-xs bg-orange-600 text-white py-2 rounded-lg hover:bg-orange-700 transition-colors font-semibold"
                >
                  View Plans
                </button>
              </div>
            </div>
          )}
        </aside>

        <main className="flex-1 p-6">
          {activeTab !== 'dashboard' && (
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2 mb-6 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Dashboard
            </button>
          )}

          {activeTab === 'dashboard' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Dashboard Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Products</p>
                      <p className="text-3xl font-bold text-gray-800 mt-2">{stats.totalProducts}</p>
                    </div>
                    <Package className="w-12 h-12 text-swiggy-600 opacity-20" />
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Users</p>
                      <p className="text-3xl font-bold text-gray-800 mt-2">{stats.totalUsers}</p>
                    </div>
                    <Users className="w-12 h-12 text-swiggy-600 opacity-20" />
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Today's Sales</p>
                      <p className="text-3xl font-bold text-gray-800 mt-2">
                        ₹{stats.todaySales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </p>
                    </div>
                    <BarChart3 className="w-12 h-12 text-green-600 opacity-20" />
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Revenue</p>
                      <p className="text-3xl font-bold text-gray-800 mt-2">
                        ₹{stats.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </p>
                    </div>
                    <BarChart3 className="w-12 h-12 text-swiggy-600 opacity-20" />
                  </div>
                </div>
              </div>

              {/* Premium Plan Features Showcase */}
              {shopConfig?.plan_type === 'premium' && (
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl p-6 mb-6">
                  <h3 className="text-xl font-bold text-purple-900 mb-4">🎉 Premium Plan Features Active</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-lg p-4 text-center">
                      <Package className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Unlimited Products</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 text-center">
                      <Users className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Unlimited Users</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 text-center">
                      <CreditCard className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Ledger System</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 text-center">
                      <Archive className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Inventory Tracking</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Standard Plan Features Showcase */}
              {shopConfig?.plan_type === 'standard' && (
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
                  <h3 className="text-xl font-bold text-blue-900 mb-4">✨ Standard Plan Features Active</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-lg p-4 text-center">
                      <Package className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">100 Products</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 text-center">
                      <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">5 Users</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 text-center">
                      <CreditCard className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Ledger System</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 text-center">
                      <Archive className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold">Inventory Tracking</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'products' && <ProductManagement />}
          {activeTab === 'users' && <UserManagement />}
          {activeTab === 'ledger' && <LedgerSystem planType={shopConfig?.plan_type || 'basic'} />}
          {activeTab === 'inventory' && <InventoryManagement planType={shopConfig?.plan_type || 'basic'} />}
          {activeTab === 'analytics' && <Analytics planType={shopConfig?.plan_type || 'basic'} />}
          {activeTab === 'profile' && <Profile />}
          {activeTab === 'settings' && <AdminSettings shopConfig={shopConfig} onUpdate={loadShopConfig} />}
        </main>
      </div>
    </div>
  );
}