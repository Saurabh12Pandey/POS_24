const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Database initialization
  initializeDatabase: (shopName, licenseKey, planType, licenseExpiry) => 
    ipcRenderer.invoke('init-database', shopName, licenseKey, planType, licenseExpiry),
  
  checkIfConfigured: () => 
    ipcRenderer.invoke('check-configured'),

  // User management
  createUser: (userId, password, role, fullName, email, phoneNumber) => 
    ipcRenderer.invoke('create-user', userId, password, role, fullName, email, phoneNumber),
  
  loginUser: (userId, password) => 
    ipcRenderer.invoke('login-user', userId, password),
  
  getAllUsers: () => 
    ipcRenderer.invoke('get-all-users'),
  
  updateUser: (id, updates) => 
    ipcRenderer.invoke('update-user', id, updates),
  
  deleteUser: (id) => 
    ipcRenderer.invoke('delete-user', id),

  // Shop configuration
  getShopConfig: () => 
    ipcRenderer.invoke('get-shop-config'),
  
  updateShopConfig: (updates) => 
    ipcRenderer.invoke('update-shop-config', updates),

  // Product management
  getAllProducts: () => 
    ipcRenderer.invoke('get-all-products'),
  
  createProduct: (product) => 
    ipcRenderer.invoke('create-product', product),
  
  updateProduct: (id, updates) => 
    ipcRenderer.invoke('update-product', id, updates),
  
  deleteProduct: (id) => 
    ipcRenderer.invoke('delete-product', id),

  // Transaction management
  createTransaction: (transaction) => 
    ipcRenderer.invoke('create-transaction', transaction),
  
  getTransactions: (filters) => 
    ipcRenderer.invoke('get-transactions', filters),

  // Analytics
  getAnalytics: (startDate, endDate) => 
    ipcRenderer.invoke('get-analytics', startDate, endDate),

  // Execute query
  executeQuery: (query, params) => 
    ipcRenderer.invoke('execute-query', query, params),

  // Customer management
  createCustomer: (customer) => 
    ipcRenderer.invoke('db:createCustomer', customer),
  
  getAllCustomers: () => 
    ipcRenderer.invoke('db:getAllCustomers'),
  
  updateCustomer: (customerId, updates) => 
    ipcRenderer.invoke('db:updateCustomer', customerId, updates),
  
  deleteCustomer: (customerId) => 
    ipcRenderer.invoke('db:deleteCustomer', customerId),
  
  createLedgerEntry: (entry) => 
    ipcRenderer.invoke('db:createLedgerEntry', entry),
  
  getCustomerLedger: (customerId) => 
    ipcRenderer.invoke('db:getCustomerLedger', customerId),

  // Supplier management
  createSupplier: (supplier) => 
    ipcRenderer.invoke('db:createSupplier', supplier),
  
  getAllSuppliers: () => 
    ipcRenderer.invoke('db:getAllSuppliers'),
  
  updateSupplier: (supplierId, updates) => 
    ipcRenderer.invoke('db:updateSupplier', supplierId, updates),
  
  deleteSupplier: (supplierId) => 
    ipcRenderer.invoke('db:deleteSupplier', supplierId),

  // Supplier ledger
  createSupplierLedgerEntry: (entryData) => 
    ipcRenderer.invoke('db:createSupplierLedgerEntry', entryData),
  
  getSupplierLedger: (supplierId, filters) => 
    ipcRenderer.invoke('db:getSupplierLedger', supplierId, filters),
  
  updateSupplierLedgerEntry: (entryId, updateData) => 
    ipcRenderer.invoke('db:updateSupplierLedgerEntry', entryId, updateData),
  
  deleteSupplierLedgerEntry: (entryId) => 
    ipcRenderer.invoke('db:deleteSupplierLedgerEntry', entryId),
  
  getSupplierLedgerSummary: () => 
    ipcRenderer.invoke('db:getSupplierLedgerSummary'),
  
  recalculateSupplierBalances: (supplierId) => 
    ipcRenderer.invoke('db:recalculateSupplierBalances', supplierId),

  // Inventory receipts
  createInventoryReceipt: (receipt) => 
    ipcRenderer.invoke('db:createInventoryReceipt', receipt),
  
  getAllReceipts: (filters) => 
    ipcRenderer.invoke('db:getAllReceipts', filters),
  
  getReceiptById: (receiptId) => 
    ipcRenderer.invoke('db:getReceiptById', receiptId),
  
  deleteReceipt: (receiptId) => 
    ipcRenderer.invoke('db:deleteReceipt', receiptId),

  // Inventory logs
  getInventoryLogs: (filters) => 
    ipcRenderer.invoke('db:getInventoryLogs', filters),

  // Counter expenses
  createCounterExpense: (expenseData) => 
    ipcRenderer.invoke('db:createCounterExpense', expenseData),
  
  getCounterExpenses: (counterUserId, filters) => 
    ipcRenderer.invoke('db:getCounterExpenses', counterUserId, filters),
  
  updateCounterExpense: (expenseId, updates) => 
    ipcRenderer.invoke('db:updateCounterExpense', expenseId, updates),
  
  deleteCounterExpense: (expenseId) => 
    ipcRenderer.invoke('db:deleteCounterExpense', expenseId),
  
  getCounterExpenseStats: (counterUserId, startDate, endDate) => 
    ipcRenderer.invoke('db:getCounterExpenseStats', counterUserId, startDate, endDate),
});

console.log('✅ Preload script loaded - only database fields exposed');