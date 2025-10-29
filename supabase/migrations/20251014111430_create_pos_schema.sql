/*
  # POS System Database Schema

  ## Overview
  This migration creates the complete database schema for the AECBYTE POSH Point of Sale system.

  ## 1. New Tables

  ### `shop_config`
  - `id` (uuid, primary key) - Unique shop configuration ID
  - `shop_name` (text) - Name of the shop/hotel
  - `license_key` (text, unique) - Activation license key
  - `plan_type` (text) - Subscription plan: 'basic', 'standard', or 'premium'
  - `license_email` (text) - Email associated with the license
  - `activated_at` (timestamptz) - When the license was activated
  - `created_at` (timestamptz) - Record creation timestamp

  ### `users`
  - `id` (uuid, primary key) - User ID
  - `email` (text, unique) - User email address
  - `password_hash` (text) - Hashed password
  - `role` (text) - User role: 'admin' or 'counter'
  - `full_name` (text) - Full name of the user
  - `user_id_display` (text) - Display ID for login (e.g., 'ADMIN001', 'COUNTER001')
  - `is_first_login` (boolean) - Flag for first-time login flow
  - `created_by` (uuid) - ID of admin who created this user
  - `created_at` (timestamptz) - Record creation timestamp
  - `last_login` (timestamptz) - Last login timestamp

  ### `products`
  - `id` (uuid, primary key) - Product ID
  - `name` (text) - Product name
  - `description` (text) - Product description
  - `category` (text) - Product category (e.g., 'sweets', 'beverages')
  - `price` (decimal) - Base price per unit
  - `gst_rate` (decimal) - GST percentage applicable
  - `sku` (text, unique) - Stock keeping unit code
  - `stock_quantity` (integer) - Current stock quantity
  - `reorder_level` (integer) - Minimum stock level for alerts
  - `image_url` (text) - Product image URL
  - `is_active` (boolean) - Whether product is active
  - `created_by` (uuid) - ID of admin who created the product
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### `transactions`
  - `id` (uuid, primary key) - Transaction ID
  - `bill_number` (text, unique) - Generated bill number
  - `counter_user_id` (uuid) - ID of counter user who processed the transaction
  - `total_amount` (decimal) - Total bill amount before GST
  - `gst_amount` (decimal) - Total GST amount
  - `final_amount` (decimal) - Final amount including GST
  - `payment_method` (text) - Payment method: 'cash', 'card', 'upi'
  - `status` (text) - Transaction status: 'completed', 'cancelled'
  - `created_at` (timestamptz) - Transaction timestamp

  ### `transaction_items`
  - `id` (uuid, primary key) - Transaction item ID
  - `transaction_id` (uuid) - Reference to transaction
  - `product_id` (uuid) - Reference to product
  - `product_name` (text) - Product name at time of sale
  - `quantity` (integer) - Quantity sold
  - `unit_price` (decimal) - Price per unit at time of sale
  - `gst_rate` (decimal) - GST rate at time of sale
  - `gst_amount` (decimal) - GST amount for this item
  - `subtotal` (decimal) - Subtotal before GST
  - `total` (decimal) - Total including GST

  ### `inventory_log`
  - `id` (uuid, primary key) - Log entry ID
  - `product_id` (uuid) - Reference to product
  - `change_type` (text) - Type: 'stock_in', 'stock_out', 'adjustment', 'sale'
  - `quantity_change` (integer) - Quantity change (positive or negative)
  - `previous_quantity` (integer) - Stock quantity before change
  - `new_quantity` (integer) - Stock quantity after change
  - `reference_id` (uuid) - Reference to transaction or stock entry
  - `notes` (text) - Additional notes
  - `created_by` (uuid) - User who made the change
  - `created_at` (timestamptz) - Log timestamp

  ## 2. Security

  - Enable Row Level Security (RLS) on all tables
  - Admin users can access all data
  - Counter users can only access products, create transactions, and view their own transaction history
  - Authentication required for all operations

  ## 3. Indexes

  Created indexes on frequently queried columns for optimal performance:
  - Product lookups by SKU and category
  - Transaction lookups by bill number and date
  - Inventory log queries by product and date
*/

-- Create shop_config table
CREATE TABLE IF NOT EXISTS shop_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_name text NOT NULL,
  license_key text UNIQUE NOT NULL,
  plan_type text NOT NULL CHECK (plan_type IN ('basic', 'standard', 'premium')),
  license_email text NOT NULL,
  activated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'counter')),
  full_name text NOT NULL,
  user_id_display text UNIQUE NOT NULL,
  is_first_login boolean DEFAULT true,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  last_login timestamptz
);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL,
  price decimal(10,2) NOT NULL CHECK (price >= 0),
  gst_rate decimal(5,2) NOT NULL DEFAULT 0 CHECK (gst_rate >= 0 AND gst_rate <= 100),
  sku text UNIQUE NOT NULL,
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  reorder_level integer DEFAULT 10,
  image_url text,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_number text UNIQUE NOT NULL,
  counter_user_id uuid NOT NULL REFERENCES users(id),
  total_amount decimal(10,2) NOT NULL CHECK (total_amount >= 0),
  gst_amount decimal(10,2) NOT NULL DEFAULT 0 CHECK (gst_amount >= 0),
  final_amount decimal(10,2) NOT NULL CHECK (final_amount >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('cash', 'card', 'upi')),
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled')),
  created_at timestamptz DEFAULT now()
);

-- Create transaction_items table
CREATE TABLE IF NOT EXISTS transaction_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price decimal(10,2) NOT NULL CHECK (unit_price >= 0),
  gst_rate decimal(5,2) NOT NULL CHECK (gst_rate >= 0),
  gst_amount decimal(10,2) NOT NULL CHECK (gst_amount >= 0),
  subtotal decimal(10,2) NOT NULL CHECK (subtotal >= 0),
  total decimal(10,2) NOT NULL CHECK (total >= 0)
);

-- Create inventory_log table
CREATE TABLE IF NOT EXISTS inventory_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  change_type text NOT NULL CHECK (change_type IN ('stock_in', 'stock_out', 'adjustment', 'sale')),
  quantity_change integer NOT NULL,
  previous_quantity integer NOT NULL,
  new_quantity integer NOT NULL,
  reference_id uuid,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_transactions_bill_number ON transactions(bill_number);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_counter_user ON transactions(counter_user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_product ON transaction_items(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_log_product ON inventory_log(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_log_created_at ON inventory_log(created_at);

-- Enable Row Level Security
ALTER TABLE shop_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for shop_config
CREATE POLICY "Anyone can read shop config"
  ON shop_config FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can update shop config"
  ON shop_config FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS Policies for users
CREATE POLICY "Users can read own data"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can read all users"
  ON users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can create users"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Users can update own data"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update all users"
  ON users FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS Policies for products
CREATE POLICY "Anyone authenticated can read active products"
  ON products FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can read all products"
  ON products FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can create products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update products"
  ON products FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete products"
  ON products FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- RLS Policies for transactions
CREATE POLICY "Users can read own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (counter_user_id = auth.uid());

CREATE POLICY "Admins can read all transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Counter users can create transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (
    counter_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'counter')
    )
  );

-- RLS Policies for transaction_items
CREATE POLICY "Users can read own transaction items"
  ON transaction_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = transaction_items.transaction_id
      AND (transactions.counter_user_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM users
          WHERE users.id = auth.uid()
          AND users.role = 'admin'
        ))
    )
  );

CREATE POLICY "Counter users can create transaction items"
  ON transaction_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = transaction_items.transaction_id
      AND transactions.counter_user_id = auth.uid()
    )
  );

-- RLS Policies for inventory_log
CREATE POLICY "Admins can read inventory log"
  ON inventory_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "System can create inventory log entries"
  ON inventory_log FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'counter')
    )
  );