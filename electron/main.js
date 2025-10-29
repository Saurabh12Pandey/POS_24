// electron/main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const db = require('./database');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: true,
      enableRemoteModule: false,
      webSecurity: true,
      backgroundThrottling: false
    },
    icon: path.join(__dirname, '../public/icon.png'),
    show: false, // Don't show until ready
    backgroundColor: '#ffffff'
  });

  // Show window when ready to prevent visual glitches
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  const isDev = process.env.ELECTRON_START_URL || process.env.NODE_ENV === 'development';
  
  if (isDev) {
    const devUrl = process.env.ELECTRON_START_URL || 'http://localhost:5173';
    mainWindow.loadURL(devUrl);
    
    // Open DevTools in detached mode to prevent focus issues
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Fix: Prevent DevTools from stealing focus
  mainWindow.webContents.on('devtools-opened', () => {
    setImmediate(() => {
      mainWindow.focus();
    });
  });

  // Fix: Restore focus when DevTools closes
  mainWindow.webContents.on('devtools-closed', () => {
    setImmediate(() => {
      mainWindow.focus();
    });
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  console.log('🚀 App is ready, checking database...');
  
  try {
    const configStatus = await db.checkIfConfigured();
    
    if (configStatus.configured) {
      console.log('✅ Database found and connection opened');
      console.log('📁 Database path:', configStatus.dbPath);
    } else {
      console.log('⚠️ Database not configured yet - will show setup screen');
    }
  } catch (error) {
    console.error('❌ Error checking database on startup:', error);
  }
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    db.closeDatabase();
    app.quit();
  }
});

app.on('before-quit', () => {
  db.closeDatabase();
});

// ===== IPC HANDLERS - ONLY DATABASE FIELDS =====

// Database initialization
ipcMain.handle('init-database', async (event, shopName, licenseKey, planType, licenseExpiry) => {
  try {
    const result = await db.initializeDatabase(shopName, licenseKey, planType, licenseExpiry);
    return result;
  } catch (error) {
    console.error('IPC init-database error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('check-configured', async () => {
  try {
    const result = await db.checkIfConfigured();
    return result;
  } catch (error) {
    console.error('IPC check-configured error:', error);
    return { configured: false, error: error.message };
  }
});

// User operations
ipcMain.handle('create-user', async (event, userId, password, role, fullName, email, phoneNumber) => {
  try {
    const result = await db.createUser(userId, password, role, fullName, email, phoneNumber);
    return result;
  } catch (error) {
    console.error('IPC create-user error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('login-user', async (event, userId, password) => {
  try {
    const result = await db.loginUser(userId, password);
    return result;
  } catch (error) {
    console.error('IPC login-user error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-all-users', async () => {
  try {
    const result = await db.getAllUsers();
    return result;
  } catch (error) {
    console.error('IPC get-all-users error:', error);
    return { success: false, error: error.message, users: [] };
  }
});

ipcMain.handle('update-user', async (event, id, updates) => {
  try {
    const result = await db.updateUser(id, updates);
    return result;
  } catch (error) {
    console.error('IPC update-user error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-user', async (event, id) => {
  try {
    const result = await db.deleteUser(id);
    return result;
  } catch (error) {
    console.error('IPC delete-user error:', error);
    return { success: false, error: error.message };
  }
});

// Shop configuration
ipcMain.handle('get-shop-config', async () => {
  try {
    const result = await db.getShopConfig();
    return result;
  } catch (error) {
    console.error('IPC get-shop-config error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('update-shop-config', async (event, updates) => {
  try {
    const result = await db.updateShopConfig(updates);
    return result;
  } catch (error) {
    console.error('IPC update-shop-config error:', error);
    return { success: false, error: error.message };
  }
});

// Product operations
ipcMain.handle('get-all-products', async () => {
  try {
    const result = await db.getAllProducts();
    return result;
  } catch (error) {
    console.error('IPC get-all-products error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('create-product', async (event, product) => {
  try {
    const result = await db.createProduct(product);
    return result;
  } catch (error) {
    console.error('IPC create-product error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('update-product', async (event, id, updates) => {
  try {
    const result = await db.updateProduct(id, updates);
    return result;
  } catch (error) {
    console.error('IPC update-product error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-product', async (event, id) => {
  try {
    const result = await db.deleteProduct(id);
    return result;
  } catch (error) {
    console.error('IPC delete-product error:', error);
    return { success: false, error: error.message };
  }
});

// Transaction operations
ipcMain.handle('create-transaction', async (event, transaction) => {
  try {
    const result = await db.createTransaction(transaction);
    return result;
  } catch (error) {
    console.error('IPC create-transaction error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-transactions', async (event, filters) => {
  try {
    const result = await db.getTransactions(filters);
    return result;
  } catch (error) {
    console.error('IPC get-transactions error:', error);
    return { success: false, error: error.message };
  }
});

// Analytics
ipcMain.handle('get-analytics', async (event, startDate, endDate) => {
  try {
    const result = await db.getAnalytics(startDate, endDate);
    return result;
  } catch (error) {
    console.error('IPC get-analytics error:', error);
    return { success: false, error: error.message };
  }
});

// Execute query
ipcMain.handle('execute-query', async (event, query, params) => {
  try {
    const result = await db.executeQuery(query, params);
    return result;
  } catch (error) {
    console.error('IPC execute-query error:', error);
    return { success: false, error: error.message };
  }
});

// ===== CUSTOMER OPERATIONS =====

ipcMain.handle('db:createCustomer', async (event, customerData) => {
  try {
    const result = await db.createCustomer(customerData);
    return result;
  } catch (error) {
    console.error('IPC createCustomer error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getAllCustomers', async () => {
  try {
    const result = await db.getAllCustomers();
    return result;
  } catch (error) {
    console.error('IPC getAllCustomers error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:createLedgerEntry', async (event, entryData) => {
  try {
    const result = await db.createLedgerEntry(entryData);
    return result;
  } catch (error) {
    console.error('IPC createLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getCustomerLedger', async (event, customerId) => {
  try {
    const result = await db.getCustomerLedger(customerId);
    return result;
  } catch (error) {
    console.error('IPC getCustomerLedger error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:updateCustomer', async (event, customerId, updates) => {
  try {
    const result = await db.updateCustomer(customerId, updates);
    return result;
  } catch (error) {
    console.error('IPC updateCustomer error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteCustomer', async (event, customerId) => {
  try {
    const result = await db.deleteCustomer(customerId);
    return result;
  } catch (error) {
    console.error('IPC deleteCustomer error:', error);
    return { success: false, error: error.message };
  }
});

// ===== SUPPLIER OPERATIONS =====

ipcMain.handle('db:createSupplier', async (event, supplierData) => {
  try {
    const result = await db.createSupplier(supplierData);
    return result;
  } catch (error) {
    console.error('IPC createSupplier error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getAllSuppliers', async () => {
  try {
    const result = await db.getAllSuppliers();
    return result;
  } catch (error) {
    console.error('IPC getAllSuppliers error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:updateSupplier', async (event, supplierId, updates) => {
  try {
    const result = await db.updateSupplier(supplierId, updates);
    return result;
  } catch (error) {
    console.error('IPC updateSupplier error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteSupplier', async (event, supplierId) => {
  try {
    const result = await db.deleteSupplier(supplierId);
    return result;
  } catch (error) {
    console.error('IPC deleteSupplier error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:createSupplierLedgerEntry', async (event, entryData) => {
  try {
    const result = await db.createSupplierLedgerEntry(entryData);
    return result;
  } catch (error) {
    console.error('IPC createSupplierLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getSupplierLedger', async (event, supplierId, filters) => {
  try {
    const result = await db.getSupplierLedger(supplierId, filters);
    return result;
  } catch (error) {
    console.error('IPC getSupplierLedger error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:updateSupplierLedgerEntry', async (event, entryId, updateData) => {
  try {
    const result = await db.updateSupplierLedgerEntry(entryId, updateData);
    return result;
  } catch (error) {
    console.error('IPC updateSupplierLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteSupplierLedgerEntry', async (event, entryId) => {
  try {
    const result = await db.deleteSupplierLedgerEntry(entryId);
    return result;
  } catch (error) {
    console.error('IPC deleteSupplierLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getSupplierLedgerSummary', async () => {
  try {
    const result = await db.getSupplierLedgerSummary();
    return result;
  } catch (error) {
    console.error('IPC getSupplierLedgerSummary error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:recalculateSupplierBalances', async (event, supplierId) => {
  try {
    const result = await db.recalculateSupplierBalances(supplierId);
    return result;
  } catch (error) {
    console.error('IPC recalculateSupplierBalances error:', error);
    return { success: false, error: error.message };
  }
});

// ===== INVENTORY RECEIPT OPERATIONS =====

ipcMain.handle('db:createInventoryReceipt', async (event, receiptData) => {
  try {
    const result = await db.createInventoryReceipt(receiptData);
    return result;
  } catch (error) {
    console.error('IPC createInventoryReceipt error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getAllReceipts', async (event, filters) => {
  try {
    const result = await db.getAllReceipts(filters);
    return result;
  } catch (error) {
    console.error('IPC getAllReceipts error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getReceiptById', async (event, receiptId) => {
  try {
    const result = await db.getReceiptById(receiptId);
    return result;
  } catch (error) {
    console.error('IPC getReceiptById error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteReceipt', async (event, receiptId) => {
  try {
    const result = await db.deleteReceipt(receiptId);
    return result;
  } catch (error) {
    console.error('IPC deleteReceipt error:', error);
    return { success: false, error: error.message };
  }
});

// ===== INVENTORY LOG OPERATIONS =====

ipcMain.handle('db:getInventoryLogs', async (event, filters) => {
  try {
    const result = await db.getInventoryLogs(filters);
    return result;
  } catch (error) {
    console.error('IPC getInventoryLogs error:', error);
    return { success: false, error: error.message };
  }
});

// ===== COUNTER EXPENSES OPERATIONS =====

ipcMain.handle('db:createCounterExpense', async (event, expenseData) => {
  try {
    const result = await db.createCounterExpense(expenseData);
    return result;
  } catch (error) {
    console.error('IPC createCounterExpense error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getCounterExpenses', async (event, counterUserId, filters) => {
  try {
    const result = await db.getCounterExpenses(counterUserId, filters);
    return result;
  } catch (error) {
    console.error('IPC getCounterExpenses error:', error);
    return { success: false, error: error.message, expenses: [] };
  }
});

ipcMain.handle('db:updateCounterExpense', async (event, expenseId, updates) => {
  try {
    const result = await db.updateCounterExpense(expenseId, updates);
    return result;
  } catch (error) {
    console.error('IPC updateCounterExpense error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteCounterExpense', async (event, expenseId) => {
  try {
    const result = await db.deleteCounterExpense(expenseId);
    return result;
  } catch (error) {
    console.error('IPC deleteCounterExpense error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getCounterExpenseStats', async (event, counterUserId, startDate, endDate) => {
  try {
    const result = await db.getCounterExpenseStats(counterUserId, startDate, endDate);
    return result;
  } catch (error) {
    console.error('IPC getCounterExpenseStats error:', error);
    return { success: false, error: error.message };
  }
});

console.log('✅ Electron main process started');
console.log('✅ All IPC handlers registered - CLEANED (only database tables)');