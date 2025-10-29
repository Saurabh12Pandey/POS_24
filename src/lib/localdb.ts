// src/lib/localdb.ts
interface ElectronAPI {
  initializeDatabase: (shopName: string, licenseKey: string, planType: string, licenseExpiry: string) => Promise<any>;
  createUser: (userId: string, password: string, role: string, fullName: string, email: string, phoneNumber: string | null) => Promise<any>;
  loginUser: (userId: string, password: string) => Promise<any>;
  getShopConfig: () => Promise<any>;
  getAllProducts: () => Promise<any>;
  createProduct: (product: any) => Promise<any>;
  updateProduct: (id: string, product: any) => Promise<any>;
  deleteProduct: (id: string) => Promise<any>;
  getAllUsers: () => Promise<any>;
  updateUser: (id: string, updates: any) => Promise<any>;
  deleteUser: (id: string) => Promise<any>;
  createTransaction: (transaction: any) => Promise<any>;
  getTransactions: (filters?: any) => Promise<any>;
  getAnalytics: (startDate?: string, endDate?: string) => Promise<any>;
  updateShopConfig: (updates: any) => Promise<any>;
  checkIfConfigured: () => Promise<any>;
  executeQuery: (query: string, params: any[]) => Promise<any>;
  
  getSupplierItems: (supplierId: string) => Promise<any>;
  upsertSupplierItem: (supplierId: string, itemData: any) => Promise<any>;
  deleteSupplierItem: (itemId: string) => Promise<any>;
  createInventoryReceipt: (receipt: any) => Promise<any>;
  getInventoryReceipts: () => Promise<any>;
  getSupplierReceipts: (supplierId: string) => Promise<any>;
  recordSupplierPayment: (paymentData: any) => Promise<any>;
  getInventoryLogs: () => Promise<any>;
  
  createCustomer: (customer: any) => Promise<any>;
  getAllCustomers: () => Promise<any>;
  updateCustomer: (customerId: string, updates: any) => Promise<any>;
  deleteCustomer: (customerId: string) => Promise<any>;
  createLedgerEntry: (entry: any) => Promise<any>;
  getCustomerLedger: (customerId: string) => Promise<any>;
  
  createSupplier: (supplier: any) => Promise<any>;
  getAllSuppliers: () => Promise<any>;
  updateSupplier: (supplierId: string, updates: any) => Promise<any>;
  deleteSupplier: (supplierId: string) => Promise<any>;
  createSupplierLedgerEntry: (entryData: any) => Promise<any>;
  getSupplierLedger: (supplierId: string, filters?: any) => Promise<any>;
  updateSupplierLedgerEntry: (entryId: string, updates: any) => Promise<any>;
  deleteSupplierLedgerEntry: (entryId: string) => Promise<any>;
  getSupplierLedgerSummary: () => Promise<any>;
  recalculateSupplierBalances: (supplierId: string) => Promise<any>;
  getAllReceipts: (filters?: any) => Promise<any>;
  getReceiptById: (receiptId: string) => Promise<any>;
  
  // Counter Inventory Assignment Functions
  getCounterAssignments: (counterUserId: string) => Promise<any>;
  getSupplierById: (supplierId: string) => Promise<any>;
  getSupplierSummary: (supplierId: string) => Promise<any>;
  getSupplierTransactions: (supplierId: string) => Promise<any>;
  assignSupplierToCounter: (counterUserId: string, supplierId: string) => Promise<any>;
  removeSupplierAssignment: (assignmentId: string) => Promise<any>;
  getCounterUsers: () => Promise<any>;
  getAllAssignments: () => Promise<any>;
  
  // Daily Entry System Functions
  createDailyEntry: (entryData: any) => Promise<any>;
  getCounterTodayEntries: (counterUserId: string) => Promise<any>;
  getAllDailyEntries: (filters?: any) => Promise<any>;
  updateDailyEntry: (entryId: string, updateData: any) => Promise<any>;
  deleteDailyEntry: (entryId: string) => Promise<any>;
  getDailyEntryById: (entryId: string) => Promise<any>;
  getDailySummary: (date?: string) => Promise<any>;
  canCounterAddEntry: (counterUserId: string, supplierId: string) => Promise<any>;
  
  // Counter Expenses Functions
  createCounterExpense: (expenseData: any) => Promise<any>;
  getCounterExpenses: (counterUserId: string, filters?: any) => Promise<any>;
  updateCounterExpense: (expenseId: string, updates: any) => Promise<any>;
  deleteCounterExpense: (expenseId: string) => Promise<any>;
  getCounterExpenseStats: (counterUserId: string, startDate?: string, endDate?: string) => Promise<any>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

interface DailyEntry {
  id: string;
  entry_number: string;
  entry_date: string;
  supplier_id: string;
  supplier_name: string;
  counter_user_id: string;
  counter_user_name: string;
  item_description: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
  base_amount: number;
  extra_amount: number;
  total_amount: number;
  payment_mode: 'cash' | 'credit' | 'upi' | 'card';
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface DailySummary {
  date: string;
  total_entries: number;
  total_amount: number;
  by_supplier: Array<{
    supplier_name: string;
    entry_count: number;
    total_amount: number;
  }>;
  by_counter: Array<{
    counter_user_name: string;
    entry_count: number;
    total_amount: number;
  }>;
  by_payment_mode: Array<{
    payment_mode: string;
    entry_count: number;
    total_amount: number;
  }>;
}

export interface CounterExpense {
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

export interface CounterExpenseStats {
  totalCustomers: number;
  totalCredit: number;
  totalDebit: number;
  totalTransactions: number;
  todayTransactions: number;
  todayTotalDue: number;
  todayTotalPaid: number;
}

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'counter';
  full_name: string;
  user_id_display: string;
  phone_number?: string;
  profile_photo?: string;
  license_key?: string;
  is_first_login: boolean;
  created_by?: string;
  created_at: string;
  last_login?: string;
  password_hash?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  gst_rate: number;
  sku: string;
  stock_quantity: number;
  reorder_level: number;
  image_url?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface ShopConfig {
  id: string;
  shop_name: string;
  license_key: string;
  plan_type: 'basic' | 'standard' | 'premium';
  license_email?: string;
  activated_at: string;
  created_at: string;
}

export interface Supplier {
  id: string;
  supplier_name: string;
  phone_number: string;
  address: string;
  total_supplied_value: number;
  total_paid: number;
  advance_payment: number;
  balance: number;
  created_at?: string;
  updated_at?: string;
}

export interface SupplierItem {
  id: string;
  supplier_id: string;
  item_name: string;
  unit: string;
  last_price: number;
  created_at?: string;
  updated_at?: string;
}

export interface SupplierLedgerEntry {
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
  created_by?: string;
  created_at: string;
}

export interface CounterAssignment {
  id: string;
  counter_user_id: string;
  supplier_id: string;
  assigned_at: string;
  assigned_by?: string;
  counter_name?: string;
  counter_username?: string;
  supplier_name?: string;
  supplier_phone?: string;
}

export interface SupplierTransaction {
  id: string;
  receipt_number: string;
  receipt_date: string;
  total_amount: number;
  payment_mode: string;
  notes?: string;
  created_at: string;
  items?: Array<{
    id: string;
    item_name: string;
    quantity: number;
    unit: string;
    price_per_unit: number;
    total_price: number;
  }>;
}

class LocalDB {
  generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  async hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    const newHash = await this.hashPassword(password);
    return newHash === hash;
  }

  async executeQuery(query: string, params: any[] = []): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      console.log('📝 ExecuteQuery:', query.substring(0, 60) + '...', 'Params:', params);
      
      if (query.includes('SELECT') && query.includes('users') && query.includes('user_id_display')) {
        const result = await window.electronAPI.getAllUsers();
        console.log('📊 getAllUsers result:', result);
        
        if (result.success && result.users) {
          const userId = params[0];
          const user = result.users.find((u: any) => u.user_id_display === userId);
          console.log('🔍 User search for "' + userId + '":', user ? 'FOUND ✓' : 'NOT FOUND ✗');
          
          return { success: true, data: user ? [user] : [] };
        }
        return { success: false, error: 'Failed to fetch users' };
      }

      if (query.includes('SELECT') && query.includes('users') && query.includes('WHERE id')) {
        const result = await window.electronAPI.getAllUsers();
        if (result.success && result.users) {
          const userId = params[0];
          const user = result.users.find((u: any) => u.id === userId);
          console.log('🔍 User by ID:', user ? 'FOUND ✓' : 'NOT FOUND ✗');
          
          if (user) {
            delete user.password_hash;
          }
          
          return { success: true, data: user ? [user] : [] };
        }
        return { success: false, error: 'Failed to fetch users' };
      }

      if (query.includes('UPDATE users') && query.includes('last_login')) {
        console.log('✓ Last login update (handled by backend)');
        return { success: true };
      }

      const result = await window.electronAPI.executeQuery(query, params);
      console.log('✅ Query executed');
      return result;
    } catch (error: any) {
      console.error('❌ Query failed:', error);
      return { success: false, error: error.message };
    }
  }

  async initializeDatabase(shopName: string, licenseKey: string, planType: string, licenseExpiry: string) {
    console.log('🔧 Initializing database...');
    try {
      const result = await window.electronAPI.initializeDatabase(shopName, licenseKey, planType, licenseExpiry);
      console.log('✅ Database initialized:', result);
      return result;
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  async validateLicenseKey(licenseKey: string): Promise<boolean> {
    // Accept master key format: AECB-XXX-XXXXXX-XXX
    const masterKeyPattern = /^AECB-[A-Z0-9]+-[A-Z]+-[A-Z]+$/i;
    
    // Accept standard key format: XXXX-XXXX-XXXX-XXXX
    const standardKeyPattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
    
    // Also check against environment variable master key
    const envMasterKey = 'AECB-225-MASTER-KEY'; // From your .env
    
    // Validate
    const isValid = 
      licenseKey === envMasterKey || // Exact match with master key
      masterKeyPattern.test(licenseKey) || // Match master key pattern
      standardKeyPattern.test(licenseKey); // Match standard pattern
    
    console.log('🔑 License validation:', {
      key: licenseKey,
      isMasterKey: licenseKey === envMasterKey,
      matchesMasterPattern: masterKeyPattern.test(licenseKey),
      matchesStandardPattern: standardKeyPattern.test(licenseKey),
      result: isValid ? '✅ VALID' : '❌ INVALID'
    });
    
    return isValid;
  }

  async createUser(
    userId: string,
    password: string,
    role: string,
    fullName: string,
    email: string,
    phoneNumber: string | null = null
  ) {
    try {
      console.log('🔐 Creating user:', userId);
      const result = await window.electronAPI.createUser(userId, password, role, fullName, email, phoneNumber);
      console.log('✅ User created:', result);
      return result;
    } catch (error) {
      console.error('❌ User creation failed:', error);
      throw error;
    }
  }

  async loginUser(userId: string, password: string) {
    try {
      console.log('🔐 Attempting login:', userId);
      const result = await window.electronAPI.loginUser(userId, password);
      console.log('✅ Login result:', result.success ? 'SUCCESS' : 'FAILED');
      
      if (result.success && result.user) {
        console.log('👤 User role:', result.user.role);
        console.log('📝 First login:', result.user.is_first_login);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Login error:', error);
      throw error;
    }
  }

  async getShopConfig() {
    try {
      const result = await window.electronAPI.getShopConfig();
      console.log('🏪 Shop config:', result);
      return result;
    } catch (error) {
      console.error('❌ Get shop config failed:', error);
      throw error;
    }
  }

  async getAllProducts() {
    try {
      const result = await window.electronAPI.getAllProducts();
      return result;
    } catch (error) {
      console.error('❌ Get products failed:', error);
      throw error;
    }
  }

  async createProduct(product: any) {
    try {
      const result = await window.electronAPI.createProduct(product);
      return result;
    } catch (error) {
      console.error('❌ Create product failed:', error);
      throw error;
    }
  }

  async updateProduct(id: string, product: any) {
    try {
      const result = await window.electronAPI.updateProduct(id, product);
      return result;
    } catch (error) {
      console.error('❌ Update product failed:', error);
      throw error;
    }
  }

  async deleteProduct(id: string) {
    try {
      const result = await window.electronAPI.deleteProduct(id);
      return result;
    } catch (error) {
      console.error('❌ Delete product failed:', error);
      throw error;
    }
  }

  async getAllUsers() {
    try {
      const result = await window.electronAPI.getAllUsers();
      console.log('👥 All users fetched:', result);
      return result;
    } catch (error) {
      console.error('❌ Get users failed:', error);
      throw error;
    }
  }

  async updateUser(id: string, updates: any) {
    try {
      const result = await window.electronAPI.updateUser(id, updates);
      return result;
    } catch (error) {
      console.error('❌ Update user failed:', error);
      throw error;
    }
  }

  async deleteUser(id: string) {
    try {
      const result = await window.electronAPI.deleteUser(id);
      return result;
    } catch (error) {
      console.error('❌ Delete user failed:', error);
      throw error;
    }
  }

  async createTransaction(transaction: any) {
    try {
      const result = await window.electronAPI.createTransaction(transaction);
      return result;
    } catch (error) {
      console.error('❌ Create transaction failed:', error);
      throw error;
    }
  }

  async getTransactions(filters?: any) {
    try {
      const result = await window.electronAPI.getTransactions(filters);
      return result;
    } catch (error) {
      console.error('❌ Get transactions failed:', error);
      throw error;
    }
  }

  async getAnalytics(startDate?: string, endDate?: string) {
    try {
      const result = await window.electronAPI.getAnalytics(startDate, endDate);
      return result;
    } catch (error) {
      console.error('❌ Get analytics failed:', error);
      throw error;
    }
  }

  async updateShopConfig(updates: any) {
    try {
      console.log('🔧 Updating shop config:', updates);
      const result = await window.electronAPI.updateShopConfig(updates);
      console.log('✅ Shop config updated:', result);
      return result;
    } catch (error) {
      console.error('❌ Update shop config failed:', error);
      throw error;
    }
  }

  async checkIfConfigured() {
    try {
      const result = await window.electronAPI.checkIfConfigured();
      console.log('✅ Configuration check:', result);
      return result;
    } catch (error) {
      console.error('❌ Check configured failed:', error);
      throw error;
    }
  }

  async getSupplierItems(supplierId: string) {
    try {
      const result = await window.electronAPI.getSupplierItems(supplierId);
      return result;
    } catch (error) {
      console.error('❌ Get supplier items failed:', error);
      throw error;
    }
  }

  async upsertSupplierItem(supplierId: string, itemData: any) {
    try {
      const result = await window.electronAPI.upsertSupplierItem(supplierId, itemData);
      return result;
    } catch (error) {
      console.error('❌ Upsert supplier item failed:', error);
      throw error;
    }
  }

  async deleteSupplierItem(itemId: string) {
    try {
      const result = await window.electronAPI.deleteSupplierItem(itemId);
      return result;
    } catch (error) {
      console.error('❌ Delete supplier item failed:', error);
      throw error;
    }
  }

  async createInventoryReceipt(receipt: any) {
    try {
      const result = await window.electronAPI.createInventoryReceipt(receipt);
      return result;
    } catch (error) {
      console.error('❌ Create inventory receipt failed:', error);
      throw error;
    }
  }

  async getInventoryReceipts() {
    try {
      const result = await window.electronAPI.getInventoryReceipts();
      return result;
    } catch (error) {
      console.error('❌ Get inventory receipts failed:', error);
      throw error;
    }
  }

  async getSupplierReceipts(supplierId: string) {
    try {
      const result = await window.electronAPI.getSupplierReceipts(supplierId);
      return result;
    } catch (error) {
      console.error('❌ Get supplier receipts failed:', error);
      throw error;
    }
  }

  async recordSupplierPayment(paymentData: any) {
    try {
      const result = await window.electronAPI.recordSupplierPayment(paymentData);
      return result;
    } catch (error) {
      console.error('❌ Record supplier payment failed:', error);
      throw error;
    }
  }

  async getInventoryLogs() {
    try {
      const result = await window.electronAPI.getInventoryLogs();
      return result;
    } catch (error) {
      console.error('❌ Get inventory logs failed:', error);
      throw error;
    }
  }

  async createCustomer(customer: any) {
    try {
      const result = await window.electronAPI.createCustomer(customer);
      return result;
    } catch (error) {
      console.error('❌ Create customer failed:', error);
      throw error;
    }
  }

  async getAllCustomers() {
    try {
      const result = await window.electronAPI.getAllCustomers();
      return result;
    } catch (error) {
      console.error('❌ Get all customers failed:', error);
      throw error;
    }
  }

  async updateCustomer(customerId: string, updates: any) {
    try {
      const result = await window.electronAPI.updateCustomer(customerId, updates);
      return result;
    } catch (error) {
      console.error('❌ Update customer failed:', error);
      throw error;
    }
  }

  async deleteCustomer(customerId: string) {
    try {
      const result = await window.electronAPI.deleteCustomer(customerId);
      return result;
    } catch (error) {
      console.error('❌ Delete customer failed:', error);
      throw error;
    }
  }

  async createLedgerEntry(entry: any) {
    try {
      const result = await window.electronAPI.createLedgerEntry(entry);
      return result;
    } catch (error) {
      console.error('❌ Create ledger entry failed:', error);
      throw error;
    }
  }

  async getCustomerLedger(customerId: string) {
    try {
      const result = await window.electronAPI.getCustomerLedger(customerId);
      return result;
    } catch (error) {
      console.error('❌ Get customer ledger failed:', error);
      throw error;
    }
  }

  async createSupplier(supplier: any) {
    try {
      const result = await window.electronAPI.createSupplier(supplier);
      return result;
    } catch (error) {
      console.error('❌ Create supplier failed:', error);
      throw error;
    }
  }

  async getAllSuppliers() {
    try {
      const result = await window.electronAPI.getAllSuppliers();
      return result;
    } catch (error) {
      console.error('❌ Get all suppliers failed:', error);
      throw error;
    }
  }

  async updateSupplier(supplierId: string, updates: any) {
    try {
      const result = await window.electronAPI.updateSupplier(supplierId, updates);
      return result;
    } catch (error) {
      console.error('❌ Update supplier failed:', error);
      throw error;
    }
  }

  async deleteSupplier(supplierId: string) {
    try {
      const result = await window.electronAPI.deleteSupplier(supplierId);
      return result;
    } catch (error) {
      console.error('❌ Delete supplier failed:', error);
      throw error;
    }
  }

  async createSupplierLedgerEntry(entryData: any) {
    try {
      const result = await window.electronAPI.createSupplierLedgerEntry(entryData);
      return result;
    } catch (error) {
      console.error('❌ Create supplier ledger entry failed:', error);
      throw error;
    }
  }

  async getSupplierLedger(supplierId: string, filters?: any) {
    try {
      const result = await window.electronAPI.getSupplierLedger(supplierId, filters);
      return result;
    } catch (error) {
      console.error('❌ Get supplier ledger failed:', error);
      throw error;
    }
  }

  async updateSupplierLedgerEntry(entryId: string, updates: any) {
    try {
      const result = await window.electronAPI.updateSupplierLedgerEntry(entryId, updates);
      return result;
    } catch (error) {
      console.error('❌ Update supplier ledger entry failed:', error);
      throw error;
    }
  }

  async deleteSupplierLedgerEntry(entryId: string) {
    try {
      const result = await window.electronAPI.deleteSupplierLedgerEntry(entryId);
      return result;
    } catch (error) {
      console.error('❌ Delete supplier ledger entry failed:', error);
      throw error;
    }
  }

  async getSupplierLedgerSummary() {
    try {
      const result = await window.electronAPI.getSupplierLedgerSummary();
      return result;
    } catch (error) {
      console.error('❌ Get supplier ledger summary failed:', error);
      throw error;
    }
  }

  async recalculateSupplierBalances(supplierId: string) {
    try {
      const result = await window.electronAPI.recalculateSupplierBalances(supplierId);
      return result;
    } catch (error) {
      console.error('❌ Recalculate supplier balances failed:', error);
      throw error;
    }
  }

  async getAllReceipts(filters?: any) {
    try {
      const result = await window.electronAPI.getAllReceipts(filters);
      return result;
    } catch (error) {
      console.error('❌ Get all receipts failed:', error);
      throw error;
    }
  }

  async getReceiptById(receiptId: string) {
    try {
      const result = await window.electronAPI.getReceiptById(receiptId);
      return result;
    } catch (error) {
      console.error('❌ Get receipt by ID failed:', error);
      throw error;
    }
  }

  async getCounterAssignments(counterUserId: string): Promise<{
    success: boolean;
    assignments: CounterAssignment[];
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.getCounterAssignments(counterUserId);
      return result;
    } catch (error: any) {
      console.error('❌ Get counter assignments failed:', error);
      return { success: false, assignments: [], error: error.message };
    }
  }

  async getSupplierById(supplierId: string): Promise<{
    success: boolean;
    supplier?: Supplier;
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.getSupplierById(supplierId);
      return result;
    } catch (error: any) {
      console.error('❌ Get supplier by ID failed:', error);
      return { success: false, error: error.message };
    }
  }

  async getSupplierSummary(supplierId: string): Promise<{
    success: boolean;
    summary?: {
      supplier: Supplier;
      total_receipts: number;
      total_items_supplied: number;
      last_supply_date?: string;
      items: SupplierItem[];
    };
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.getSupplierSummary(supplierId);
      return result;
    } catch (error: any) {
      console.error('❌ Get supplier summary failed:', error);
      return { success: false, error: error.message };
    }
  }

  async getSupplierTransactions(supplierId: string): Promise<{
    success: boolean;
    transactions: SupplierTransaction[];
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.getSupplierTransactions(supplierId);
      return result;
    } catch (error: any) {
      console.error('❌ Get supplier transactions failed:', error);
      return { success: false, transactions: [], error: error.message };
    }
  }

  async assignSupplierToCounter(counterUserId: string, supplierId: string): Promise<{
    success: boolean;
    assignmentId?: string;
    message?: string;
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.assignSupplierToCounter(counterUserId, supplierId);
      return result;
    } catch (error: any) {
      console.error('❌ Assign supplier to counter failed:', error);
      return { success: false, error: error.message };
    }
  }

  async removeSupplierAssignment(assignmentId: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.removeSupplierAssignment(assignmentId);
      return result;
    } catch (error: any) {
      console.error('❌ Remove supplier assignment failed:', error);
      return { success: false, error: error.message };
    }
  }

  async getCounterUsers(): Promise<{
    success: boolean;
    users: User[];
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.getCounterUsers();
      return result;
    } catch (error: any) {
      console.error('❌ Get counter users failed:', error);
      return { success: false, users: [], error: error.message };
    }
  }

  async getAllAssignments(): Promise<{
    success: boolean;
    assignments: CounterAssignment[];
    error?: string;
  }> {
    try {
      const result = await window.electronAPI.getAllAssignments();
      return result;
    } catch (error: any) {
      console.error('❌ Get all assignments failed:', error);
      return { success: false, assignments: [], error: error.message };
    }
  }

  async checkLicenseExpiry(): Promise<{
    isExpired: boolean;
    expiresAt?: string;
    daysRemaining?: number;
  }> {
    try {
      const config = await this.getShopConfig();
      if (!config.success || !config.config) {
        return { isExpired: false };
      }

      const licenseExpiry = config.config.license_expiry;
      if (!licenseExpiry) {
        return { isExpired: false };
      }

      const expiryDate = new Date(licenseExpiry);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const isExpired = expiryDate < today;
      const daysRemaining = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      console.log('📅 License check:', {
        expiryDate: expiryDate.toLocaleDateString(),
        today: today.toLocaleDateString(),
        isExpired,
        daysRemaining
      });

      return {
        isExpired,
        expiresAt: licenseExpiry,
        daysRemaining
      };
    } catch (error) {
      console.error('❌ Error checking license expiry:', error);
      return { isExpired: false };
    }
  }

  async getUserCount(): Promise<number> {
    try {
      const result = await this.getAllUsers();
      if (result.success && result.users) {
        return result.users.length;
      }
      return 0;
    } catch (error) {
      console.error('❌ Error getting user count:', error);
      return 0;
    }
  }

  // ===================================
  // DAILY ENTRY SYSTEM FUNCTIONS
  // ===================================

  /**
   * Create a daily entry (Counter user - TODAY only)
   */
  async createDailyEntry(entryData: {
    supplier_id: string;
    supplier_name: string;
    counter_user_id: string;
    counter_user_name: string;
    item_description: string;
    quantity: number;
    unit: string;
    price_per_unit: number;
    extra_amount?: number;
    payment_mode?: 'cash' | 'credit' | 'upi' | 'card';
    notes?: string;
  }): Promise<{
    success: boolean;
    entry_id?: string;
    entry_number?: string;
    message?: string;
    error?: string;
  }> {
    try {
      return await window.electronAPI.createDailyEntry(entryData);
    } catch (error: any) {
      console.error('Error creating daily entry:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get today's entries for counter user
   */
  async getCounterTodayEntries(counterUserId: string): Promise<{
    success: boolean;
    entries: any[];
    date?: string;
    error?: string;
  }> {
    try {
      return await window.electronAPI.getCounterTodayEntries(counterUserId);
    } catch (error: any) {
      console.error('Error getting today entries:', error);
      return { success: false, entries: [], error: error.message };
    }
  }

  /**
   * Get all daily entries with filters (Admin)
   */
  async getAllDailyEntries(filters?: {
    startDate?: string;
    endDate?: string;
    date?: string;
    supplierId?: string;
    counterUserId?: string;
    paymentMode?: string;
  }): Promise<{
    success: boolean;
    entries: any[];
    error?: string;
  }> {
    try {
      return await window.electronAPI.getAllDailyEntries(filters || {});
    } catch (error: any) {
      console.error('Error getting all daily entries:', error);
      return { success: false, entries: [], error: error.message };
    }
  }

  /**
   * Update daily entry (Admin only)
   */
  async updateDailyEntry(entryId: string, updateData: {
    item_description?: string;
    quantity?: number;
    unit?: string;
    price_per_unit?: number;
    extra_amount?: number;
    payment_mode?: string;
    notes?: string;
  }): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      return await window.electronAPI.updateDailyEntry(entryId, updateData);
    } catch (error: any) {
      console.error('Error updating daily entry:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete daily entry (Admin only)
   */
  async deleteDailyEntry(entryId: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      return await window.electronAPI.deleteDailyEntry(entryId);
    } catch (error: any) {
      console.error('Error deleting daily entry:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get entry by ID (Admin)
   */
  async getDailyEntryById(entryId: string): Promise<{
    success: boolean;
    entry?: any;
    error?: string;
  }> {
    try {
      return await window.electronAPI.getDailyEntryById(entryId);
    } catch (error: any) {
      console.error('Error getting daily entry:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get daily summary statistics
   */
  async getDailySummary(date?: string): Promise<{
    success: boolean;
    summary?: {
      date: string;
      total_entries: number;
      total_amount: number;
      by_supplier: any[];
      by_counter: any[];
      by_payment_mode: any[];
    };
    error?: string;
  }> {
    try {
      return await window.electronAPI.getDailySummary(date);
    } catch (error: any) {
      console.error('Error getting daily summary:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if counter can add entry for supplier
   */
  async canCounterAddEntry(counterUserId: string, supplierId: string): Promise<{
    success: boolean;
    canAdd: boolean;
    error?: string;
  }> {
    try {
      return await window.electronAPI.canCounterAddEntry(counterUserId, supplierId);
    } catch (error: any) {
      console.error('Error checking permission:', error);
      return { success: false, canAdd: false, error: error.message };
    }
  }

  // ===================================
  // COUNTER EXPENSES FUNCTIONS
  // ===================================

  /**
   * Create a counter expense entry
   */
  async createCounterExpense(expenseData: {
    counter_user_id: string;
    customer_name: string;
    items_description: string;
    amount_due: number;
    amount_paid: number;
    notes?: string;
  }): Promise<{
    success: boolean;
    expenseId?: string;
    error?: string;
  }> {
    try {
      console.log('💰 Creating counter expense:', expenseData);
      return await window.electronAPI.createCounterExpense(expenseData);
    } catch (error: any) {
      console.error('❌ Create counter expense failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get counter expenses for a specific user
   */
  async getCounterExpenses(counterUserId: string, filters?: {
    startDate?: string;
    endDate?: string;
    customerName?: string;
    transactionType?: 'credit' | 'debit';
  }): Promise<{
    success: boolean;
    expenses: CounterExpense[];
    error?: string;
  }> {
    try {
      console.log('📋 Getting counter expenses for:', counterUserId);
      return await window.electronAPI.getCounterExpenses(counterUserId, filters);
    } catch (error: any) {
      console.error('❌ Get counter expenses failed:', error);
      return { success: false, expenses: [], error: error.message };
    }
  }

  /**
   * Update a counter expense entry
   */
  async updateCounterExpense(expenseId: string, updates: {
    customer_name?: string;
    items_description?: string;
    amount_due?: number;
    amount_paid?: number;
    notes?: string;
  }): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log('✏️ Updating counter expense:', expenseId);
      return await window.electronAPI.updateCounterExpense(expenseId, updates);
    } catch (error: any) {
      console.error('❌ Update counter expense failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete a counter expense entry
   */
  async deleteCounterExpense(expenseId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log('🗑️ Deleting counter expense:', expenseId);
      return await window.electronAPI.deleteCounterExpense(expenseId);
    } catch (error: any) {
      console.error('❌ Delete counter expense failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get counter expense statistics
   */
  async getCounterExpenseStats(
    counterUserId: string,
    startDate?: string,
    endDate?: string
  ): Promise<{
    success: boolean;
    stats?: CounterExpenseStats;
    error?: string;
  }> {
    try {
      console.log('📊 Getting counter expense stats for:', counterUserId);
      return await window.electronAPI.getCounterExpenseStats(counterUserId, startDate, endDate);
    } catch (error: any) {
      console.error('❌ Get counter expense stats failed:', error);
      return { success: false, error: error.message };
    }
  }

  async canCreateUser(planType: 'basic' | 'standard' | 'premium'): Promise<{
    allowed: boolean;
    currentCount: number;
    maxUsers: number;
    message?: string;
  }> {
    const USER_LIMITS = {
      basic: 2,
      standard: 3,
      premium: 999999 // Unlimited
    };

    try {
      const currentCount = await this.getUserCount();
      const maxUsers = USER_LIMITS[planType];
      const allowed = currentCount < maxUsers;

      return {
        allowed,
        currentCount,
        maxUsers,
        message: allowed 
          ? undefined 
          : `User limit reached. ${planType.toUpperCase()} plan allows maximum ${maxUsers} users.`
      };
    } catch (error) {
      console.error('❌ Error checking user limit:', error);
      return {
        allowed: false,
        currentCount: 0,
        maxUsers: USER_LIMITS[planType],
        message: 'Error checking user limit'
      };
    }
  }

  async reactivateLicense(licenseKey: string): Promise<{
    success: boolean;
    message?: string;
  }> {
    try {
      const isValid = await this.validateLicenseKey(licenseKey);
      
      if (!isValid) {
        return {
          success: false,
          message: 'Invalid license key'
        };
      }

      // Calculate new expiry (1 year from now)
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);

      // Update license expiry in config
      const result = await this.updateShopConfig({
        license_expiry: expiryDate.toISOString(),
        license_key: licenseKey
      });

      if (result.success) {
        return {
          success: true,
          message: `License reactivated successfully. Valid until ${expiryDate.toLocaleDateString()}`
        };
      }

      return {
        success: false,
        message: 'Failed to reactivate license'
      };
    } catch (error) {
      console.error('❌ Error reactivating license:', error);
      return {
        success: false,
        message: String(error)
      };
    }
  }

  raw(sql: string) {
    return sql;
  }
}

export const localDB = new LocalDB();