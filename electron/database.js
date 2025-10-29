// electron/database.js
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { app } = require('electron');

let db = null;
let dbPath = null;

// Helper function to hash passwords
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Helper function to generate unique IDs
function generateId() {
  return crypto.randomBytes(16).toString('hex');
}

function getDocumentsPath() {
  return app.getPath('documents');
}

// Initialize database
function initializeDatabase(shopName, licenseKey, planType, licenseExpiry) {
  try {
    console.log('Starting database initialization for:', shopName);

    const documentsPath = getDocumentsPath();
    const appFolderName = 'AECBYTE_POSH';
    const sanitizedName = shopName.replace(/[^a-z0-9_-]/gi, '_');
    const dbFolderPath = path.join(documentsPath, appFolderName, sanitizedName);

    console.log('Database folder path:', dbFolderPath);

    if (!fs.existsSync(dbFolderPath)) {
      console.log('Creating database folder...');
      fs.mkdirSync(dbFolderPath, { recursive: true });
    }

    dbPath = path.join(dbFolderPath, 'pos_database.db');
    console.log('Database file path:', dbPath);

    if (db) {
      console.log('Closing existing database connection...');
      try {
        db.close();
      } catch (e) {
        console.warn('Error closing existing database:', e);
      }
    }

    console.log('Opening database connection...');
    db = new Database(dbPath);

    console.log('Creating tables...');
    createTables();

    console.log('Inserting shop configuration...');
    const shopId = generateId();
    const insertShop = db.prepare(`
      INSERT INTO shop_config (id, shop_name, license_key, plan_type, license_expiry, activated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `);
    insertShop.run(shopId, shopName, licenseKey, planType, licenseExpiry);

    console.log('Database initialized successfully!');
    return { success: true, path: dbPath };
  } catch (error) {
    console.error('Database initialization error:', error);
    return { success: false, error: error.message };
  }
}

// Create all database tables
function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shop_config (
      id TEXT PRIMARY KEY,
      shop_name TEXT NOT NULL,
      license_key TEXT UNIQUE NOT NULL,
      plan_type TEXT NOT NULL CHECK (plan_type IN ('basic', 'standard', 'premium')),
      license_expiry TEXT NOT NULL,
      gstin TEXT,
      phone TEXT,
      address TEXT,
      activated_at TEXT DEFAULT (datetime('now')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'counter')),
      full_name TEXT NOT NULL,
      user_id_display TEXT UNIQUE NOT NULL,
      phone_number TEXT,
      profile_photo TEXT,
      is_first_login INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      last_login TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      gst_rate REAL NOT NULL DEFAULT 0 CHECK (gst_rate >= 0 AND gst_rate <= 100),
      unit TEXT NOT NULL DEFAULT 'piece',
      sku TEXT,
      stock_quantity INTEGER DEFAULT 0,
      low_stock_threshold INTEGER DEFAULT 10,
      reorder_level INTEGER DEFAULT 10,
      image_url TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      bill_number TEXT UNIQUE NOT NULL,
      transaction_date TEXT DEFAULT (datetime('now')),
      counter_user_id TEXT,
      customer_name TEXT,
      customer_phone TEXT,
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL DEFAULT 0,
      gst_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT DEFAULT 'completed',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (counter_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      gst_rate REAL NOT NULL,
      gst_amount REAL NOT NULL,
      subtotal REAL NOT NULL,
      total REAL NOT NULL,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
     
    CREATE TABLE IF NOT EXISTS inventory_log (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      change_type TEXT NOT NULL,
      quantity_change INTEGER NOT NULL,
      previous_quantity INTEGER NOT NULL,
      new_quantity INTEGER NOT NULL,
      reference_id TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      phone_number TEXT,
      source TEXT,
      address TEXT,
      total_credit REAL DEFAULT 0,
      total_paid REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      entry_type TEXT NOT NULL CHECK (entry_type IN ('sale', 'payment', 'return', 'adjustment')),
      entry_date TEXT DEFAULT (datetime('now')),
      amount REAL NOT NULL,
      description TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS ledger_items (
      id TEXT PRIMARY KEY,
      ledger_entry_id TEXT NOT NULL,
      product_id TEXT,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_amount REAL NOT NULL,
      FOREIGN KEY (ledger_entry_id) REFERENCES ledger_entries(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      supplier_name TEXT NOT NULL,
      phone_number TEXT,
      address TEXT,
      total_supplied_value REAL DEFAULT 0,
      total_paid REAL DEFAULT 0,
      advance_payment REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS supplier_ledger (
      id TEXT PRIMARY KEY,
      supplier_id TEXT NOT NULL,
      entry_date TEXT DEFAULT (datetime('now')),
      entry_type TEXT NOT NULL CHECK (entry_type IN ('purchase', 'payment', 'return', 'adjustment')),
      description TEXT NOT NULL,
      product_name TEXT,
      quantity REAL,
      rate REAL,
      debit_amount REAL DEFAULT 0,
      credit_amount REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      reference_number TEXT,
      notes TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_receipts (
      id TEXT PRIMARY KEY,
      receipt_number TEXT UNIQUE NOT NULL,
      supplier_id TEXT,
      receipt_date TEXT NOT NULL,
      total_amount REAL NOT NULL DEFAULT 0,
      payment_mode TEXT DEFAULT 'cash',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_receipt_items (
      id TEXT PRIMARY KEY,
      receipt_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL,
      price_per_unit REAL NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (receipt_id) REFERENCES inventory_receipts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS counter_expenses (
      id TEXT PRIMARY KEY,
      counter_user_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      items_description TEXT NOT NULL,
      amount_due REAL NOT NULL CHECK (amount_due >= 0),
      amount_paid REAL NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
      balance REAL NOT NULL DEFAULT 0,
      transaction_type TEXT NOT NULL CHECK (transaction_type IN ('credit', 'debit')),
      notes TEXT,
      transaction_date TEXT DEFAULT (datetime('now')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (counter_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(supplier_name);
    CREATE INDEX IF NOT EXISTS idx_supplier_ledger_supplier ON supplier_ledger(supplier_id);
    CREATE INDEX IF NOT EXISTS idx_supplier_ledger_date ON supplier_ledger(entry_date);
    CREATE INDEX IF NOT EXISTS idx_supplier_ledger_type ON supplier_ledger(entry_type);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
    CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction ON transaction_items(transaction_id);
    CREATE INDEX IF NOT EXISTS idx_inventory_log_product ON inventory_log(product_id);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone_number);
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_customer ON ledger_entries(customer_id);
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(entry_date);
    CREATE INDEX IF NOT EXISTS idx_ledger_items_entry ON ledger_items(ledger_entry_id);
    CREATE INDEX IF NOT EXISTS idx_receipts_supplier ON inventory_receipts(supplier_id);
    CREATE INDEX IF NOT EXISTS idx_receipts_date ON inventory_receipts(receipt_date);
    CREATE INDEX IF NOT EXISTS idx_receipt_items_receipt ON inventory_receipt_items(receipt_id);
    CREATE INDEX IF NOT EXISTS idx_counter_expenses_counter_user ON counter_expenses(counter_user_id);
    CREATE INDEX IF NOT EXISTS idx_counter_expenses_date ON counter_expenses(transaction_date);
    CREATE INDEX IF NOT EXISTS idx_counter_expenses_customer ON counter_expenses(customer_name);
    CREATE INDEX IF NOT EXISTS idx_counter_expenses_type ON counter_expenses(transaction_type);
  `);

  console.log('✅ All tables created including counter_expenses');
  
  // Migration: Add unit column to existing databases
  try {
    db.exec(`
      ALTER TABLE products ADD COLUMN unit TEXT NOT NULL DEFAULT 'piece';
    `);
    console.log('✅ Migration: Added unit column to products table');
  } catch (error) {
    if (error.message.includes('duplicate column name')) {
      console.log('ℹ️ Unit column already exists');
    } else {
      console.warn('⚠️ Migration warning:', error.message);
    }
  }

  // Migration: Add reorder_level column if not exists
  try {
    db.exec(`
      ALTER TABLE products ADD COLUMN reorder_level INTEGER DEFAULT 10;
    `);
    console.log('✅ Migration: Added reorder_level column to products table');
  } catch (error) {
    if (error.message.includes('duplicate column name')) {
      console.log('ℹ️ reorder_level column already exists');
    } else {
      console.warn('⚠️ Migration warning:', error.message);
    }
  }

  // Migration: Make SKU nullable in existing databases
  try {
    // Check if there are any products
    const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
    
    if (productCount.count > 0) {
      console.log('ℹ️ Existing products found. SKU constraint cannot be changed dynamically.');
      console.log('ℹ️ New products can be created without SKU.');
    }
  } catch (error) {
    console.warn('⚠️ Migration check warning:', error.message);
  }
}

// Check if database is configured
function checkIfConfigured() {
  try {
    const documentsPath = getDocumentsPath();
    const appFolderName = 'AECBYTE_POSH';
    const appFolderPath = path.join(documentsPath, appFolderName);

    console.log('Checking if database is configured...');
    console.log('Looking for database in:', appFolderPath);

    if (!fs.existsSync(appFolderPath)) {
      console.log('App folder does not exist');
      return { configured: false };
    }

    const folders = fs.readdirSync(appFolderPath);
    console.log('Found folders:', folders);

    if (folders.length === 0) {
      console.log('No shop folders found');
      return { configured: false };
    }

    const shopFolder = folders[0];
    const possibleDbPath = path.join(appFolderPath, shopFolder, 'pos_database.db');
    console.log('Checking database at:', possibleDbPath);

    if (!fs.existsSync(possibleDbPath)) {
      console.log('Database file does not exist');
      return { configured: false };
    }

    dbPath = possibleDbPath;
    if (!db) {
      console.log('Database found, opening connection...');
      db = new Database(dbPath);
      
      // Run migrations on existing database
      try {
        db.exec(`ALTER TABLE products ADD COLUMN unit TEXT NOT NULL DEFAULT 'piece';`);
        console.log('✅ Added unit column to existing database');
      } catch (e) {
        if (!e.message.includes('duplicate column')) {
          console.warn('Migration warning:', e.message);
        }
      }
      
      try {
        db.exec(`ALTER TABLE products ADD COLUMN reorder_level INTEGER DEFAULT 10;`);
        console.log('✅ Added reorder_level column to existing database');
      } catch (e) {
        if (!e.message.includes('duplicate column')) {
          console.warn('Migration warning:', e.message);
        }
      }
    }

    const shopConfig = db.prepare('SELECT * FROM shop_config LIMIT 1').get();
    console.log('Shop config found:', shopConfig ? 'Yes' : 'No');

    if (shopConfig) {
      return { configured: true, config: shopConfig, dbPath };
    }

    return { configured: false };
  } catch (error) {
    console.error('Error checking configuration:', error);
    return { configured: false, error: error.message };
  }
}
// Create a new user
function createUser(userId, password, role, fullName, email, phoneNumber) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    // 🔍 Step 1: Check if email already exists
    const existingUser = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
    if (existingUser) {
      throw new Error('Email already exists. Please use a different email.');
    }

    // ✅ Step 2: Proceed to create new user
    const id = generateId();
    const passwordHash = hashPassword(password);

    const insertUser = db.prepare(`
      INSERT INTO users (id, email, password_hash, role, full_name, user_id_display, phone_number)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(id, email, passwordHash, role, fullName, userId, phoneNumber);

    console.log('✅ User created successfully:', userId);

    return {
      success: true,
      user: {
        id,
        email,
        role,
        full_name: fullName,
        user_id_display: userId,
        phone_number: phoneNumber
      }
    };

  } catch (error) {
    // 💡 Step 3: Handle SQLite "duplicate" error cleanly
    if (error.message.includes('UNIQUE constraint failed')) {
      console.error('❌ Email already exists in database:', email);
      return { success: false, error: 'Email already registered. Please use a different one.' };
    }

    console.error('Error creating user:', error);
    return { success: false, error: error.message };
  }
}
// Login user
function loginUser(userId, password) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    console.log('🔐 Login attempt for userId:', userId);

    const passwordHash = hashPassword(password);
    console.log('🔑 Password hash generated');

    const user = db.prepare(`
      SELECT * FROM users 
      WHERE user_id_display = ? AND password_hash = ?
    `).get(userId, passwordHash);

    console.log('👤 User lookup result:', user ? 'FOUND' : 'NOT FOUND');

    if (!user) {
      const userExists = db.prepare('SELECT user_id_display FROM users WHERE user_id_display = ?').get(userId);
      if (userExists) {
        console.log('❌ User exists but password incorrect');
        return { success: false, error: 'Invalid password' };
      } else {
        console.log('❌ User does not exist');
        return { success: false, error: 'User not found' };
      }
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now, user.id);

    delete user.password_hash;

    console.log('✅ Login successful for:', user.full_name);
    return { success: true, user };
  } catch (error) {
    console.error('❌ Login error:', error);
    return { success: false, error: error.message };
  }
}

// Get shop configuration
function getShopConfig() {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const config = db.prepare('SELECT * FROM shop_config LIMIT 1').get();
    return { success: true, config };
  } catch (error) {
    console.error('Error getting shop config:', error);
    return { success: false, error: error.message };
  }
}

// Update shop configuration
function updateShopConfig(updates) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const fields = [];
    const values = [];

    if (updates.shop_name) {
      fields.push('shop_name = ?');
      values.push(updates.shop_name);
    }
    if (updates.plan_type) {
      fields.push('plan_type = ?');
      values.push(updates.plan_type);
    }
    if (updates.license_expiry) {
      fields.push('license_expiry = ?');
      values.push(updates.license_expiry);
    }
    if (updates.gstin !== undefined) {
      fields.push('gstin = ?');
      values.push(updates.gstin);
    }
    if (updates.phone !== undefined) {
      fields.push('phone = ?');
      values.push(updates.phone);
    }
    if (updates.address !== undefined) {
      fields.push('address = ?');
      values.push(updates.address);
    }

    if (fields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }

    const query = `UPDATE shop_config SET ${fields.join(', ')} WHERE id = (SELECT id FROM shop_config LIMIT 1)`;
    db.prepare(query).run(...values);

    return { success: true };
  } catch (error) {
    console.error('Error updating shop config:', error);
    return { success: false, error: error.message };
  }
}

// Get all users
function getAllUsers() {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const users = db.prepare(`
      SELECT id, email, role, full_name, user_id_display, phone_number, 
             profile_photo, password_hash, created_at, last_login
      FROM users
      ORDER BY created_at DESC
    `).all();

    console.log('📊 getAllUsers returned:', users.length, 'users');
    return { success: true, users };
  } catch (error) {
    console.error('Error getting users:', error);
    return { success: false, error: error.message };
  }
}

// Update user
function updateUser(id, updates) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const fields = [];
    const values = [];

    if (updates.full_name) {
      fields.push('full_name = ?');
      values.push(updates.full_name);
    }
    if (updates.email) {
      fields.push('email = ?');
      values.push(updates.email);
    }
    if (updates.phone_number !== undefined) {
      fields.push('phone_number = ?');
      values.push(updates.phone_number);
    }
    if (updates.profile_photo !== undefined) {
      fields.push('profile_photo = ?');
      values.push(updates.profile_photo);
    }
    if (updates.password) {
      fields.push('password_hash = ?');
      values.push(hashPassword(updates.password));
    }

    if (fields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }

    values.push(id);
    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    db.prepare(query).run(...values);

    return { success: true };
  } catch (error) {
    console.error('Error updating user:', error);
    return { success: false, error: error.message };
  }
}

// Delete user
function deleteUser(id) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return { success: true };
  } catch (error) {
    console.error('Error deleting user:', error);
    return { success: false, error: error.message };
  }
}

// Get all products
function getAllProducts() {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const products = db.prepare(`
      SELECT * FROM products 
      WHERE is_active = 1 
      ORDER BY name ASC
    `).all();

    return { success: true, products };
  } catch (error) {
    console.error('Error getting products:', error);
    return { success: false, error: error.message };
  }
}

// Create customer
function createCustomer(customerData) {
  try {
    if (!db) throw new Error('Database not initialized');

    const customerId = generateId();

    const stmt = db.prepare(`
      INSERT INTO customers (id, customer_name, phone_number, source, address, total_credit, total_paid)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      customerId,
      customerData.customer_name,
      customerData.phone_number || null,
      customerData.source || null,
      customerData.address || null,
      0,
      0
    );

    console.log('✅ Customer created:', customerId);
    return { success: true, customerId };
  } catch (error) {
    console.error('Error creating customer:', error);
    return { success: false, error: error.message };
  }
}

// Get all customers
function getAllCustomers() {
  try {
    if (!db) throw new Error('Database not initialized');

    const stmt = db.prepare(`
      SELECT * FROM customers ORDER BY customer_name ASC
    `);

    const customers = stmt.all();
    return { success: true, customers };
  } catch (error) {
    console.error('Error getting customers:', error);
    return { success: false, error: error.message };
  }
}

// Create ledger entry with items
function createLedgerEntry(entryData) {
  try {
    if (!db) throw new Error('Database not initialized');

    const entryId = generateId();

    const entryStmt = db.prepare(`
      INSERT INTO ledger_entries (id, customer_id, entry_type, amount, description, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    entryStmt.run(
      entryId,
      entryData.customer_id,
      entryData.entry_type,
      entryData.amount,
      entryData.description || null,
      entryData.created_by || null
    );

    if (entryData.items && entryData.items.length > 0) {
      const itemStmt = db.prepare(`
        INSERT INTO ledger_items (id, ledger_entry_id, product_id, product_name, quantity, unit_price, total_amount)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      entryData.items.forEach(item => {
        const itemId = generateId();
        itemStmt.run(
          itemId,
          entryId,
          item.product_id || null,
          item.product_name,
          item.quantity,
          item.unit_price,
          item.total_amount
        );

        if (item.product_id) {
          if (entryData.entry_type === 'sale') {
            db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?')
              .run(item.quantity, item.product_id);
          } else if (entryData.entry_type === 'return') {
            db.prepare('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?')
              .run(item.quantity, item.product_id);
          }
        }
      });
    }

    if (entryData.entry_type === 'sale') {
      db.prepare('UPDATE customers SET total_credit = total_credit + ?, updated_at = datetime("now") WHERE id = ?')
        .run(entryData.amount, entryData.customer_id);
    } else if (entryData.entry_type === 'payment') {
      db.prepare('UPDATE customers SET total_paid = total_paid + ?, updated_at = datetime("now") WHERE id = ?')
        .run(entryData.amount, entryData.customer_id);
    }

    console.log('✅ Ledger entry created:', entryId);
    return { success: true, entryId };
  } catch (error) {
    console.error('Error creating ledger entry:', error);
    return { success: false, error: error.message };
  }
}

// Get ledger entries for a customer
function getCustomerLedger(customerId) {
  try {
    if (!db) throw new Error('Database not initialized');

    const entries = db.prepare(`
      SELECT * FROM ledger_entries WHERE customer_id = ? ORDER BY entry_date DESC
    `).all(customerId);

    entries.forEach(entry => {
      entry.items = db.prepare(`
        SELECT * FROM ledger_items WHERE ledger_entry_id = ?
      `).all(entry.id);
    });

    return { success: true, entries };
  } catch (error) {
    console.error('Error getting customer ledger:', error);
    return { success: false, error: error.message };
  }
}

// Update customer
function updateCustomer(customerId, updates) {
  try {
    if (!db) throw new Error('Database not initialized');

    const fields = [];
    const values = [];

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    });

    fields.push('updated_at = datetime("now")');
    values.push(customerId);

    const stmt = db.prepare(`
      UPDATE customers SET ${fields.join(', ')} WHERE id = ?
    `);

    stmt.run(...values);

    return { success: true };
  } catch (error) {
    console.error('Error updating customer:', error);
    return { success: false, error: error.message };
  }
}

// Delete customer
function deleteCustomer(customerId) {
  try {
    if (!db) throw new Error('Database not initialized');

    db.prepare('DELETE FROM customers WHERE id = ?').run(customerId);

    return { success: true };
  } catch (error) {
    console.error('Error deleting customer:', error);
    return { success: false, error: error.message };
  }
}

// Create product - UPDATED VERSION
function createProduct(product) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const id = generateId();

    console.log('Creating product with data:', JSON.stringify(product, null, 2));

    const insertProduct = db.prepare(`
      INSERT INTO products (
        id, name, description, category, price, gst_rate, unit,
        stock_quantity, low_stock_threshold, reorder_level, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertProduct.run(
      id,
      product.name,
      product.description || null,
      product.category,
      product.price,
      product.gst_rate || 0,
      product.unit || 'piece',
      product.stock_quantity || 0,
      product.low_stock_threshold || 10,
      product.reorder_level || product.low_stock_threshold || 10,
      product.image_url || null
    );

    console.log('✅ Product created successfully:', id);
    return { success: true, productId: id };
  } catch (error) {
    console.error('❌ Error creating product:', error);
    return { success: false, error: error.message };
  }
}

// Update product - UPDATED VERSION
function updateProduct(id, updates) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const fields = [];
    const values = [];

    // Handle all possible update fields
    const allowedFields = [
      'name', 'description', 'category', 'price', 'gst_rate', 'unit',
      'stock_quantity', 'low_stock_threshold', 'reorder_level', 'image_url', 'is_active'
    ];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(updates[field]);
      }
    });

    if (fields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }

    fields.push('updated_at = datetime("now")');
    values.push(id);

    const query = `UPDATE products SET ${fields.join(', ')} WHERE id = ?`;
    
    console.log('Updating product:', id, 'with fields:', fields);
    db.prepare(query).run(...values);

    console.log('✅ Product updated successfully:', id);
    return { success: true };
  } catch (error) {
    console.error('❌ Error updating product:', error);
    return { success: false, error: error.message };
  }
}

// Delete product
function deleteProduct(id) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(id);
    return { success: true };
  } catch (error) {
    console.error('Error deleting product:', error);
    return { success: false, error: error.message };
  }
}
// Create transaction
function createTransaction(transaction) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    const transactionId = generateId();
    const billNumber = `BILL-${Date.now()}`;

    console.log('💰 Creating transaction:', transactionId);

    const insertTransaction = db.prepare(`
      INSERT INTO transactions (
        id, bill_number, counter_user_id, customer_name, customer_phone,
        subtotal, discount_amount, gst_amount, total_amount, payment_method, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertTransaction.run(
      transactionId,
      billNumber,
      transaction.counter_user_id || null,
      transaction.customer_name || null,
      transaction.customer_phone || null,
      transaction.subtotal || 0,
      transaction.discount_amount || 0,
      transaction.gst_amount || 0,
      transaction.total_amount,
      transaction.payment_method,
      'completed'
    );

    const insertItem = db.prepare(`
      INSERT INTO transaction_items (
        id, transaction_id, product_id, product_name, quantity, unit_price, 
        gst_rate, gst_amount, subtotal, total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    transaction.items.forEach(item => {
      const itemId = generateId();
      const itemSubtotal = item.unit_price * item.quantity;
      const itemGst = (itemSubtotal * item.gst_rate) / 100;
      const itemTotal = itemSubtotal + itemGst;

      insertItem.run(
        itemId,
        transactionId,
        item.product_id,
        item.product_name,
        item.quantity,
        item.unit_price,
        item.gst_rate,
        itemGst,
        itemSubtotal,
        itemTotal
      );

      db.prepare(`
        UPDATE products 
        SET stock_quantity = stock_quantity - ? 
        WHERE id = ?
      `).run(item.quantity, item.product_id);

      const logId = generateId();
      db.prepare(`
        INSERT INTO inventory_log (
          id, product_id, change_type, quantity_change, 
          previous_quantity, new_quantity, reference_id, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        logId,
        item.product_id,
        'sale',
        -item.quantity,
        item.current_stock || 0,
        (item.current_stock || 0) - item.quantity,
        transactionId,
        `Sale - Bill ${billNumber}`
      );
    });

    console.log('✅ Transaction created successfully:', billNumber);
    return { success: true, transactionId, billNumber };
  } catch (error) {
    console.error('Error creating transaction:', error);
    return { success: false, error: error.message };
  }
}

// Get transactions
function getTransactions(filters = {}) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    let query = 'SELECT * FROM transactions WHERE 1=1';
    const params = [];
    
    if (filters.startDate) {
      query += ' AND DATE(transaction_date) >= DATE(?)';
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ' AND DATE(transaction_date) <= DATE(?)';
      params.push(filters.endDate);
    }

    if (filters.paymentMethod) {
      query += ' AND payment_method = ?';
      params.push(filters.paymentMethod);
    }

    query += ' ORDER BY transaction_date DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    const transactions = db.prepare(query).all(...params);
    return { success: true, transactions };
  } catch (error) {
    console.error('Error getting transactions:', error);
    return { success: false, error: error.message };
  }
}

// Get analytics - **THIS IS THE FIXED VERSION**
function getAnalytics(startDate, endDate) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }

    console.log('📊 getAnalytics called with:', { startDate, endDate });

    let dateFilter = '';
    const params = [];

    if (startDate && endDate) {
      // Use DATE() function to compare only the date part
      dateFilter = 'WHERE DATE(transaction_date) BETWEEN DATE(?) AND DATE(?)';
      params.push(startDate, endDate);
    }

    console.log('📊 Date filter:', dateFilter, 'Params:', params);

    const totalSales = db.prepare(`
      SELECT 
        COUNT(*) as total_transactions,
        COALESCE(SUM(total_amount), 0) as total_revenue,
        COALESCE(SUM(gst_amount), 0) as total_gst
      FROM transactions
      ${dateFilter}
    `).get(...params);

    console.log('📊 Total sales query result:', totalSales);

    const topProducts = db.prepare(`
      SELECT 
        p.name,
        p.category,
        SUM(ti.quantity) as total_sold,
        COALESCE(SUM(ti.total), 0) as total_revenue
      FROM transaction_items ti
      JOIN products p ON ti.product_id = p.id
      JOIN transactions t ON ti.transaction_id = t.id
      ${dateFilter.replace('transaction_date', 't.transaction_date')}
      GROUP BY ti.product_id
      ORDER BY total_sold DESC
      LIMIT 10
    `).all(...params);

    console.log('📊 Top products count:', topProducts.length);

    const paymentMethods = db.prepare(`
      SELECT 
        payment_method,
        COUNT(*) as count,
        COALESCE(SUM(total_amount), 0) as total
      FROM transactions
      ${dateFilter}
      GROUP BY payment_method
    `).all(...params);

    const dailySales = db.prepare(`
      SELECT 
        DATE(transaction_date) as date,
        COUNT(*) as transactions,
        COALESCE(SUM(total_amount), 0) as revenue
      FROM transactions
      ${dateFilter}
      GROUP BY DATE(transaction_date)
      ORDER BY date DESC
      LIMIT 30
    `).all(...params);

    console.log('📊 Daily sales count:', dailySales.length);

    const result = {
      success: true,
      analytics: {
        totalSales,
        topProducts,
        paymentMethods,
        dailySales
      }
    };

    console.log('📊 Returning analytics result:', JSON.stringify(result, null, 2));

    return result;
  } catch (error) {
    console.error('❌ Error getting analytics:', error);
    return { success: false, error: error.message };
  }
}

// Execute query
function executeQuery(query, params = []) {
  try {
    if (!db) {
      throw new Error('Database not initialized');
    }
    console.log('Executing query:', query);

    if (query.trim().toUpperCase().startsWith('SELECT')) {
      const stmt = db.prepare(query);
      const data = stmt.all(...params);
      return { success: true, data };
    } else {
      const stmt = db.prepare(query);
      const result = stmt.run(...params);
      return { success: true, changes: result.changes };
    }
  } catch (error) {
    console.error('Error executing query:', error);
    return { success: false, error: error.message };
  }
}

// Close database connection
function closeDatabase() {
  if (db) {
    try {
      db.close();
      db = null;
      dbPath = null;
      console.log('Database connection closed');
    } catch (error) {
      console.error('Error closing database:', error);
    }
  }
}

// ========== SUPPLIER LEDGER/KHATA SYSTEM ==========

// Create supplier with advance payment support
function createSupplier(supplierData) {
  try {
    if (!db) throw new Error('Database not initialized');

    const supplierId = generateId();

    const stmt = db.prepare(`
      INSERT INTO suppliers (id, supplier_name, phone_number, address, advance_payment, total_supplied_value, total_paid)
      VALUES (?, ?, ?, ?, ?, 0, 0)
    `);

    stmt.run(
      supplierId,
      supplierData.supplier_name,
      supplierData.phone_number || null,
      supplierData.address || null,
      supplierData.advance_payment || 0
    );

    // If there's an advance payment, create an opening ledger entry
    if (supplierData.advance_payment && supplierData.advance_payment > 0) {
      const ledgerId = generateId();
      db.prepare(`
        INSERT INTO supplier_ledger (
          id, supplier_id, entry_date, entry_type, description,
          debit_amount, credit_amount, balance, created_by
        ) VALUES (?, ?, datetime('now'), 'payment', 'Opening advance payment', 0, ?, ?, ?)
      `).run(
        ledgerId,
        supplierId,
        supplierData.advance_payment,
        -supplierData.advance_payment,
        supplierData.created_by || null
      );
    }

    console.log('✅ Supplier created:', supplierId);
    return { success: true, supplierId };
  } catch (error) {
    console.error('Error creating supplier:', error);
    return { success: false, error: error.message };
  }
}

// Get all suppliers with balance calculation
function getAllSuppliers() {
  try {
    if (!db) throw new Error('Database not initialized');

    const suppliers = db.prepare(`
      SELECT 
        id,
        supplier_name,
        phone_number,
        address,
        total_supplied_value,
        total_paid,
        advance_payment,
        (total_supplied_value - total_paid - advance_payment) as balance,
        created_at,
        updated_at
      FROM suppliers 
      ORDER BY supplier_name ASC
    `).all();

    return { success: true, suppliers };
  } catch (error) {
    console.error('Error getting suppliers:', error);
    return { success: false, error: error.message };
  }
}

// Update supplier
function updateSupplier(supplierId, updates) {
  try {
    if (!db) throw new Error('Database not initialized');

    const fields = [];
    const values = [];

    if (updates.supplier_name !== undefined) {
      fields.push('supplier_name = ?');
      values.push(updates.supplier_name);
    }
    if (updates.phone_number !== undefined) {
      fields.push('phone_number = ?');
      values.push(updates.phone_number);
    }
    if (updates.address !== undefined) {
      fields.push('address = ?');
      values.push(updates.address);
    }

    if (fields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }

    fields.push('updated_at = datetime("now")');
    values.push(supplierId);

    db.prepare(`UPDATE suppliers SET ${fields.join(', ')} WHERE id = ?`).run(...values);

    return { success: true };
  } catch (error) {
    console.error('Error updating supplier:', error);
    return { success: false, error: error.message };
  }
}

// Delete supplier
function deleteSupplier(supplierId) {
  try {
    if (!db) throw new Error('Database not initialized');

    db.prepare('DELETE FROM suppliers WHERE id = ?').run(supplierId);

    return { success: true };
  } catch (error) {
    console.error('Error deleting supplier:', error);
    return { success: false, error: error.message };
  }
}
// Create supplier ledger entry (purchase, payment, return, adjustment)
function createSupplierLedgerEntry(entryData) {
  try {
    if (!db) throw new Error('Database not initialized');

    const entryId = generateId();

    // Calculate amounts based on entry type
    let debitAmount = 0;
    let creditAmount = 0;

    if (entryData.entry_type === 'purchase') {
      // Purchase increases what we owe (debit)
      debitAmount = entryData.quantity && entryData.rate 
        ? entryData.quantity * entryData.rate 
        : entryData.debit_amount || 0;
    } else if (entryData.entry_type === 'payment') {
      // Payment reduces what we owe (credit)
      creditAmount = entryData.credit_amount || 0;
    } else if (entryData.entry_type === 'return') {
      // Return reduces what we owe (credit)
      creditAmount = entryData.quantity && entryData.rate 
        ? entryData.quantity * entryData.rate 
        : entryData.credit_amount || 0;
    } else if (entryData.entry_type === 'adjustment') {
      debitAmount = entryData.debit_amount || 0;
      creditAmount = entryData.credit_amount || 0;
    }

    // Get current balance
    const lastEntry = db.prepare(`
      SELECT balance FROM supplier_ledger
      WHERE supplier_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(entryData.supplier_id);

    const currentBalance = lastEntry ? lastEntry.balance : 0;
    const newBalance = currentBalance + debitAmount - creditAmount;

    // Insert ledger entry
    db.prepare(`
      INSERT INTO supplier_ledger (
        id, supplier_id, entry_date, entry_type, description,
        product_name, quantity, rate,
        debit_amount, credit_amount, balance,
        reference_number, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      entryId,
      entryData.supplier_id,
      entryData.entry_date || new Date().toISOString(),
      entryData.entry_type,
      entryData.description,
      entryData.product_name || null,
      entryData.quantity || null,
      entryData.rate || null,
      debitAmount,
      creditAmount,
      newBalance,
      entryData.reference_number || null,
      entryData.notes || null,
      entryData.created_by || null
    );

    // Update supplier totals
    if (entryData.entry_type === 'purchase') {
      db.prepare(`
        UPDATE suppliers
        SET total_supplied_value = total_supplied_value + ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(debitAmount, entryData.supplier_id);
    } else if (entryData.entry_type === 'payment') {
      db.prepare(`
        UPDATE suppliers
        SET total_paid = total_paid + ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(creditAmount, entryData.supplier_id);
    } else if (entryData.entry_type === 'return') {
      db.prepare(`
        UPDATE suppliers
        SET total_supplied_value = total_supplied_value - ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(creditAmount, entryData.supplier_id);
    }

    console.log('✅ Ledger entry created:', entryId);
    return { success: true, entryId, newBalance };
  } catch (error) {
    console.error('Error creating ledger entry:', error);
    return { success: false, error: error.message };
  }
}

// Get supplier ledger with filters
function getSupplierLedger(supplierId, filters = {}) {
  try {
    if (!db) throw new Error('Database not initialized');

    let query = `
      SELECT * FROM supplier_ledger
      WHERE supplier_id = ?
    `;
    const params = [supplierId];

    // Add date filters
    if (filters.startDate) {
      query += ' AND entry_date >= ?';
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      query += ' AND entry_date <= ?';
      params.push(filters.endDate);
    }

    query += ' ORDER BY entry_date DESC, created_at DESC';

    const ledger = db.prepare(query).all(...params);

    return { success: true, ledger };
  } catch (error) {
    console.error('Error getting supplier ledger:', error);
    return { success: false, error: error.message };
  }
}

// Update ledger entry
function updateSupplierLedgerEntry(entryId, updates) {
  try {
    if (!db) throw new Error('Database not initialized');

    // Get the entry and supplier
    const entry = db.prepare('SELECT supplier_id FROM supplier_ledger WHERE id = ?').get(entryId);
    if (!entry) {
      throw new Error('Ledger entry not found');
    }

    const fields = [];
    const values = [];

    if (updates.entry_date !== undefined) {
      fields.push('entry_date = ?');
      values.push(updates.entry_date);
    }
    if (updates.entry_type !== undefined) {
      fields.push('entry_type = ?');
      values.push(updates.entry_type);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.product_name !== undefined) {
      fields.push('product_name = ?');
      values.push(updates.product_name);
    }
    if (updates.quantity !== undefined) {
      fields.push('quantity = ?');
      values.push(updates.quantity);
    }
    if (updates.rate !== undefined) {
      fields.push('rate = ?');
      values.push(updates.rate);
    }
    if (updates.debit_amount !== undefined) {
      fields.push('debit_amount = ?');
      values.push(updates.debit_amount);
    }
    if (updates.credit_amount !== undefined) {
      fields.push('credit_amount = ?');
      values.push(updates.credit_amount);
    }
    if (updates.reference_number !== undefined) {
      fields.push('reference_number = ?');
      values.push(updates.reference_number);
    }
    if (updates.notes !== undefined) {
      fields.push('notes = ?');
      values.push(updates.notes);
    }

    if (fields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }

    values.push(entryId);
    db.prepare(`UPDATE supplier_ledger SET ${fields.join(', ')} WHERE id = ?`).run(...values);

    // Recalculate all balances for this supplier
    recalculateSupplierBalances(entry.supplier_id);

    return { success: true };
  } catch (error) {
    console.error('Error updating ledger entry:', error);
    return { success: false, error: error.message };
  }
}

// Delete ledger entry
function deleteSupplierLedgerEntry(entryId) {
  try {
    if (!db) throw new Error('Database not initialized');

    // Get supplier ID before deleting
    const entry = db.prepare('SELECT supplier_id FROM supplier_ledger WHERE id = ?').get(entryId);
    if (!entry) {
      throw new Error('Ledger entry not found');
    }

    db.prepare('DELETE FROM supplier_ledger WHERE id = ?').run(entryId);

    // Recalculate all balances for this supplier
    recalculateSupplierBalances(entry.supplier_id);

    return { success: true };
  } catch (error) {
    console.error('Error deleting ledger entry:', error);
    return { success: false, error: error.message };
  }
}

// Recalculate supplier balances
function recalculateSupplierBalances(supplierId) {
  try {
    if (!db) throw new Error('Database not initialized');

    // Get all entries in chronological order
    const entries = db.prepare(`
      SELECT id, debit_amount, credit_amount
      FROM supplier_ledger
      WHERE supplier_id = ?
      ORDER BY entry_date ASC, created_at ASC
    `).all(supplierId);

    let runningBalance = 0;

    // Update each entry's balance
    for (const entry of entries) {
      runningBalance = runningBalance + entry.debit_amount - entry.credit_amount;
      db.prepare('UPDATE supplier_ledger SET balance = ? WHERE id = ?')
        .run(runningBalance, entry.id);
    }

    // Recalculate supplier totals
    const totals = db.prepare(`
      SELECT 
        SUM(CASE WHEN entry_type = 'purchase' THEN debit_amount ELSE 0 END) as total_purchases,
        SUM(CASE WHEN entry_type = 'payment' THEN credit_amount ELSE 0 END) as total_payments,
        SUM(CASE WHEN entry_type = 'return' THEN credit_amount ELSE 0 END) as total_returns
      FROM supplier_ledger
      WHERE supplier_id = ?
    `).get(supplierId);

    const totalSupplied = (totals.total_purchases || 0) - (totals.total_returns || 0);
    const totalPaid = totals.total_payments || 0;

    db.prepare(`
      UPDATE suppliers
      SET total_supplied_value = ?,
          total_paid = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(totalSupplied, totalPaid, supplierId);

    return { success: true };
  } catch (error) {
    console.error('Error recalculating balances:', error);
    return { success: false, error: error.message };
  }
}

// Get ledger summary
function getSupplierLedgerSummary() {
  try {
    if (!db) throw new Error('Database not initialized');

    const summary = db.prepare(`
      SELECT 
        COUNT(*) as total_suppliers,
        SUM(CASE WHEN (total_supplied_value - total_paid - advance_payment) > 0 
            THEN (total_supplied_value - total_paid - advance_payment) ELSE 0 END) as total_payable,
        SUM(CASE WHEN (total_supplied_value - total_paid - advance_payment) < 0 
            THEN ABS(total_supplied_value - total_paid - advance_payment) ELSE 0 END) as total_receivable,
        SUM(total_supplied_value - total_paid - advance_payment) as net_balance
      FROM suppliers
    `).get();

    return { 
      success: true, 
      summary: {
        total_suppliers: summary.total_suppliers || 0,
        total_payable: summary.total_payable || 0,
        total_receivable: summary.total_receivable || 0,
        net_balance: summary.net_balance || 0
      }
    };
  } catch (error) {
    console.error('Error getting ledger summary:', error);
    return { success: false, error: error.message };
  }
}

// ========== INVENTORY RECEIPTS SYSTEM ==========

// Create inventory receipt
function createInventoryReceipt(receiptData) {
  try {
    if (!db) throw new Error('Database not initialized');

    const receiptId = generateId();
    const receiptNumber = `REC-${Date.now()}`;

    console.log('📦 Creating inventory receipt:', receiptNumber);
    console.log('Receipt data:', JSON.stringify(receiptData, null, 2));

    // Validate supplier exists if supplier_id is provided
    if (receiptData.supplier_id) {
      const supplierExists = db.prepare('SELECT id FROM suppliers WHERE id = ?').get(receiptData.supplier_id);
      if (!supplierExists) {
        console.error('Supplier not found with ID:', receiptData.supplier_id);
        const allSuppliers = db.prepare('SELECT id, supplier_name FROM suppliers').all();
        console.log('Available suppliers:', allSuppliers);
        throw new Error(`Supplier with ID ${receiptData.supplier_id} not found`);
      }
      console.log('✓ Supplier validated:', supplierExists);
    }

    // Begin transaction
    const insertReceipt = db.prepare(`
      INSERT INTO inventory_receipts (
        id, receipt_number, supplier_id, receipt_date, 
        total_amount, payment_mode, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertReceipt.run(
      receiptId,
      receiptNumber,
      receiptData.supplier_id || null,
      receiptData.receipt_date || new Date().toISOString().split('T')[0],
      receiptData.total_amount || 0,
      receiptData.payment_mode || 'cash',
      receiptData.notes || null
    );

    console.log('✓ Receipt header created');

    // Insert receipt items
    if (receiptData.items && receiptData.items.length > 0) {
      const insertItem = db.prepare(`
        INSERT INTO inventory_receipt_items (
          id, receipt_id, item_name, quantity, unit, price_per_unit
        ) VALUES (?, ?, ?, ?, ?, ?)
      `);

      receiptData.items.forEach(item => {
        const itemId = generateId();
        console.log('Inserting item:', JSON.stringify(item, null, 2));
        
        const itemName = item.item_name || item.itemName || item.name || '';
        const quantity = parseFloat(item.quantity) || 0;
        const unit = item.unit || 'unit';
        
        const pricePerUnit = parseFloat(
          item.price_per_unit || 
          item.pricePerUnit || 
          item.price || 
          item.unit_price ||
          item.unitPrice ||
          item.rate ||
          0
        );
        
        console.log('Parsed values:', {
          itemName,
          quantity,
          unit,
          pricePerUnit
        });
        
        if (!itemName) {
          throw new Error('Item name is required');
        }
        
        if (pricePerUnit === 0 || isNaN(pricePerUnit)) {
          console.error('Price issue - item object:', item);
          throw new Error(`Price per unit is required for item: ${itemName}. Received: ${pricePerUnit}`);
        }
        
        insertItem.run(
          itemId,
          receiptId,
          itemName,
          quantity,
          unit,
          pricePerUnit
        );
      });
      
      console.log(`✓ ${receiptData.items.length} item(s) inserted`);
    }

    // If supplier is specified, create a ledger entry
    if (receiptData.supplier_id) {
      console.log('Creating supplier ledger entry...');
      
      const lastEntry = db.prepare(`
        SELECT balance FROM supplier_ledger
        WHERE supplier_id = ?
        ORDER BY created_at DESC
        LIMIT 1
      `).get(receiptData.supplier_id);

      const currentBalance = lastEntry ? lastEntry.balance : 0;
      const newBalance = currentBalance + receiptData.total_amount;

      console.log('Current balance:', currentBalance, '-> New balance:', newBalance);

      const ledgerId = generateId();
      db.prepare(`
        INSERT INTO supplier_ledger (
          id, supplier_id, entry_date, entry_type, description,
          debit_amount, credit_amount, balance, reference_number, created_by
        ) VALUES (?, ?, ?, 'purchase', ?, ?, 0, ?, ?, ?)
      `).run(
        ledgerId,
        receiptData.supplier_id,
        receiptData.receipt_date || new Date().toISOString().split('T')[0],
        `Goods received - ${receiptNumber}`,
        receiptData.total_amount,
        newBalance,
        receiptNumber,
        receiptData.created_by || null
      );

      console.log('✓ Ledger entry created');

      db.prepare(`
        UPDATE suppliers
        SET total_supplied_value = total_supplied_value + ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(receiptData.total_amount, receiptData.supplier_id);
      
      console.log('✓ Supplier totals updated');
    }

    console.log('✅ Inventory receipt created successfully:', receiptNumber);
    return { success: true, receiptId, receipt_number: receiptNumber };
  } catch (error) {
    console.error('❌ Error creating inventory receipt:', error);
    return { success: false, error: error.message };
  }
}

// Get all receipts with filters
function getAllReceipts(filters = {}) {
  try {
    if (!db) throw new Error('Database not initialized');

    let query = `
      SELECT 
        ir.id,
        ir.receipt_number,
        ir.supplier_id,
        s.supplier_name,
        ir.receipt_date,
        ir.total_amount,
        ir.payment_mode,
        ir.notes,
        ir.created_at
      FROM inventory_receipts ir
      LEFT JOIN suppliers s ON ir.supplier_id = s.id
      WHERE 1=1
    `;
    
    const params = [];

    if (filters.supplier_id) {
      query += ' AND ir.supplier_id = ?';
      params.push(filters.supplier_id);
    }

    if (filters.start_date) {
      query += ' AND ir.receipt_date >= ?';
      params.push(filters.start_date);
    }

    if (filters.end_date) {
      query += ' AND ir.receipt_date <= ?';
      params.push(filters.end_date);
    }

    query += ' ORDER BY ir.receipt_date DESC, ir.created_at DESC';

    const receipts = db.prepare(query).all(...params);

    receipts.forEach(receipt => {
      receipt.items = db.prepare(`
        SELECT 
          id, item_name, quantity, unit, price_per_unit,
          (quantity * price_per_unit) as total_price
        FROM inventory_receipt_items 
        WHERE receipt_id = ?
      `).all(receipt.id);
    });

    return { success: true, receipts };
  } catch (error) {
    console.error('Error getting receipts:', error);
    return { success: false, error: error.message };
  }
}

// Get receipt by ID
function getReceiptById(receiptId) {
  try {
    if (!db) throw new Error('Database not initialized');

    const receipt = db.prepare(`
      SELECT 
        ir.id,
        ir.receipt_number,
        ir.supplier_id,
        s.supplier_name,
        s.phone_number,
        ir.receipt_date,
        ir.total_amount,
        ir.payment_mode,
        ir.notes,
        ir.created_at
      FROM inventory_receipts ir
      LEFT JOIN suppliers s ON ir.supplier_id = s.id
      WHERE ir.id = ?
    `).get(receiptId);

    if (!receipt) {
      return { success: false, error: 'Receipt not found' };
    }

    receipt.items = db.prepare(`
      SELECT 
        id, item_name, quantity, unit, price_per_unit,
        (quantity * price_per_unit) as total_price
      FROM inventory_receipt_items 
      WHERE receipt_id = ?
    `).all(receiptId);

    return { success: true, receipt };
  } catch (error) {
    console.error('Error getting receipt by ID:', error);
    return { success: false, error: error.message };
  }
}

// Delete receipt
function deleteReceipt(receiptId) {
  try {
    if (!db) throw new Error('Database not initialized');

    const receipt = db.prepare(`
      SELECT supplier_id, total_amount, receipt_number 
      FROM inventory_receipts 
      WHERE id = ?
    `).get(receiptId);

    if (!receipt) {
      throw new Error('Receipt not found');
    }

    db.prepare('DELETE FROM inventory_receipt_items WHERE receipt_id = ?').run(receiptId);
    db.prepare('DELETE FROM inventory_receipts WHERE id = ?').run(receiptId);

    if (receipt.supplier_id) {
      db.prepare('DELETE FROM supplier_ledger WHERE reference_number = ?')
        .run(receipt.receipt_number);

      db.prepare(`
        UPDATE suppliers 
        SET total_supplied_value = total_supplied_value - ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(receipt.total_amount, receipt.supplier_id);

      recalculateSupplierBalances(receipt.supplier_id);
    }

    console.log('✅ Receipt deleted:', receipt.receipt_number);
    return { success: true };
  } catch (error) {
    console.error('Error deleting receipt:', error);
    return { success: false, error: error.message };
  }
}

// ========== COUNTER EXPENSES SYSTEM ==========

/**
 * Create a counter expense entry
 */
function createCounterExpense(expenseData) {
  try {
    if (!db) throw new Error('Database not initialized');

    const expenseId = generateId();

    // Calculate balance and transaction type
    const amountDue = parseFloat(expenseData.amount_due) || 0;
    const amountPaid = parseFloat(expenseData.amount_paid) || 0;
    const balance = amountDue - amountPaid;
    
    // Determine transaction type
    // Credit: Customer owes us (balance > 0)
    // Debit: We owe customer (balance < 0)
    const transactionType = balance >= 0 ? 'credit' : 'debit';

    console.log('💰 Creating counter expense:', {
      expenseId,
      customer: expenseData.customer_name,
      amountDue,
      amountPaid,
      balance,
      transactionType
    });

    const stmt = db.prepare(`
      INSERT INTO counter_expenses (
        id, counter_user_id, customer_name, items_description,
        amount_due, amount_paid, balance, transaction_type, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      expenseId,
      expenseData.counter_user_id,
      expenseData.customer_name,
      expenseData.items_description,
      amountDue,
      amountPaid,
      balance,
      transactionType,
      expenseData.notes || null
    );

    console.log('✅ Counter expense created:', expenseId);
    return { success: true, expenseId };
  } catch (error) {
    console.error('❌ Error creating counter expense:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get counter expenses for a specific counter user
 */
function getCounterExpenses(counterUserId, filters = {}) {
  try {
    if (!db) throw new Error('Database not initialized');

    let query = `
      SELECT * FROM counter_expenses
      WHERE counter_user_id = ?
    `;
    const params = [counterUserId];

    // Add filters
    if (filters.startDate) {
      query += ' AND DATE(transaction_date) >= DATE(?)';
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ' AND DATE(transaction_date) <= DATE(?)';
      params.push(filters.endDate);
    }

    if (filters.customerName) {
      query += ' AND customer_name LIKE ?';
      params.push(`%${filters.customerName}%`);
    }

    if (filters.transactionType) {
      query += ' AND transaction_type = ?';
      params.push(filters.transactionType);
    }

    query += ' ORDER BY transaction_date DESC, created_at DESC';

    const expenses = db.prepare(query).all(...params);

    console.log(`📋 Found ${expenses.length} expenses for counter user:`, counterUserId);
    return { success: true, expenses };
  } catch (error) {
    console.error('❌ Error getting counter expenses:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update a counter expense entry
 */
function updateCounterExpense(expenseId, updates) {
  try {
    if (!db) throw new Error('Database not initialized');

    const fields = [];
    const values = [];

    if (updates.customer_name !== undefined) {
      fields.push('customer_name = ?');
      values.push(updates.customer_name);
    }

    if (updates.items_description !== undefined) {
      fields.push('items_description = ?');
      values.push(updates.items_description);
    }

    if (updates.amount_due !== undefined) {
      fields.push('amount_due = ?');
      values.push(parseFloat(updates.amount_due));
    }

    if (updates.amount_paid !== undefined) {
      fields.push('amount_paid = ?');
      values.push(parseFloat(updates.amount_paid));
    }

    if (updates.notes !== undefined) {
      fields.push('notes = ?');
      values.push(updates.notes);
    }

    if (fields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }

    // Recalculate balance and transaction type
    const expense = db.prepare('SELECT amount_due, amount_paid FROM counter_expenses WHERE id = ?').get(expenseId);
    if (!expense) {
      return { success: false, error: 'Expense not found' };
    }

    const amountDue = updates.amount_due !== undefined ? parseFloat(updates.amount_due) : expense.amount_due;
    const amountPaid = updates.amount_paid !== undefined ? parseFloat(updates.amount_paid) : expense.amount_paid;
    const balance = amountDue - amountPaid;
    const transactionType = balance >= 0 ? 'credit' : 'debit';

    fields.push('balance = ?');
    values.push(balance);

    fields.push('transaction_type = ?');
    values.push(transactionType);

    fields.push('updated_at = datetime("now")');
    values.push(expenseId);

    const query = `UPDATE counter_expenses SET ${fields.join(', ')} WHERE id = ?`;
    db.prepare(query).run(...values);

    console.log('✅ Counter expense updated:', expenseId);
    return { success: true };
  } catch (error) {
    console.error('❌ Error updating counter expense:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete a counter expense entry
 */
function deleteCounterExpense(expenseId) {
  try {
    if (!db) throw new Error('Database not initialized');

    db.prepare('DELETE FROM counter_expenses WHERE id = ?').run(expenseId);

    console.log('✅ Counter expense deleted:', expenseId);
    return { success: true };
  } catch (error) {
    console.error('❌ Error deleting counter expense:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get statistics for counter expenses
 */
function getCounterExpenseStats(counterUserId, startDate, endDate) {
  try {
    if (!db) throw new Error('Database not initialized');

    let dateFilter = '';
    const params = [counterUserId];

    if (startDate && endDate) {
      dateFilter = 'AND DATE(transaction_date) BETWEEN DATE(?) AND DATE(?)';
      params.push(startDate, endDate);
    }

    // Get overall statistics
    const stats = db.prepare(`
      SELECT 
        COUNT(DISTINCT customer_name) as totalCustomers,
        COUNT(*) as totalTransactions,
        SUM(CASE WHEN transaction_type = 'credit' THEN balance ELSE 0 END) as totalCredit,
        SUM(CASE WHEN transaction_type = 'debit' THEN ABS(balance) ELSE 0 END) as totalDebit
      FROM counter_expenses
      WHERE counter_user_id = ?
      ${dateFilter}
    `).get(...params);

    // Get today's statistics
    const todayStats = db.prepare(`
      SELECT 
        COUNT(*) as todayTransactions,
        SUM(amount_due) as todayTotalDue,
        SUM(amount_paid) as todayTotalPaid
      FROM counter_expenses
      WHERE counter_user_id = ?
      AND DATE(transaction_date) = DATE('now')
    `).get(counterUserId);

    console.log('📊 Counter expense stats calculated for:', counterUserId);

    return {
      success: true,
      stats: {
        totalCustomers: stats.totalCustomers || 0,
        totalCredit: stats.totalCredit || 0,
        totalDebit: stats.totalDebit || 0,
        totalTransactions: stats.totalTransactions || 0,
        todayTransactions: todayStats.todayTransactions || 0,
        todayTotalDue: todayStats.todayTotalDue || 0,
        todayTotalPaid: todayStats.todayTotalPaid || 0
      }
    };
  } catch (error) {
    console.error('❌ Error getting counter expense stats:', error);
    return { success: false, error: error.message };
  }
}

// Export all functions
module.exports = {
  initializeDatabase,
  checkIfConfigured,
  createUser,
  loginUser,
  getShopConfig,
  updateShopConfig,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createTransaction,
  getTransactions,
  getAnalytics,
  executeQuery,
  createCustomer,
  getAllCustomers,
  createLedgerEntry,
  getCustomerLedger,
  updateCustomer,
  deleteCustomer,
  createSupplier,
  getAllSuppliers,
  updateSupplier,
  deleteSupplier,
  createSupplierLedgerEntry,
  getSupplierLedger,
  updateSupplierLedgerEntry,
  deleteSupplierLedgerEntry,
  recalculateSupplierBalances,
  getSupplierLedgerSummary,
  createInventoryReceipt,
  getAllReceipts,
  getReceiptById,
  deleteReceipt,
  createCounterExpense,
  getCounterExpenses,
  updateCounterExpense,
  deleteCounterExpense,
  getCounterExpenseStats,
  closeDatabase
};