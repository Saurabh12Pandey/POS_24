import { useState, useEffect } from 'react';
import { localDB } from '../../lib/localdb';
import { useAuth } from '../../contexts/AuthContext';
import {
  Users, Search, Eye, DollarSign, TrendingUp, Package,
  Calendar, FileText, X, ChevronLeft, Plus, Edit, Trash2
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
  updated_at: string;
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

interface ReceiptItem {
  item_name: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
}

export default function SupplierLedgerSystem() {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState<'list' | 'details'>('list');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentNotes, setPaymentNotes] = useState('');

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (selectedSupplier) {
      loadLedgerEntries(selectedSupplier.id);
    }
  }, [selectedSupplier]);

  const loadSuppliers = async () => {
    const result = await localDB.getAllSuppliers();
    if (result.success && result.suppliers) {
      setSuppliers(result.suppliers);
    }
  };

  const loadLedgerEntries = async (supplierId: string) => {
    const result = await localDB.getSupplierLedger(supplierId);
    if (result.success && result.ledger) {
      setLedgerEntries(result.ledger);
    }
  };

  const viewSupplierLedger = async (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setActiveView('details');
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;

    const result = await localDB.createSupplierLedgerEntry({
      supplier_id: selectedSupplier.id,
      entry_type: 'payment',
      entry_date: new Date().toISOString().split('T')[0],
      description: 'Payment received',
      credit_amount: paymentAmount,
      notes: paymentNotes,
      created_by: user?.id
    });

    if (result.success) {
      setShowPaymentModal(false);
      setPaymentAmount(0);
      setPaymentNotes('');
      loadLedgerEntries(selectedSupplier.id);
      loadSuppliers();
      
      // Update selected supplier data
      const updatedSupplier = await localDB.getAllSuppliers();
      if (updatedSupplier.success) {
        const updated = updatedSupplier.suppliers?.find(s => s.id === selectedSupplier.id);
        if (updated) setSelectedSupplier(updated);
      }
      
      alert('✅ Payment recorded successfully!');
    } else {
      alert('Failed to record payment: ' + result.error);
    }
  };

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.phone_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalSuppliers = suppliers.length;
  const totalOutstanding = suppliers.reduce((sum, s) => {
    const balance = s.balance || 0;
    return sum + (balance > 0 ? balance : 0);
  }, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Supplier Ledger (Khata)</h1>
              <p className="text-sm text-gray-600 mt-1">
                Track all supplier transactions, payments, and balances
              </p>
            </div>
            {activeView === 'details' && (
              <button
                onClick={() => {
                  setActiveView('list');
                  setSelectedSupplier(null);
                }}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                <ChevronLeft className="w-5 h-5" />
                Back to Suppliers
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeView === 'list' && (
          <div>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Suppliers</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{totalSuppliers}</p>
                  </div>
                  <Users className="w-8 h-8 text-blue-500" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Outstanding</p>
                    <p className="text-2xl font-bold text-red-600 mt-2">
                      ₹{totalOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-red-500" />
                </div>
                <p className="text-xs text-gray-500 mt-2">Amount you owe suppliers</p>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Active Suppliers</p>
                    <p className="text-2xl font-bold text-green-600 mt-2">
                      {suppliers.filter(s => (s.balance || 0) > 0).length}
                    </p>
                  </div>
                  <Package className="w-8 h-8 text-green-500" />
                </div>
                <p className="text-xs text-gray-500 mt-2">With pending balances</p>
              </div>
            </div>

            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search suppliers by name or phone..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Suppliers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSuppliers.map((supplier) => {
                const balance = supplier.balance || 0;
                const isOwing = balance > 0;
                const isAdvance = balance < 0;

                return (
                  <div
                    key={supplier.id}
                    className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => viewSupplierLedger(supplier)}
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{supplier.supplier_name}</h3>
                          {supplier.phone_number && (
                            <p className="text-sm text-gray-500 mt-1">{supplier.phone_number}</p>
                          )}
                        </div>
                        <Eye className="w-5 h-5 text-gray-400" />
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Total Supplied:</span>
                          <span className="font-medium text-gray-900">
                            ₹{(supplier.total_supplied_value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Total Paid:</span>
                          <span className="font-medium text-green-600">
                            ₹{(supplier.total_paid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm pt-2 border-t">
                          <span className="text-gray-600 font-medium">Balance:</span>
                          <span className={`font-bold ${isOwing ? 'text-red-600' : isAdvance ? 'text-green-600' : 'text-gray-900'}`}>
                            ₹{Math.abs(balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            {isOwing && ' (Due)'}
                            {isAdvance && ' (Advance)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredSuppliers.length === 0 && (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No suppliers found</p>
              </div>
            )}
          </div>
        )}

        {activeView === 'details' && selectedSupplier && (
          <div>
            {/* Supplier Info Card */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">{selectedSupplier.supplier_name}</h2>
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                    {selectedSupplier.phone_number && <span>📱 {selectedSupplier.phone_number}</span>}
                    {selectedSupplier.address && <span>📍 {selectedSupplier.address}</span>}
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-blue-600 font-medium">Total Supplied</p>
                    <p className="text-2xl font-bold text-blue-900 mt-1">
                      ₹{(selectedSupplier.total_supplied_value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-green-600 font-medium">Total Paid</p>
                    <p className="text-2xl font-bold text-green-900 mt-1">
                      ₹{(selectedSupplier.total_paid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className={`rounded-lg p-4 ${
                    (selectedSupplier.balance || 0) > 0 
                      ? 'bg-red-50' 
                      : (selectedSupplier.balance || 0) < 0 
                      ? 'bg-green-50' 
                      : 'bg-gray-50'
                  }`}>
                    <p className={`text-sm font-medium ${
                      (selectedSupplier.balance || 0) > 0 
                        ? 'text-red-600' 
                        : (selectedSupplier.balance || 0) < 0 
                        ? 'text-green-600' 
                        : 'text-gray-600'
                    }`}>
                      Current Balance
                    </p>
                    <p className={`text-2xl font-bold mt-1 ${
                      (selectedSupplier.balance || 0) > 0 
                        ? 'text-red-900' 
                        : (selectedSupplier.balance || 0) < 0 
                        ? 'text-green-900' 
                        : 'text-gray-900'
                    }`}>
                      ₹{Math.abs(selectedSupplier.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {(selectedSupplier.balance || 0) > 0 
                        ? 'You owe' 
                        : (selectedSupplier.balance || 0) < 0 
                        ? 'Advance' 
                        : 'Settled'}
                    </p>
                  </div>
                  <div className="flex items-center justify-center">
                    <button
                      onClick={() => setShowPaymentModal(true)}
                      className="flex items-center gap-2 px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                    >
                      <Plus className="w-5 h-5" />
                      Add Payment
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Ledger Entries */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="px-6 py-4 border-b bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-900">Transaction History</h3>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Qty
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rate
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Debit (Purchase)
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Credit (Payment)
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {ledgerEntries.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-8 text-center text-gray-500">
                          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                          <p>No transactions yet</p>
                          <p className="text-sm mt-1">Transactions will appear here when you receive goods from this supplier</p>
                        </td>
                      </tr>
                    ) : (
                      ledgerEntries.map((entry) => (
                        <tr key={entry.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {new Date(entry.entry_date).toLocaleDateString('en-IN')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              entry.entry_type === 'purchase'
                                ? 'bg-blue-100 text-blue-800'
                                : entry.entry_type === 'payment'
                                ? 'bg-green-100 text-green-800'
                                : entry.entry_type === 'return'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {entry.entry_type.charAt(0).toUpperCase() + entry.entry_type.slice(1)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {entry.description}
                            {entry.reference_number && (
                              <span className="block text-xs text-gray-500">Ref: {entry.reference_number}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {entry.product_name || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {entry.quantity || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {entry.rate ? `₹${entry.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-red-600">
                            {entry.debit_amount > 0 ? `₹${entry.debit_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-green-600">
                            {entry.credit_amount > 0 ? `₹${entry.credit_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold">
                            <span className={entry.balance >= 0 ? 'text-red-600' : 'text-green-600'}>
                              ₹{Math.abs(entry.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Payment Modal */}
      {showPaymentModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Add Payment</h3>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPaymentAmount(0);
                    setPaymentNotes('');
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddPayment} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Paying to: {selectedSupplier.supplier_name}
                  </label>
                  <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                    <div className="flex justify-between">
                      <span>Current Balance:</span>
                      <span className="font-bold text-red-600">
                        ₹{Math.abs(selectedSupplier.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Enter amount"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Add payment notes..."
                    rows={3}
                  />
                </div>

                {paymentAmount > 0 && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-600">New Balance:</span>
                        <span className="font-bold text-blue-600">
                          ₹{Math.abs((selectedSupplier.balance || 0) - paymentAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-orange-600 text-white py-2 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                  >
                    Record Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPaymentModal(false);
                      setPaymentAmount(0);
                      setPaymentNotes('');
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
    </div>
  );
}