import { useState, useEffect } from 'react';
import { localDB as supabase } from '../../lib/localdb';
import { useAuth } from '../../contexts/AuthContext';
import {
  Package, TrendingDown, TrendingUp, AlertTriangle, Search, Plus,
  Truck, DollarSign, Eye, X, User, Phone, MapPin, FileText, Edit2, Trash2, Calendar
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

interface InventoryReceipt {
  id: string;
  receipt_number: string;
  supplier_id: string;
  supplier_name: string;
  receipt_date: string;
  total_amount: number;
  payment_mode: string;
  notes?: string;
  items?: ReceiptItem[];
  created_at: string;
}

interface ReceiptItem {
  id: string;
  receipt_id: string;
  item_name: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
}

interface InventoryManagementProps {
  planType?: string;
  onNavigateToLedger?: (supplierId: string, supplierName: string) => void;
}

const UNITS = ['Kg', 'Liter', 'Piece', 'Box', 'Carton', 'Dozen', 'Gram', 'ML', 'Packet', 'Bundle'];

export default function InventoryManagement({ planType, onNavigateToLedger }: InventoryManagementProps) {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState<'suppliers' | 'receive'>('suppliers');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [receipts, setReceipts] = useState<InventoryReceipt[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<InventoryReceipt | null>(null);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showReceiveGoodsModal, setShowReceiveGoodsModal] = useState(false);
  const [showSupplierDetailsModal, setShowSupplierDetailsModal] = useState(false);
  const [showEditSupplierModal, setShowEditSupplierModal] = useState(false);
  const [showReceiptDetailsModal, setShowReceiptDetailsModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [supplierForm, setSupplierForm] = useState({
    supplier_name: '',
    phone_number: '',
    address: ''
  });
  const [receiptForm, setReceiptForm] = useState({
    supplier_id: '',
    supplier_name: '',
    payment_mode: 'cash',
    notes: '',
    items: [] as { item_name: string; quantity: number; unit: string; price_per_unit: number; }[]
  });

  useEffect(() => {
    loadSuppliers();
    loadReceipts();
  }, []);

  const loadSuppliers = async () => {
    const result = await supabase.getAllSuppliers();
    console.log('Loaded suppliers:', result);
    if (result.success && result.suppliers) {
      setSuppliers(result.suppliers);
    }
  };

  const loadReceipts = async () => {
    const result = await supabase.getAllReceipts();
    console.log('Loaded receipts:', result);
    if (result.success && result.receipts) {
      setReceipts(result.receipts as InventoryReceipt[]);
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await supabase.createSupplier(supplierForm);
    if (result.success) {
      setShowAddSupplierModal(false);
      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
      loadSuppliers();
      alert('✅ Supplier added successfully!');
    } else {
      alert('Failed to add supplier: ' + result.error);
    }
  };

  const handleEditSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    const result = await supabase.updateSupplier(selectedSupplier.id, supplierForm);
    if (result.success) {
      setShowEditSupplierModal(false);
      setSelectedSupplier(null);
      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
      loadSuppliers();
      alert('✅ Supplier updated successfully!');
    } else {
      alert('Failed to update supplier: ' + result.error);
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return;
    const result = await supabase.deleteSupplier(supplierId);
    if (result.success) {
      loadSuppliers();
      setShowSupplierDetailsModal(false);
      alert('✅ Supplier deleted successfully!');
    } else {
      alert('Failed to delete supplier: ' + result.error);
    }
  };

  const addItemToReceipt = () => {
    setReceiptForm({
      ...receiptForm,
      items: [...receiptForm.items, { item_name: '', quantity: 0, unit: 'Kg', price_per_unit: 0 }]
    });
  };

  const updateReceiptItem = (index: number, field: string, value: any) => {
    const newItems = [...receiptForm.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setReceiptForm({ ...receiptForm, items: newItems });
  };

  const removeReceiptItem = (index: number) => {
    const newItems = receiptForm.items.filter((_, i) => i !== index);
    setReceiptForm({ ...receiptForm, items: newItems });
  };

  const handleReceiveGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    if (receiptForm.items.length === 0) {
      alert('Please add at least one item');
      return;
    }
    const hasEmptyItems = receiptForm.items.some(item => !item.item_name.trim() || item.price_per_unit === 0);
    if (hasEmptyItems) {
      alert('Please fill in all item names and prices');
      return;
    }
    const totalAmount = receiptForm.items.reduce((sum, item) => sum + (item.quantity * item.price_per_unit), 0);
    const receiptData = {
      supplier_id: receiptForm.supplier_id,
      receipt_date: new Date().toISOString().split('T')[0],
      total_amount: totalAmount,
      payment_mode: receiptForm.payment_mode,
      notes: receiptForm.notes,
      items: receiptForm.items.map(item => ({
        item_name: item.item_name,
        quantity: item.quantity,
        unit: item.unit,
        price_per_unit: item.price_per_unit,
        total_price: item.quantity * item.price_per_unit
      }))
    };
    const result = await supabase.createInventoryReceipt(receiptData);
    if (result.success) {
      setShowReceiveGoodsModal(false);
      setReceiptForm({ supplier_id: '', supplier_name: '', payment_mode: 'cash', notes: '', items: [] });
      loadReceipts();
      loadSuppliers();
      alert('✅ Goods received successfully! Entry added to supplier ledger.');
    } else {
      alert('Failed to receive goods: ' + result.error);
    }
  };

  const openReceiveGoodsModal = (supplier: Supplier) => {
    setReceiptForm({
      supplier_id: supplier.id,
      supplier_name: supplier.supplier_name,
      payment_mode: 'cash',
      notes: '',
      items: [{ item_name: '', quantity: 0, unit: 'Kg', price_per_unit: 0 }]
    });
    setShowReceiveGoodsModal(true);
  };

  const openEditSupplierModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setSupplierForm({
      supplier_name: supplier.supplier_name,
      phone_number: supplier.phone_number,
      address: supplier.address
    });
    setShowEditSupplierModal(true);
  };

  const viewSupplierDetails = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setShowSupplierDetailsModal(true);
  };

  const goToLedger = (supplierId: string, supplierName: string) => {
    if (onNavigateToLedger) {
      onNavigateToLedger(supplierId, supplierName);
    } else {
      alert('Please navigate to Ledger (Khata) tab to view complete transaction history');
    }
  };

  const filteredSuppliers = suppliers.filter(s =>
    s.supplier_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredReceipts = receipts.filter(r =>
    r.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.receipt_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Inventory Management</h2>
            <p className="text-sm text-gray-600 mt-1">Manage suppliers and receive goods</p>
          </div>
          <button
            onClick={() => setShowAddSupplierModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Supplier
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveView('suppliers')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeView === 'suppliers'
                ? 'bg-orange-100 text-orange-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4" />
              Suppliers ({suppliers.length})
            </div>
          </button>
          <button
            onClick={() => setActiveView('receive')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeView === 'receive'
                ? 'bg-orange-100 text-orange-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4" />
              Received Goods ({receipts.length})
            </div>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeView === 'suppliers' && (
          <div>
            {/* Search */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search suppliers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Suppliers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSuppliers.map(supplier => (
                <div key={supplier.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 text-lg mb-1">{supplier.supplier_name}</h3>
                      {supplier.phone_number && (
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {supplier.phone_number}
                        </p>
                      )}
                      {supplier.address && (
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {supplier.address}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <div className="bg-orange-50 rounded-lg p-2">
                      <p className="text-xs text-orange-700">Total Supplied</p>
                      <p className="text-sm font-bold text-orange-600">₹{supplier.total_supplied_value.toLocaleString('en-IN')}</p>
                    </div>
                    <div className={`rounded-lg p-2 ${
                      supplier.balance > 0 ? 'bg-red-50' : supplier.balance < 0 ? 'bg-blue-50' : 'bg-green-50'
                    }`}>
                      <p className="text-xs text-gray-700">Balance</p>
                      <p className={`text-sm font-bold ${
                        supplier.balance > 0 ? 'text-red-600' : supplier.balance < 0 ? 'text-blue-600' : 'text-green-600'
                      }`}>
                        ₹{Math.abs(supplier.balance).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openReceiveGoodsModal(supplier)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm"
                    >
                      <Package className="w-4 h-4" />
                      Receive Goods
                    </button>
                    <button
                      onClick={() => viewSupplierDetails(supplier)}
                      className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredSuppliers.length === 0 && (
              <div className="text-center py-12">
                <Truck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No suppliers found</p>
                <button
                  onClick={() => setShowAddSupplierModal(true)}
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                >
                  Add Your First Supplier
                </button>
              </div>
            )}
          </div>
        )}

        {activeView === 'receive' && (
          <div>
            {/* Search */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search receipts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Receipts List */}
            <div className="space-y-4">
              {filteredReceipts.map(receipt => (
                <div key={receipt.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-gray-800">Receipt #{receipt.receipt_number}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          receipt.payment_mode === 'cash' ? 'bg-green-100 text-green-800' :
                          receipt.payment_mode === 'credit' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {receipt.payment_mode}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{receipt.supplier_name}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(receipt.receipt_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-orange-600">₹{receipt.total_amount.toLocaleString('en-IN')}</p>
                      <button
                        onClick={() => {
                          setSelectedReceipt(receipt);
                          setShowReceiptDetailsModal(true);
                        }}
                        className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredReceipts.length === 0 && (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No receipts found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Supplier Modal */}
      {showAddSupplierModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Add New Supplier</h3>
              <form onSubmit={handleAddSupplier} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Supplier Name *</label>
                  <input
                    type="text"
                    required
                    value={supplierForm.supplier_name}
                    onChange={(e) => setSupplierForm({ ...supplierForm, supplier_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="Enter supplier name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={supplierForm.phone_number}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone_number: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <textarea
                    value={supplierForm.address}
                    onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="Enter address"
                    rows={3}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                  >
                    Add Supplier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddSupplierModal(false);
                      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Supplier Modal */}
      {showEditSupplierModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Edit Supplier</h3>
              <form onSubmit={handleEditSupplier} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Supplier Name *</label>
                  <input
                    type="text"
                    required
                    value={supplierForm.supplier_name}
                    onChange={(e) => setSupplierForm({ ...supplierForm, supplier_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={supplierForm.phone_number}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone_number: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <textarea
                    value={supplierForm.address}
                    onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    rows={3}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                  >
                    Update Supplier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditSupplierModal(false);
                      setSelectedSupplier(null);
                      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Receive Goods Modal */}
      {showReceiveGoodsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full my-8">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Receive Goods</h3>
              <p className="text-sm text-gray-600 mb-6">Supplier: <strong>{receiptForm.supplier_name}</strong></p>

              <form onSubmit={handleReceiveGoods} className="space-y-6">
                {/* Items */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-medium text-gray-700">Items *</label>
                    <button
                      type="button"
                      onClick={addItemToReceipt}
                      className="flex items-center gap-2 px-3 py-1 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors text-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Add Item
                    </button>
                  </div>

                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {receiptForm.items.map((item, index) => (
                      <div key={index} className="flex gap-2 items-start p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1 grid grid-cols-4 gap-2">
                          <input
                            type="text"
                            required
                            value={item.item_name}
                            onChange={(e) => updateReceiptItem(index, 'item_name', e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500"
                            placeholder="Item name"
                          />
                          <input
                            type="number"
                            required
                            step="0.01"
                            min="0.01"
                            value={item.quantity || ''}
                            onChange={(e) => updateReceiptItem(index, 'quantity', parseFloat(e.target.value))}
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500"
                            placeholder="Quantity"
                          />
                          <select
                            value={item.unit}
                            onChange={(e) => updateReceiptItem(index, 'unit', e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500"
                          >
                            {UNITS.map(unit => (
                              <option key={unit} value={unit}>{unit}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            required
                            step="0.01"
                            min="0.01"
                            value={item.price_per_unit || ''}
                            onChange={(e) => updateReceiptItem(index, 'price_per_unit', parseFloat(e.target.value))}
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500"
                            placeholder="Price/unit"
                          />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <p className="text-sm font-semibold text-gray-800 min-w-[80px] text-right">
                            ₹{(item.quantity * item.price_per_unit || 0).toFixed(2)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeReceiptItem(index)}
                            className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payment Mode *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['cash', 'credit', 'upi'].map(mode => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setReceiptForm({ ...receiptForm, payment_mode: mode })}
                        className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                          receiptForm.payment_mode === mode
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {mode.charAt(0).toUpperCase() + mode.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes (Optional)</label>
                  <textarea
                    value={receiptForm.notes}
                    onChange={(e) => setReceiptForm({ ...receiptForm, notes: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    placeholder="Add any notes..."
                    rows={2}
                  />
                </div>

                {/* Total */}
                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-medium">Total Amount:</span>
                    <span className="text-2xl font-bold text-orange-600">
                      ₹{receiptForm.items.reduce((sum, item) => sum + (item.quantity * item.price_per_unit || 0), 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Alert */}
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm text-blue-800">
                    💡 This transaction will automatically be added to the supplier's ledger and update their balance.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={receiptForm.items.length === 0}
                    className="flex-1 bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Confirm Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowReceiveGoodsModal(false);
                      setReceiptForm({ supplier_id: '', supplier_name: '', payment_mode: 'cash', notes: '', items: [] });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Details Modal */}
      {showReceiptDetailsModal && selectedReceipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Receipt Details</h3>
                  <p className="text-sm text-gray-600 mt-1">Receipt #{selectedReceipt.receipt_number}</p>
                </div>
                <button onClick={() => setShowReceiptDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 mb-1">Supplier</p>
                      <p className="font-semibold text-gray-800">{selectedReceipt.supplier_name}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Date</p>
                      <p className="font-semibold text-gray-800">{new Date(selectedReceipt.receipt_date).toLocaleDateString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Payment Mode</p>
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                        selectedReceipt.payment_mode === 'cash' ? 'bg-green-100 text-green-800' :
                        selectedReceipt.payment_mode === 'credit' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {selectedReceipt.payment_mode}
                      </span>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Total Amount</p>
                      <p className="font-bold text-xl text-gray-800">₹{selectedReceipt.total_amount.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  {selectedReceipt.notes && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-gray-600 mb-1 text-sm">Notes</p>
                      <p className="text-gray-800">{selectedReceipt.notes}</p>
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">Items Received</h4>
                  <div className="space-y-2">
                    {selectedReceipt.items && selectedReceipt.items.length > 0 ? (
                      selectedReceipt.items.map((item, index) => (
                        <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-800">{item.item_name}</p>
                            <p className="text-sm text-gray-600">{item.quantity} {item.unit} × ₹{item.price_per_unit}</p>
                          </div>
                          <p className="font-semibold text-gray-800">₹{(item.quantity * item.price_per_unit).toFixed(2)}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-4">No items found</p>
                    )}
                  </div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm text-blue-800">
                    💡 This transaction is automatically reflected in the supplier's ledger. Check <strong>Ledger (Khata)</strong> for complete transaction history.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Details Modal */}
      {showSupplierDetailsModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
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
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setShowSupplierDetailsModal(false);
                      openEditSupplierModal(selectedSupplier);
                    }}
                    className="p-2 text-gray-500 hover:text-orange-600 transition-colors"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => handleDeleteSupplier(selectedSupplier.id)} className="p-2 text-gray-500 hover:text-red-600 transition-colors">
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => setShowSupplierDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <p className="text-xs text-orange-700 mb-1">Total Supplied</p>
                  <p className="text-xl font-bold text-orange-600">₹{(selectedSupplier.total_supplied_value || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-green-700 mb-1">Total Paid</p>
                  <p className="text-xl font-bold text-green-600">₹{(selectedSupplier.total_paid || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className={`rounded-lg p-4 border ${
                  (selectedSupplier.balance || 0) > 0 ? 'bg-red-50 border-red-200' :
                  (selectedSupplier.balance || 0) < 0 ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200'
                }`}>
                  <p className="text-xs text-gray-700 mb-1">
                    {(selectedSupplier.balance || 0) > 0 ? 'Shop Owes' : (selectedSupplier.balance || 0) < 0 ? 'Advance Given' : 'Balance'}
                  </p>
                  <p className={`text-xl font-bold ${
                    (selectedSupplier.balance || 0) > 0 ? 'text-red-600' :
                    (selectedSupplier.balance || 0) < 0 ? 'text-blue-600' : 'text-green-600'
                  }`}>
                    ₹{Math.abs(selectedSupplier.balance || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <div className="text-center py-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
                <FileText className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                <p className="font-semibold text-gray-800 mb-2">View Complete Transaction History</p>
                <p className="text-sm text-gray-600 mb-4">See all purchases, payments, and balance details in the Ledger (Khata) system</p>
                <button 
                  onClick={() => goToLedger(selectedSupplier.id, selectedSupplier.supplier_name)} 
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
                >
                  Go to Ledger (Khata)
                </button>
              </div>
              <div className="mt-4 bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                <p className="text-sm text-yellow-800">
                  <strong>💡 How it works:</strong> When you receive goods from this supplier, the transaction automatically appears in their ledger with all item details. When you make a payment, it reduces their balance automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}