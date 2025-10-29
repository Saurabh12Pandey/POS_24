import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus, Edit2, Trash2, Users, TrendingUp, TrendingDown,
  DollarSign, Search, Calendar, X, Save, Download
} from 'lucide-react';
import { localDB } from '../lib/localdb';  // ✅ FIXED: Added curly braces

interface CounterExpense {
  id: string;
  counter_user_id: string;
  customer_name: string;
  items_description: string;
  amount_due: number;
  amount_paid: number;
  balance: number;
  transaction_type: 'credit' | 'debit';
  notes?: string;
  transaction_date: string;
  created_at: string;
  updated_at: string;
}

interface ExpenseStats {
  totalCustomers: number;
  totalCredit: number;
  totalDebit: number;
  totalTransactions: number;
  todayTransactions: number;
  todayTotalDue: number;
  todayTotalPaid: number;
}

export default function CounterExpenses() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<CounterExpense[]>([]);
  const [stats, setStats] = useState<ExpenseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<CounterExpense | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

  // Form state
  const [formData, setFormData] = useState({
    customer_name: '',
    items_description: '',
    amount_due: '',
    amount_paid: '',
    notes: ''
  });

  useEffect(() => {
    if (user?.id) {
      loadExpenses();
      loadStats();
    }
  }, [user, dateFilter]);

  const loadExpenses = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      console.log('📋 Loading counter expenses...');

      const filters: any = {};

      // Apply date filters
      if (dateFilter === 'today') {
        const today = new Date().toISOString().split('T')[0];
        filters.startDate = today;
        filters.endDate = today;
      } else if (dateFilter === 'week') {
        const today = new Date();
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        filters.startDate = weekAgo.toISOString().split('T')[0];
        filters.endDate = today.toISOString().split('T')[0];
      } else if (dateFilter === 'month') {
        const today = new Date();
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        filters.startDate = monthAgo.toISOString().split('T')[0];
        filters.endDate = today.toISOString().split('T')[0];
      }

      // Apply search filter
      if (searchQuery) {
        filters.customerName = searchQuery;
      }

      const result = await localDB.getCounterExpenses(user.id, filters);

      if (result.success) {
        console.log('✅ Expenses loaded:', result.expenses.length);
        setExpenses(result.expenses || []);
      } else {
        console.error('❌ Failed to load expenses:', result.error);
        setExpenses([]);
      }
    } catch (error) {
      console.error('❌ Error loading expenses:', error);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    if (!user?.id) return;

    try {
      const result = await localDB.getCounterExpenseStats(user.id);

      if (result.success && result.stats) {
        console.log('📊 Stats loaded:', result.stats);
        setStats(result.stats);
      }
    } catch (error) {
      console.error('❌ Error loading stats:', error);
    }
  };

  const handleAddExpense = async () => {
    if (!user?.id) return;

    // Validation
    if (!formData.customer_name.trim()) {
      alert('Please enter customer name');
      return;
    }

    if (!formData.items_description.trim()) {
      alert('Please enter items description');
      return;
    }

    const amountDue = parseFloat(formData.amount_due);
    const amountPaid = parseFloat(formData.amount_paid);

    if (isNaN(amountDue) || amountDue <= 0) {
      alert('Please enter a valid amount due');
      return;
    }

    if (isNaN(amountPaid) || amountPaid < 0) {
      alert('Please enter a valid amount paid');
      return;
    }

    try {
      console.log('💰 Adding expense:', formData);

      const result = await localDB.createCounterExpense({
        counter_user_id: user.id,
        customer_name: formData.customer_name.trim(),
        items_description: formData.items_description.trim(),
        amount_due: amountDue,
        amount_paid: amountPaid,
        notes: formData.notes.trim() || null
      });

      if (result.success) {
        console.log('✅ Expense added successfully');
        setShowAddModal(false);
        resetForm();
        loadExpenses();
        loadStats();
      } else {
        console.error('❌ Failed to add expense:', result.error);
        alert('Failed to add expense: ' + result.error);
      }
    } catch (error) {
      console.error('❌ Error adding expense:', error);
      alert('Error adding expense');
    }
  };

  const handleUpdateExpense = async () => {
    if (!editingExpense) return;

    try {
      console.log('✏️ Updating expense:', editingExpense.id);

      const updates: any = {};

      if (formData.customer_name !== editingExpense.customer_name) {
        updates.customer_name = formData.customer_name.trim();
      }

      if (formData.items_description !== editingExpense.items_description) {
        updates.items_description = formData.items_description.trim();
      }

      const amountDue = parseFloat(formData.amount_due);
      const amountPaid = parseFloat(formData.amount_paid);

      if (amountDue !== editingExpense.amount_due) {
        updates.amount_due = amountDue;
      }

      if (amountPaid !== editingExpense.amount_paid) {
        updates.amount_paid = amountPaid;
      }

      if (formData.notes !== editingExpense.notes) {
        updates.notes = formData.notes.trim() || null;
      }

      if (Object.keys(updates).length === 0) {
        alert('No changes to save');
        return;
      }

      const result = await localDB.updateCounterExpense(editingExpense.id, updates);

      if (result.success) {
        console.log('✅ Expense updated successfully');
        setEditingExpense(null);
        resetForm();
        loadExpenses();
        loadStats();
      } else {
        console.error('❌ Failed to update expense:', result.error);
        alert('Failed to update expense: ' + result.error);
      }
    } catch (error) {
      console.error('❌ Error updating expense:', error);
      alert('Error updating expense');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) {
      return;
    }

    try {
      console.log('🗑️ Deleting expense:', expenseId);

      const result = await localDB.deleteCounterExpense(expenseId);

      if (result.success) {
        console.log('✅ Expense deleted successfully');
        loadExpenses();
        loadStats();
      } else {
        console.error('❌ Failed to delete expense:', result.error);
        alert('Failed to delete expense: ' + result.error);
      }
    } catch (error) {
      console.error('❌ Error deleting expense:', error);
      alert('Error deleting expense');
    }
  };

  const startEdit = (expense: CounterExpense) => {
    setEditingExpense(expense);
    setFormData({
      customer_name: expense.customer_name,
      items_description: expense.items_description,
      amount_due: expense.amount_due.toString(),
      amount_paid: expense.amount_paid.toString(),
      notes: expense.notes || ''
    });
  };

  const resetForm = () => {
    setFormData({
      customer_name: '',
      items_description: '',
      amount_due: '',
      amount_paid: '',
      notes: ''
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Filter expenses by search query
  const filteredExpenses = expenses.filter(expense =>
    expense.customer_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading expenses...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Daily Expenses</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Expense
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Customers</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalCustomers}</p>
              </div>
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Credit</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(stats.totalCredit)}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Debit</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(stats.totalDebit)}
                </p>
              </div>
              <TrendingDown className="w-8 h-8 text-red-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Today's Transactions</p>
                <p className="text-2xl font-bold text-gray-900">{stats.todayTransactions}</p>
              </div>
              <DollarSign className="w-8 h-8 text-purple-600" />
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-wrap gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by customer name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Date Filter */}
          <div className="flex gap-2">
            {(['all', 'today', 'week', 'month'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setDateFilter(filter)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  dateFilter === filter
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount Due
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount Paid
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    No expenses found. Click "Add Expense" to create one.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(expense.transaction_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {expense.customer_name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {expense.items_description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatCurrency(expense.amount_due)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatCurrency(expense.amount_paid)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <span className={expense.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {formatCurrency(Math.abs(expense.balance))}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          expense.transaction_type === 'credit'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {expense.transaction_type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button
                        onClick={() => startEdit(expense)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || editingExpense) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingExpense ? 'Edit Expense' : 'Add Expense'}
                </h2>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingExpense(null);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={formData.customer_name}
                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter customer name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Items Description *
                  </label>
                  <textarea
                    value={formData.items_description}
                    onChange={(e) => setFormData({ ...formData, items_description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Rice 10kg, Oil 5L, Sugar 2kg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount Due *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount_due}
                    onChange={(e) => setFormData({ ...formData, amount_due: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount Paid *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount_paid}
                    onChange={(e) => setFormData({ ...formData, amount_paid: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Any additional notes..."
                  />
                </div>

                {/* Balance Preview */}
                {formData.amount_due && formData.amount_paid && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Balance:</span>
                      <span className={`text-lg font-bold ${
                        parseFloat(formData.amount_due) - parseFloat(formData.amount_paid) >= 0
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}>
                        {formatCurrency(
                          Math.abs(parseFloat(formData.amount_due) - parseFloat(formData.amount_paid))
                        )}
                        {' '}
                        <span className="text-sm">
                          ({parseFloat(formData.amount_due) - parseFloat(formData.amount_paid) >= 0
                            ? 'Credit'
                            : 'Debit'})
                        </span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingExpense(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={editingExpense ? handleUpdateExpense : handleAddExpense}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {editingExpense ? 'Update' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}