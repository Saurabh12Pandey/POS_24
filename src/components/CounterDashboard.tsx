import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { localDB as supabase, Product, ShopConfig } from '../lib/localdb';
import { ShoppingCart, LogOut, Search, Trash2, Plus, Minus, Printer, UserCircle, Home, User, Phone, Receipt } from 'lucide-react';
import CounterExpenses from './CounterExpenses';

interface CartItem {
  product: Product;
  quantity: number;
  displayQuantity: string; // For display purposes (e.g., "500g", "0.5L")
}

interface CustomerInfo {
  name: string;
  phone: string;
}

// Unit conversion helpers
const UNIT_CONVERSIONS: Record<string, { base: string; conversions: Record<string, number> }> = {
  kg: {
    base: 'kg',
    conversions: {
      'kg': 1,
      'gram': 0.001,
      'g': 0.001,
      'gm': 0.001,
      'grams': 0.001
    }
  },
  gram: {
    base: 'kg',
    conversions: {
      'kg': 1,
      'gram': 0.001,
      'g': 0.001,
      'gm': 0.001,
      'grams': 0.001
    }
  },
  liter: {
    base: 'liter',
    conversions: {
      'liter': 1,
      'litre': 1,
      'l': 1,
      'ml': 0.001,
      'milliliter': 0.001,
      'millilitre': 0.001
    }
  },
  ml: {
    base: 'liter',
    conversions: {
      'liter': 1,
      'litre': 1,
      'l': 1,
      'ml': 0.001,
      'milliliter': 0.001,
      'millilitre': 0.001
    }
  }
};

// Get unit family (kg/gram -> kg, liter/ml -> liter)
const getUnitFamily = (unit: string): string => {
  const normalized = unit.toLowerCase();
  for (const [key, value] of Object.entries(UNIT_CONVERSIONS)) {
    if (value.conversions[normalized] !== undefined) {
      return value.base;
    }
  }
  return normalized;
};

// Convert quantity to base unit
const convertToBaseUnit = (quantity: number, fromUnit: string, toUnit: string): number | null => {
  const fromFamily = getUnitFamily(fromUnit);
  const toFamily = getUnitFamily(toUnit);
  
  if (fromFamily !== toFamily) {
    return null; // Incompatible units
  }
  
  const conversionData = UNIT_CONVERSIONS[fromFamily];
  if (!conversionData) {
    return quantity; // No conversion needed for discrete units (piece, dozen, etc.)
  }
  
  const fromFactor = conversionData.conversions[fromUnit.toLowerCase()] || 1;
  const toFactor = conversionData.conversions[toUnit.toLowerCase()] || 1;
  
  return (quantity * fromFactor) / toFactor;
};

// Format unit for display
const formatUnit = (unit: string): string => {
  const unitMap: Record<string, string> = {
    'piece': 'Pc',
    'kg': 'Kg',
    'gram': 'g',
    'liter': 'L',
    'ml': 'ml',
    'dozen': 'Dz',
    'packet': 'Pkt',
    'box': 'Box',
    'bottle': 'Btl',
    'can': 'Can'
  };
  return unitMap[unit.toLowerCase()] || unit;
};

export default function CounterDashboard() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'pos' | 'profile' | 'expenses'>('pos');
  const [shopConfig, setShopConfig] = useState<ShopConfig | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({ name: '', phone: '' });
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi'>('cash');
  const [showBillModal, setShowBillModal] = useState(false);
  const [currentBill, setCurrentBill] = useState<any>(null);
  const [showQuantityModal, setShowQuantityModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantityInput, setQuantityInput] = useState('');
  const [unitInput, setUnitInput] = useState('');

  useEffect(() => {
    loadShopConfig();
    loadProducts();
  }, []);

  const loadShopConfig = async () => {
    const result = await supabase.executeQuery('SELECT * FROM shop_config LIMIT 1');
    if (result.success && result.data && result.data.length > 0) {
      setShopConfig(result.data[0] as ShopConfig);
    }
  };

  const loadProducts = async () => {
    const result = await supabase.getAllProducts();
    if (result.success && result.products) {
      setProducts(result.products as Product[]);
    }
  };

  const openQuantityModal = (product: Product) => {
    setSelectedProduct(product);
    setUnitInput(product.unit || 'piece');
    setQuantityInput('1');
    setShowQuantityModal(true);
  };

  const addToCart = (product: Product) => {
    // For discrete units (piece, dozen, etc.), add directly with quantity 1
    const discreteUnits = ['piece', 'dozen', 'packet', 'box', 'bottle', 'can'];
    if (discreteUnits.includes((product.unit || 'piece').toLowerCase())) {
      addToCartDirectly(product, 1, '1 ' + formatUnit(product.unit || 'piece'));
    } else {
      // For weight/volume units, open modal
      openQuantityModal(product);
    }
  };

  const addToCartDirectly = (product: Product, quantity: number, displayQty: string) => {
    const existingItem = cart.find(item => item.product.id === product.id);

    if (existingItem) {
      if (existingItem.quantity + quantity <= product.stock_quantity) {
        setCart(cart.map(item =>
          item.product.id === product.id
            ? { 
                ...item, 
                quantity: item.quantity + quantity,
                displayQuantity: `${(item.quantity + quantity).toFixed(3)} ${formatUnit(product.unit || 'piece')}`
              }
            : item
        ));
      } else {
        alert('Cannot add more than available stock');
      }
    } else {
      if (quantity <= product.stock_quantity) {
        setCart([...cart, { product, quantity, displayQuantity: displayQty }]);
      } else {
        alert('Cannot add more than available stock');
      }
    }
  };

  const handleQuantitySubmit = () => {
    if (!selectedProduct) return;

    const qty = parseFloat(quantityInput);
    if (isNaN(qty) || qty <= 0) {
      alert('Please enter a valid quantity');
      return;
    }

    // Convert input unit to product's base unit
    const convertedQty = convertToBaseUnit(qty, unitInput, selectedProduct.unit || 'piece');
    
    if (convertedQty === null) {
      alert(`Cannot convert ${unitInput} to ${selectedProduct.unit}. Please use compatible units.`);
      return;
    }

    // Check stock
    if (convertedQty > selectedProduct.stock_quantity) {
      alert(`Only ${selectedProduct.stock_quantity} ${formatUnit(selectedProduct.unit || 'piece')} available in stock`);
      return;
    }

    // Format display quantity
    let displayQty = '';
    if (unitInput.toLowerCase() === (selectedProduct.unit || 'piece').toLowerCase()) {
      displayQty = `${qty} ${formatUnit(unitInput)}`;
    } else {
      displayQty = `${qty} ${formatUnit(unitInput)} (${convertedQty.toFixed(3)} ${formatUnit(selectedProduct.unit || 'piece')})`;
    }

    addToCartDirectly(selectedProduct, convertedQty, displayQty);
    setShowQuantityModal(false);
    setSelectedProduct(null);
    setQuantityInput('');
    setUnitInput('');
  };

  const updateQuantity = (productId: string, change: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    const newQuantity = item.quantity + change;

    if (newQuantity <= 0) {
      setCart(cart.filter(i => i.product.id !== productId));
    } else if (newQuantity <= item.product.stock_quantity) {
      setCart(cart.map(i =>
        i.product.id === productId
          ? { 
              ...i, 
              quantity: newQuantity,
              displayQuantity: `${newQuantity.toFixed(3)} ${formatUnit(i.product.unit || 'piece')}`
            }
          : i
      ));
    } else {
      alert('Cannot exceed available stock');
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const calculateTotals = () => {
    let subtotal = 0;
    let totalGst = 0;

    cart.forEach(item => {
      const priceWithGST = item.product.price + (item.product.price * item.product.gst_rate / 100);
      const itemTotal = priceWithGST * item.quantity;
      subtotal += itemTotal;
      
      const itemGst = (priceWithGST * item.product.gst_rate) / (100 + item.product.gst_rate) * item.quantity;
      totalGst += itemGst;
    });

    return {
      subtotal,
      discount: 0,
      subtotalAfterDiscount: subtotal,
      gst: totalGst,
      total: subtotal
    };
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Cart is empty');
      return;
    }

    if (!user) return;

    const totals = calculateTotals();

    try {
      const transactionData = {
        counter_user_id: user.id,
        customer_name: customerInfo.name || 'Walk-in Customer',
        customer_phone: customerInfo.phone || '',
        subtotal: totals.subtotal,
        discount_amount: totals.discount,
        gst_amount: totals.gst,
        total_amount: totals.total,
        payment_method: paymentMethod,
        items: cart.map(item => ({
          product_id: item.product.id,
          product_name: item.product.name,
          quantity: item.quantity,
          unit_price: item.product.price,
          gst_rate: item.product.gst_rate,
          current_stock: item.product.stock_quantity
        }))
      };

      const result = await supabase.createTransaction(transactionData);

      if (result.success) {
        setCurrentBill({
          billNumber: result.billNumber,
          items: cart,
          totals,
          customer: customerInfo.name ? customerInfo : { name: 'Walk-in Customer', phone: '' },
          paymentMethod,
          cashier: user.full_name,
          date: new Date()
        });
        setShowBillModal(true);
        setCart([]);
        setCustomerInfo({ name: '', phone: '' });
        loadProducts();
        alert('✅ Sale completed successfully!');
      } else {
        alert('Failed to complete transaction: ' + result.error);
      }
    } catch (error) {
      alert('Failed to complete transaction: ' + (error as Error).message);
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById('bill-print-content');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to print');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>Bill ${currentBill?.billNumber || ''}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            @page {
              size: 80mm auto;
              margin: 0;
            }
            body {
              font-family: 'Courier New', monospace;
              font-size: 11px;
              line-height: 1.3;
              width: 80mm;
              padding: 5mm;
              background: white;
            }
            .bill-header {
              text-align: center;
              border-bottom: 2px dashed #000;
              padding-bottom: 8px;
              margin-bottom: 8px;
            }
            .shop-name {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 4px;
            }
            .shop-details {
              font-size: 9px;
              margin-bottom: 2px;
            }
            .invoice-title {
              font-size: 12px;
              font-weight: bold;
              margin-top: 4px;
            }
            .bill-info {
              border-bottom: 1px dashed #000;
              padding-bottom: 6px;
              margin-bottom: 6px;
              font-size: 10px;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 2px;
            }
            .section-title {
              font-weight: bold;
              margin-bottom: 4px;
              font-size: 10px;
            }
            .customer-section {
              border-bottom: 1px dashed #000;
              padding-bottom: 6px;
              margin-bottom: 6px;
            }
            .items-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 6px;
              border-bottom: 1px dashed #000;
              padding-bottom: 6px;
            }
            .items-table th {
              text-align: left;
              border-bottom: 1px solid #000;
              padding: 3px 0;
              font-size: 10px;
            }
            .items-table td {
              padding: 4px 0;
              font-size: 10px;
            }
            .item-name {
              font-weight: bold;
            }
            .item-qty {
              font-size: 9px;
              color: #666;
            }
            .totals-section {
              border-bottom: 2px dashed #000;
              padding-bottom: 6px;
              margin-bottom: 6px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 3px;
              font-size: 11px;
            }
            .grand-total {
              font-size: 14px;
              font-weight: bold;
              padding-top: 4px;
              border-top: 2px solid #000;
            }
            .payment-info {
              text-align: center;
              border-bottom: 1px dashed #000;
              padding-bottom: 6px;
              margin-bottom: 6px;
              font-size: 10px;
            }
            .footer {
              text-align: center;
              font-size: 9px;
              margin-top: 8px;
            }
            .footer-line {
              margin-bottom: 3px;
            }
            @media print {
              body {
                padding: 3mm;
              }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const totals = calculateTotals();
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-800">{shopConfig?.shop_name || 'AECBYTE POSH'}</h1>
          <p className="text-sm text-gray-600">Counter POS</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab('pos')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'pos'
                ? 'bg-orange-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="font-medium">POS</span>
          </button>

          <button
            onClick={() => setActiveTab('expenses')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'expenses'
                ? 'bg-orange-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Receipt className="w-5 h-5" />
            <span className="font-medium">Daily Expenses</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'profile'
                ? 'bg-orange-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <UserCircle className="w-5 h-5" />
            <span className="font-medium">Profile</span>
          </button>
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3">
            {user?.profile_photo ? (
              <img
                src={user.profile_photo}
                alt={user.full_name}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-sm font-bold text-orange-600">
                {user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
            )}
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-800">{user?.full_name}</p>
              <p className="text-xs text-gray-600">{user?.user_id_display}</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-orange-700 text-white rounded-lg hover:bg-orange-800 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* POS Tab */}
        {activeTab === 'pos' && (
          <div className="flex-1 flex">
            {/* Products Grid */}
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search products..."
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredProducts.map((product) => {
                  const priceWithGST = product.price + (product.price * product.gst_rate / 100);
                  return (
                    <div
                      key={product.id}
                      onClick={() => addToCart(product)}
                      className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 cursor-pointer hover:shadow-md transition-shadow"
                    >
                      <div className="aspect-square bg-gradient-to-br from-orange-100 to-orange-200 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ShoppingCart className="w-12 h-12 text-orange-600" />
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-800 mb-1 truncate">{product.name}</h3>
                      <p className="text-sm text-gray-600 mb-2">{product.category}</p>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-lg font-bold text-gray-800">₹{priceWithGST.toFixed(2)}</p>
                          <p className="text-xs text-gray-500">per {formatUnit(product.unit || 'piece')}</p>
                        </div>
                        <p className="text-xs text-gray-500">{product.stock_quantity.toFixed(2)} {formatUnit(product.unit || 'piece')}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cart Sidebar */}
            <div className="w-96 bg-white border-l border-gray-200 p-6 flex flex-col">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <ShoppingCart className="w-6 h-6 text-orange-600" />
                Current Bill
              </h2>

              {/* Customer Info */}
              <div className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Customer Name (Optional)</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                    <input
                      type="text"
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      placeholder="Walk-in Customer"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      autoComplete="off"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone (Optional)</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                    <input
                      type="tel"
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      placeholder="+91 XXXXX"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      autoComplete="off"
                    />
                  </div>
                </div>
              </div>

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto mb-4">
                {cart.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <ShoppingCart className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Cart is empty</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item) => {
                      const pricePerUnit = item.product.price + (item.product.price * item.product.gst_rate / 100);
                      const itemTotal = pricePerUnit * item.quantity;

                      return (
                        <div key={item.product.id} className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <p className="font-medium text-gray-800">{item.product.name}</p>
                              <p className="text-sm text-gray-600">₹{pricePerUnit.toFixed(2)} × {item.displayQuantity}</p>
                            </div>
                            <button
                              onClick={() => removeFromCart(item.product.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => updateQuantity(item.product.id, -1)}
                                className="w-7 h-7 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center font-semibold text-sm">{item.quantity.toFixed(2)}</span>
                              <button
                                onClick={() => updateQuantity(item.product.id, 1)}
                                className="w-7 h-7 bg-orange-600 text-white rounded-full flex items-center justify-center hover:bg-orange-700"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <p className="font-bold text-gray-800">₹{itemTotal.toFixed(2)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Totals and Checkout */}
              <div className="border-t border-gray-200 pt-4 space-y-3">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal:</span>
                    <span>₹{totals.total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>GST (Included):</span>
                    <span>₹{totals.gst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-gray-800 pt-2 border-t">
                    <span>Total:</span>
                    <span>₹{totals.total.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payment</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['cash', 'card', 'upi'] as const).map((method) => (
                      <button
                        key={method}
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2 rounded-lg font-medium text-sm transition-colors ${
                          paymentMethod === method
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        {method.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={cart.length === 0}
                  className="w-full bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Complete Sale - ₹{totals.total.toFixed(2)}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Daily Expenses Tab */}
        {activeTab === 'expenses' && (
          <CounterExpenses currentUser={user} />
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="flex-1 p-6 overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">My Profile</h2>

            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="bg-gradient-to-r from-orange-500 to-orange-700 px-6 py-8">
                <div className="flex items-center gap-6">
                  {user?.profile_photo ? (
                    <img
                      src={user.profile_photo}
                      alt={user.full_name}
                      className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center text-3xl font-bold text-orange-600 shadow-lg">
                      {user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </div>
                  )}
                  <div>
                    <h3 className="text-2xl font-bold text-white">{user?.full_name}</h3>
                    <p className="text-orange-100 text-sm mt-1">Counter Staff</p>
                    <p className="text-orange-50 text-xs mt-2">ID: {user?.user_id_display}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Email</p>
                  <p className="text-sm font-medium">{user?.email}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Phone</p>
                  <p className="text-sm font-medium">{user?.phone_number || 'Not set'}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quantity Modal */}
      {showQuantityModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Enter Quantity - {selectedProduct.name}
            </h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
              <input
                type="number"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                step="0.001"
                min="0"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                placeholder="Enter quantity"
                autoFocus
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
              <select
                value={unitInput}
                onChange={(e) => setUnitInput(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
              >
                <option value={selectedProduct.unit || 'piece'}>{formatUnit(selectedProduct.unit || 'piece')} (Base Unit)</option>
                {(selectedProduct.unit === 'kg' || selectedProduct.unit === 'gram') && (
                  <>
                    <option value="kg">Kilogram (Kg)</option>
                    <option value="gram">Gram (g)</option>
                  </>
                )}
                {(selectedProduct.unit === 'liter' || selectedProduct.unit === 'ml') && (
                  <>
                    <option value="liter">Liter (L)</option>
                    <option value="ml">Milliliter (ml)</option>
                  </>
                )}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Product is sold in: <strong>{formatUnit(selectedProduct.unit || 'piece')}</strong>
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleQuantitySubmit}
                className="flex-1 bg-orange-600 text-white py-2 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
              >
                Add to Cart
              </button>
              <button
                onClick={() => {
                  setShowQuantityModal(false);
                  setSelectedProduct(null);
                  setQuantityInput('');
                  setUnitInput('');
                }}
                className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bill Print Modal */}
      {showBillModal && currentBill && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Bill Generated Successfully!</h2>
                <p className="text-gray-600 mb-6">Bill #{currentBill.billNumber}</p>
                
                <div className="flex gap-3">
                  <button
                    onClick={handlePrint}
                    className="flex-1 flex items-center justify-center gap-2 bg-orange-600 text-white py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                  >
                    <Printer className="w-5 h-5" />
                    Print Bill
                  </button>
                  <button
                    onClick={() => setShowBillModal(false)}
                    className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Hidden Print Content */}
          <div style={{ display: 'none' }}>
            <div id="bill-print-content">
              <div className="bill-header">
                <div className="shop-name">{shopConfig?.shop_name || 'AECBYTE POSH'}</div>
                {shopConfig?.address && <div className="shop-details">{shopConfig.address}</div>}
                {shopConfig?.phone && <div className="shop-details">Phone: {shopConfig.phone}</div>}
                {shopConfig?.gstin && <div className="shop-details">GSTIN: {shopConfig.gstin}</div>}
                <div className="invoice-title">INVOICE</div>
              </div>

              <div className="bill-info">
                <div className="info-row">
                  <span>Bill No:</span>
                  <strong>{currentBill.billNumber}</strong>
                </div>
                <div className="info-row">
                  <span>Date:</span>
                  <span>{currentBill.date.toLocaleDateString('en-IN')}</span>
                </div>
                <div className="info-row">
                  <span>Time:</span>
                  <span>{currentBill.date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="info-row">
                  <span>Cashier:</span>
                  <span>{currentBill.cashier}</span>
                </div>
              </div>

              {currentBill.customer.name && currentBill.customer.name !== 'Walk-in Customer' && (
                <div className="customer-section">
                  <div className="section-title">CUSTOMER DETAILS</div>
                  <div className="info-row">
                    <span>Name:</span>
                    <strong>{currentBill.customer.name}</strong>
                  </div>
                  {currentBill.customer.phone && (
                    <div className="info-row">
                      <span>Phone:</span>
                      <span>{currentBill.customer.phone}</span>
                    </div>
                  )}
                </div>
              )}

              <table className="items-table">
                <thead>
                  <tr>
                    <th style={{ width: '45%' }}>Item</th>
                    <th style={{ width: '15%', textAlign: 'center' }}>Qty</th>
                    <th style={{ width: '20%', textAlign: 'right' }}>Rate</th>
                    <th style={{ width: '20%', textAlign: 'right' }}>Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {currentBill.items.map((item: CartItem, idx: number) => {
                    const pricePerUnit = item.product.price + (item.product.price * item.product.gst_rate / 100);
                    const itemTotal = pricePerUnit * item.quantity;
                    return (
                      <tr key={idx}>
                        <td>
                          <div className="item-name">{item.product.name}</div>
                          <div className="item-qty">{item.displayQuantity}</div>
                        </td>
                        <td style={{ textAlign: 'center' }}>{item.quantity.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>₹{pricePerUnit.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>{itemTotal.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="totals-section">
                <div className="total-row">
                  <span>Subtotal:</span>
                  <span>₹{currentBill.totals.total.toFixed(2)}</span>
                </div>
                <div className="total-row" style={{ fontSize: '9px', color: '#666' }}>
                  <span>(Including GST)</span>
                  <span></span>
                </div>
                <div className="total-row grand-total">
                  <span>TOTAL:</span>
                  <span>₹{currentBill.totals.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="payment-info">
                <strong>Payment Mode: {currentBill.paymentMethod.toUpperCase()}</strong>
              </div>

              <div className="footer">
                <div className="footer-line">Thank you for your business!</div>
                <div className="footer-line">Visit again!</div>
                <div className="footer-line" style={{ marginTop: '8px', color: '#999' }}>Powered by AECBYTE POSH</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
