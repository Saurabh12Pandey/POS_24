import { useState, useEffect } from 'react';
import { localDB as supabase } from '../../lib/localdb';
import { TrendingUp, Package, DollarSign, Calendar } from 'lucide-react';
import { canAccessFeature } from '../../lib/planFeatures';
import UpgradePrompt from '../UpgradePrompt';

interface AnalyticsProps {
  planType: 'basic' | 'standard' | 'premium';
}

export default function Analytics({ planType }: AnalyticsProps) {
  if (!canAccessFeature(planType, 'analytics')) {
    return (
      <div className="p-6">
        <UpgradePrompt
          feature="Analytics Dashboard"
          requiredPlan="standard"
          currentPlan={planType}
        />
      </div>
    );
  }
  
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');
  const [analytics, setAnalytics] = useState({
    totalSales: 0,
    totalRevenue: 0,
    topProducts: [] as Array<{ name: string; quantity: number; revenue: number }>,
    salesByDay: [] as Array<{ date: string; sales: number; revenue: number }>,
    lowStockProducts: [] as Array<{ name: string; stock: number; reorder_level: number }>
  });

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    const now = new Date();
    let startDate = new Date();

    if (timeRange === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (timeRange === 'month') {
      startDate.setMonth(now.getMonth() - 1);
    } else {
      startDate.setFullYear(now.getFullYear() - 1);
    }

    console.log('📊 Loading analytics from', startDate, 'to', now);

    // Use the backend getAnalytics function
    const result = await supabase.getAnalytics(
      startDate.toISOString().split('T')[0],
      now.toISOString().split('T')[0]
    );

    console.log('📊 Analytics result:', result);

    if (result.success && result.analytics) {
      const { totalSales, topProducts, dailySales } = result.analytics;

      // Get low stock products separately
      const productsResult = await supabase.getAllProducts();
      const lowStockProducts = productsResult.success && productsResult.products
        ? productsResult.products
            .filter((p: any) => p.stock_quantity <= p.low_stock_threshold)
            .map((p: any) => ({
              name: p.name,
              stock: p.stock_quantity,
              reorder_level: p.low_stock_threshold
            }))
        : [];

      setAnalytics({
        totalSales: totalSales.total_transactions || 0,
        totalRevenue: totalSales.total_revenue || 0,
        topProducts: topProducts.map((p: any) => ({
          name: p.name,
          quantity: p.total_sold,
          revenue: p.total_revenue
        })),
        salesByDay: dailySales.map((d: any) => ({
          date: d.date,
          sales: d.transactions,
          revenue: d.revenue
        })),
        lowStockProducts
      });
    } else {
      // Set empty state if no data
      console.log('📊 No analytics data available');
      setAnalytics({
        totalSales: 0,
        totalRevenue: 0,
        topProducts: [],
        salesByDay: [],
        lowStockProducts: []
      });
    }
  };

  const hasAdvancedAnalytics = planType === 'premium' || planType === 'standard';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Analytics Dashboard</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setTimeRange('week')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              timeRange === 'week'
                ? 'bg-swiggy-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Week
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              timeRange === 'month'
                ? 'bg-swiggy-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setTimeRange('year')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              timeRange === 'year'
                ? 'bg-swiggy-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Year
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Sales</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{analytics.totalSales}</p>
            </div>
            <Package className="w-12 h-12 text-swiggy-600 opacity-20" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                ₹{analytics.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <DollarSign className="w-12 h-12 text-green-600 opacity-20" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Average Sale</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                ₹{analytics.totalSales > 0
                  ? (analytics.totalRevenue / analytics.totalSales).toFixed(0)
                  : '0'}
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-blue-600 opacity-20" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Top Selling Products</h3>
          <div className="space-y-3">
            {analytics.topProducts.length === 0 ? (
              <p className="text-gray-500 text-sm">No sales data available</p>
            ) : (
              analytics.topProducts.map((product, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-swiggy-600 text-white rounded-full flex items-center justify-center font-bold">
                      {idx + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{product.name}</p>
                      <p className="text-sm text-gray-600">{product.quantity} units sold</p>
                    </div>
                  </div>
                  <p className="font-bold text-gray-800">₹{product.revenue.toLocaleString('en-IN')}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {hasAdvancedAnalytics ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Low Stock Alerts</h3>
            <div className="space-y-3">
              {analytics.lowStockProducts.length === 0 ? (
                <p className="text-green-600 text-sm">All products are well stocked</p>
              ) : (
                analytics.lowStockProducts.map((product, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                    <div>
                      <p className="font-medium text-gray-800">{product.name}</p>
                      <p className="text-sm text-gray-600">Reorder level: {product.reorder_level}</p>
                    </div>
                    <p className="font-bold text-swiggy-700">{product.stock} left</p>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="text-center py-8">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800 mb-2">Advanced Analytics</h3>
              <p className="text-gray-600 mb-4">
                Upgrade to Standard or Premium plan to unlock inventory tracking and advanced analytics
              </p>
              <div className="inline-block px-4 py-2 bg-swiggy-100 text-swiggy-800 rounded-lg font-medium">
                {planType.toUpperCase()} Plan
              </div>
            </div>
          </div>
        )}
      </div>

      {planType === 'premium' && (
        <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">
            <Calendar className="w-5 h-5 inline mr-2" />
            Sales Over Time
          </h3>
          <div className="space-y-2">
            {analytics.salesByDay.length === 0 ? (
              <p className="text-gray-500 text-sm">No sales data available</p>
            ) : (
              analytics.salesByDay.slice(-10).map((day, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <p className="font-medium text-gray-800 w-32">{day.date}</p>
                    <p className="text-sm text-gray-600">{day.sales} transactions</p>
                  </div>
                  <p className="font-bold text-gray-800">₹{day.revenue.toLocaleString('en-IN')}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}