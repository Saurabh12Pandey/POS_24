import { useState, useEffect } from 'react';
import { localDB as supabase } from '../../lib/localdb';
import { useAuth } from '../../contexts/AuthContext';
import {
  Search, DollarSign, TrendingUp, TrendingDown, 
  User, Phone, MapPin, Calendar, Package, CreditCard,
  Filter, Eye, Printer, X, AlertCircle, FileText, Plus
} from 'lucide-react';

interface Supplier {
  id: string;
  supplier_name: string;
  phone_number: string;
  address: string;
  total_supplied_value: number;
  total_paid: number;
  advance_payment: number;
  balance: number;
  created_at: string;
}

interface LedgerEntry {
  id: string;
  supplier_id: string;
  entry_date: string;
  entry_type: 'purchase' | 'payment' | 'return' | 'adjustment';
  description: string;
  product_name?: string;
  quantity?: number;
  rate?: number;
  debit_amount: number;
  credit_amount: number;
  balance: number;
  reference_number?: string;
  notes?: string;
  created_at: string;
}

export default function LedgerSystem() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });

  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    payment_mode: 'cash',
    description: ''
  });

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    const result = await supabase.getAllSuppliers();
    if (result.success && result.suppliers) {
      setSuppliers(result.suppliers);
    }
  };

  const viewSupplierLedger = async (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    await loadLedgerEntries(supplier.id);
    setShowLedgerModal(true);
  };

  const loadLedgerEntries = async (supplierId: string, filterDate: string = dateFilter) => {
    let filters: any = {};

    const now = new Date();
    if (filterDate === 'today') {
      const today = now.toISOString().split('T')[0];
      filters.startDate = today;
      filters.endDate = today;
    } else if (filterDate === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filters.startDate = weekAgo.toISOString().split('T')[0];
      filters.endDate = now.toISOString().split('T')[0];
    } else if (filterDate === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filters.startDate = monthAgo.toISOString().split('T')[0];
      filters.endDate = now.toISOString().split('T')[0];
    } else if (filterDate === 'custom' && customDateRange.start && customDateRange.end) {
      filters.startDate = customDateRange.start;
      filters.endDate = customDateRange.end;
    }

    const result = await supabase.getSupplierLedger(supplierId, filters);
    if (result.success && result.ledger) {
      setLedgerEntries(result.ledger);
    }
  };

  const handleDateFilterChange = async (newFilter: typeof dateFilter) => {
    setDateFilter(newFilter);
    if (selectedSupplier) {
      await loadLedgerEntries(selectedSupplier.id, newFilter);
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;

    if (paymentForm.amount <= 0) {
      alert('Please enter a valid payment amount');
      return;
    }

    const result = await supabase.createSupplierLedgerEntry({
      supplier_id: selectedSupplier.id,
      entry_type: 'payment',
      description: paymentForm.description || 'Payment received',
      credit_amount: paymentForm.amount,
      reference_number: `PAY-${Date.now()}`,
      notes: `Payment via ${paymentForm.payment_mode}`,
      created_by: user?.id
    });

    if (result.success) {
      setShowPaymentModal(false);
      setPaymentForm({ amount: 0, payment_mode: 'cash', description: '' });
      
      // Reload everything
      await loadSuppliers();
      if (selectedSupplier) {
        const updatedSuppliers = await supabase.getAllSuppliers();
        if (updatedSuppliers.success) {
          const updatedSupplier = updatedSuppliers.suppliers?.find((s: Supplier) => s.id === selectedSupplier.id);
          if (updatedSupplier) {
            setSelectedSupplier(updatedSupplier);
          }
        }
        await loadLedgerEntries(selectedSupplier.id);
      }
      
      alert('✅ Payment recorded successfully!');
    } else {
      alert('Failed to record payment: ' + result.error);
    }
  };

  const handlePrintLedger = () => {
    window.print();
  };

  const calculatePeriodSummary = () => {
    if (!ledgerEntries || ledgerEntries.length === 0) {
      return {
        totalPurchases: 0,
        totalPayments: 0,
        totalReturns: 0,
        netChange: 0,
        openingBalance: 0,
        closingBalance: 0
      };
    }

    const totalPurchases = ledgerEntries
      .filter(e => e.entry_type === 'purchase')
      .reduce((sum, e) => sum + e.debit_amount, 0);

    const totalPayments = ledgerEntries
      .filter(e => e.entry_type === 'payment')
      .reduce((sum, e) => sum + e.credit_amount, 0);

    const totalReturns = ledgerEntries
      .filter(e => e.entry_type === 'return')
      .reduce((sum, e) => sum + e.credit_amount, 0);

    const netChange = totalPurchases - totalPayments - totalReturns;

    const oldestEntry = ledgerEntries[ledgerEntries.length - 1];
    const newestEntry = ledgerEntries[0];

    const openingBalance = oldestEntry ? oldestEntry.balance - oldestEntry.debit_amount + oldestEntry.credit_amount : 0;
    const closingBalance = newestEntry ? newestEntry.balance : 0;

    return {
      totalPurchases,
      totalPayments,
      totalReturns,
      netChange,
      openingBalance,
      closingBalance
    };
  };

  const filteredSuppliers = suppliers.filter(s =>
    s.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.phone_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalSuppliers = suppliers.length;
  const totalOutstanding = suppliers.reduce((sum, s: Supplier) => sum + Math.max(s.balance, 0), 0);
  const totalAdvance = suppliers.reduce((sum, s: Supplier) => sum + Math.abs(Math.min(s.balance, 0)), 0);

  const periodSummary = selectedSupplier ? calculatePeriodSummary() : null;

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Supplier Ledger (Khata)</h2>
        <p className="text-sm text-gray-600">
          Complete transaction history • Auto-synced with Inventory Management
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Suppliers</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{totalSuppliers}</p>
            </div>
            <User className="w-12 h-12 text-blue-600 opacity-20" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Outstanding (We Owe)</p>
              <p className="text-2xl font-bold text-red-600 mt-2">
                ₹{totalOutstanding.toLocaleString('en-IN')}
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-red-600 opacity-20" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Advance Given</p>
              <p className="text-2xl font-bold text-blue-600 mt-2">
                ₹{totalAdvance.toLocaleString('en-IN')}
              </p>
            </div>
            <TrendingDown className="w-12 h-12 text-blue-600 opacity-20" />
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 mb-6 border border-blue-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">📊 How Ledger Works:</p>
            <p>
              • When you <strong>receive goods</strong> from a supplier in Inventory Management, it automatically creates a <strong>PURCHASE</strong> entry here (increases credit)<br/>
              • When you <strong>make payment</strong> to a supplier, it creates a <strong>PAYMENT</strong> entry (reduces balance)<br/>
              • <strong>Balance</strong> shows how much you owe (positive) or advance paid (negative)
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search suppliers by name or phone..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Suppliers List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Supplier Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Credit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Paid</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    {searchTerm ? 'No suppliers found matching your search' : 'No suppliers yet. Add suppliers in Inventory Management.'}
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((supplier) => {
                  const balance = supplier.balance || 0;
                  const isOwing = balance > 0;
                  const isAdvance = balance < 0;

                  return (
                    <tr key={supplier.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <User className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{supplier.supplier_name}</div>
                            {supplier.address && (
                              <div className="text-xs text-gray-500 truncate max-w-xs">{supplier.address}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {supplier.phone_number || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-orange-600">
                        ₹{supplier.total_supplied_value.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                        ₹{supplier.total_paid.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-bold ${
                            isOwing ? 'text-red-600' : isAdvance ? 'text-blue-600' : 'text-green-600'
                          }`}>
                            {isOwing && '+'}
                            {isAdvance && '-'}
                            ₹{Math.abs(balance).toLocaleString('en-IN')}
                          </span>
                          {isOwing && (
                            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">We Owe</span>
                          )}
                          {isAdvance && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Advance</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => viewSupplierLedger(supplier)}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium"
                        >
                          <Eye className="w-4 h-4" />
                          View Ledger
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supplier Ledger Modal */}
      {showLedgerModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-7xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{selectedSupplier.supplier_name}</h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                    {selectedSupplier.phone_number && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-4 h-4" />
                        {selectedSupplier.phone_number}
                      </span>
                    )}
                    {selectedSupplier.address && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {selectedSupplier.address}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setShowLedgerModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Balance Summary */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <p className="text-xs text-orange-700 mb-1">Total Credit (Goods Supplied)</p>
                  <p className="text-xl font-bold text-orange-600">
                    ₹{selectedSupplier.total_supplied_value.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-green-700 mb-1">Total Paid</p>
                  <p className="text-xl font-bold text-green-600">
                    ₹{selectedSupplier.total_paid.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className={`rounded-lg p-4 border ${
                  selectedSupplier.balance > 0
                    ? 'bg-red-50 border-red-200'
                    : selectedSupplier.balance < 0
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-green-50 border-green-200'
                }`}>
                  <p className="text-xs text-gray-700 mb-1">
                    {selectedSupplier.balance > 0 ? 'Balance (We Owe)' : selectedSupplier.balance < 0 ? 'Advance Paid' : 'Balance'}
                  </p>
                  <p className={`text-xl font-bold ${
                    selectedSupplier.balance > 0 ? 'text-red-600' : selectedSupplier.balance < 0 ? 'text-blue-600' : 'text-green-600'
                  }`}>
                    ₹{Math.abs(selectedSupplier.balance).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Period Summary */}
              {periodSummary && dateFilter !== 'all' && (
                <div className="bg-blue-50 rounded-lg p-4 mb-6 border border-blue-200">
                  <h4 className="font-semibold text-gray-800 mb-3">
                    📊 Period Summary ({dateFilter === 'custom' ? 'Custom Range' : dateFilter === 'today' ? 'Today' : dateFilter === 'week' ? 'Last 7 Days' : 'Last 30 Days'})
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Purchases</p>
                      <p className="font-bold text-orange-600">+₹{periodSummary.totalPurchases.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Payments</p>
                      <p className="font-bold text-green-600">-₹{periodSummary.totalPayments.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Returns</p>
                      <p className="font-bold text-blue-600">-₹{periodSummary.totalReturns.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Net Change</p>
                      <p className={`font-bold ${periodSummary.netChange >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {periodSummary.netChange >= 0 ? '+' : ''}₹{periodSummary.netChange.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 mb-6 flex-wrap">
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <DollarSign className="w-4 h-4" />
                  Record Payment
                </button>
                <button
                  onClick={handlePrintLedger}
                  className="flex items-center gap-2 px-4 py-2 bg-swiggy-600 text-white rounded-lg hover:bg-swiggy-700 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Print Ledger
                </button>

                {/* Date Filter */}
                <div className="ml-auto flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-600" />
                  <select
                    value={dateFilter}
                    onChange={(e) => handleDateFilterChange(e.target.value as any)}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-swiggy-500"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">Last 7 Days</option>
                    <option value="month">Last 30 Days</option>
                    <option value="custom">Custom Range</option>
                  </select>
                </div>
              </div>

              {/* Custom Date Range */}
              {dateFilter === 'custom' && (
                <div className="flex items-center gap-3 mb-6 p-3 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={customDateRange.start}
                      onChange={(e) => setCustomDateRange({ ...customDateRange, start: e.target.value })}
                      className="px-3 py-1.5 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">End Date</label>
                    <input
                      type="date"
                      value={customDateRange.end}
                      onChange={(e) => setCustomDateRange({ ...customDateRange, end: e.target.value })}
                      className="px-3 py-1.5 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <button
                    onClick={() => selectedSupplier && loadLedgerEntries(selectedSupplier.id, 'custom')}
                    className="mt-5 px-4 py-1.5 bg-swiggy-600 text-white rounded text-sm hover:bg-swiggy-700"
                  >
                    Apply
                  </button>
                </div>
              )}

              {/* Ledger Entries */}
              <div className="space-y-3">
                <h4 className="font-semibold text-gray-800 mb-3">Transaction History</h4>
                
                {ledgerEntries.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">
                      {dateFilter !== 'all' 
                        ? 'No transactions in selected period' 
                        : 'No transactions yet. Start by receiving goods from this supplier in Inventory Management.'}
                    </p>
                  </div>
                ) : (
                  ledgerEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className={`p-4 rounded-lg border-2 ${
                        entry.entry_type === 'purchase'
                          ? 'bg-orange-50 border-orange-200'
                          : entry.entry_type === 'payment'
                          ? 'bg-green-50 border-green-200'
                          : 'bg-blue-50 border-blue-200'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                              entry.entry_type === 'purchase'
                                ? 'bg-orange-200 text-orange-800'
                                : entry.entry_type === 'payment'
                                ? 'bg-green-200 text-green-800'
                                : 'bg-blue-200 text-blue-800'
                            }`}>
                              {entry.entry_type === 'purchase' ? '📦 PURCHASE' : entry.entry_type === 'payment' ? '💵 PAYMENT' : '🔄 ' + entry.entry_type.toUpperCase()}
                            </span>
                            <span className="text-xs text-gray-600">
                              {new Date(entry.entry_date).toLocaleString('en-IN')}
                            </span>
                            {entry.reference_number && (
                              <span className="text-xs text-gray-600">
                                • Ref: {entry.reference_number}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-700 font-medium">{entry.description}</p>
                          {entry.product_name && (
                            <p className="text-xs text-gray-600 mt-1">
                              Product: {entry.product_name}
                              {entry.quantity && entry.rate && ` (${entry.quantity} × ₹${entry.rate})`}
                            </p>
                          )}
                          {entry.notes && (
                            <p className="text-xs text-gray-500 mt-1 italic">{entry.notes}</p>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <div className="flex items-center gap-3">
                            <div>
                              {entry.debit_amount > 0 && (
                                <p className="text-sm font-bold text-red-600">Debit: +₹{entry.debit_amount.toLocaleString('en-IN')}</p>
                              )}
                              {entry.credit_amount > 0 && (
                                <p className="text-sm font-bold text-green-600">Credit: -₹{entry.credit_amount.toLocaleString('en-IN')}</p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-gray-500">Balance</p>
                              <p className={`text-lg font-bold ${entry.balance > 0 ? 'text-red-600' : entry.balance < 0 ? 'text-blue-600' : 'text-green-600'}`}>
                                ₹{Math.abs(entry.balance).toLocaleString('en-IN')}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showPaymentModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Record Payment</h3>

              <form onSubmit={handleAddPayment} className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Current Balance (We Owe):</span>
                    <span className="text-xl font-bold text-red-600">
                      ₹{Math.max(selectedSupplier.balance, 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payment Amount *</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={paymentForm.amount || ''}
                      onChange={(e) => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="Enter amount"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payment Mode *</label>
                  <select
                    value={paymentForm.payment_mode}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_mode: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={paymentForm.description}
                    onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                    placeholder="Add notes (optional)"
                    rows={3}
                  />
                </div>

                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-700">New Balance After Payment:</span>
                    <span className="text-xl font-bold text-blue-600">
                      ₹{Math.max(selectedSupplier.balance - (paymentForm.amount || 0), 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition-colors"
                  >
                    Record Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPaymentModal(false);
                      setPaymentForm({ amount: 0, payment_mode: 'cash', description: '' });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .fixed.inset-0 * {
            visibility: visible;
          }
          .fixed.inset-0 {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white;
          }
          button {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}