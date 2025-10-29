import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'counter';
  full_name: string;
  user_id_display: string;
  is_first_login: boolean;
  created_by?: string;
  created_at: string;
  last_login?: string;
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

export interface Transaction {
  id: string;
  bill_number: string;
  counter_user_id: string;
  total_amount: number;
  gst_amount: number;
  final_amount: number;
  payment_method: 'cash' | 'card' | 'upi';
  status: 'completed' | 'cancelled';
  created_at: string;
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  gst_rate: number;
  gst_amount: number;
  subtotal: number;
  total: number;
}

export interface ShopConfig {
  id: string;
  shop_name: string;
  license_key: string;
  plan_type: 'basic' | 'standard' | 'premium';
  license_email: string;
  activated_at: string;
  created_at: string;
}

export interface InventoryLog {
  id: string;
  product_id: string;
  change_type: 'stock_in' | 'stock_out' | 'adjustment' | 'sale';
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reference_id?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
}
