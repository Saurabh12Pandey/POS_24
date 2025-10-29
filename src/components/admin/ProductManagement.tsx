import { useState, useEffect } from 'react';
import { localDB as supabase, Product, ShopConfig } from '../../lib/localdb';
import { Plus, Edit2, Trash2, Search, Upload, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { hasReachedLimit, canAccessFeature, getFeatureLimit } from '../../lib/planFeatures';
import { LimitReachedMessage } from '../UpgradePrompt';

export default function ProductManagement() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [shopConfig, setShopConfig] = useState<ShopConfig | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
    gst_rate: '18',
    unit: 'piece',
    stock_quantity: '0',
    reorder_level: '10',
    image_url: ''
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  // Unit options
  const units = [
    { value: 'piece', label: 'Piece' },
    { value: 'kg', label: 'Kilogram (kg)' },
    { value: 'gram', label: 'Gram (g)' },
    { value: 'liter', label: 'Liter (L)' },
    { value: 'ml', label: 'Milliliter (ml)' },
    { value: 'dozen', label: 'Dozen' },
    { value: 'packet', label: 'Packet' },
    { value: 'box', label: 'Box' },
    { value: 'bottle', label: 'Bottle' },
    { value: 'can', label: 'Can' }
  ];

  // Calculate price with GST
  const calculatePriceWithGST = (price: string, gstRate: string) => {
    const priceNum = parseFloat(price) || 0;
    const gstNum = parseFloat(gstRate) || 0;
    const gstAmount = (priceNum * gstNum) / 100;
    const totalPrice = priceNum + gstAmount;
    return {
      basePrice: priceNum,
      gstAmount: gstAmount,
      totalPrice: totalPrice
    };
  };

  useEffect(() => {
    loadProducts();
    loadShopConfig();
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

  const canAddProduct = () => {
    return !hasReachedLimit(shopConfig?.plan_type, 'maxProducts', products.length);
  };

  const canUsePhotos = () => {
    return canAccessFeature(shopConfig?.plan_type, 'productPhotos');
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!canUsePhotos()) {
      alert('Product photos are available in Standard and Premium plans. Please upgrade to use this feature.');
      return;
    }

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      alert('Image size must be less than 2MB');
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }

    setImageFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
    setFormData({ ...formData, image_url: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingProduct && !canAddProduct()) {
      const limit = getFeatureLimit(shopConfig?.plan_type, 'maxProducts');
      alert(`You've reached the maximum limit of ${limit} products in your ${shopConfig?.plan_type} plan. Please upgrade to add more products.`);
      return;
    }

    try {
      let imageUrl = formData.image_url;

      // Convert image to base64 if file is selected
      if (imageFile) {
        const reader = new FileReader();
        const base64 = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(imageFile);
        });
        imageUrl = base64;
      }

      const productData = {
        name: formData.name,
        description: formData.description,
        category: formData.category,
        price: parseFloat(formData.price),
        gst_rate: formData.gst_rate ? parseFloat(formData.gst_rate) : 0,
        unit: formData.unit,
        stock_quantity: parseInt(formData.stock_quantity),
        low_stock_threshold: parseInt(formData.reorder_level),
        image_url: imageUrl
      };

      if (editingProduct) {
        await supabase.updateProduct(editingProduct.id, productData);
      } else {
        await supabase.createProduct(productData);
      }

      setShowModal(false);
      setEditingProduct(null);
      resetForm();
      loadProducts();
    } catch (error) {
      alert('Failed to save product: ' + (error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      await supabase.deleteProduct(id);
      loadProducts();
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      price: '',
      gst_rate: '18',
      unit: 'piece',
      stock_quantity: '0',
      reorder_level: '10',
      image_url: ''
    });
    setImageFile(null);
    setImagePreview('');
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: product.price.toString(),
      gst_rate: product.gst_rate.toString(),
      unit: product.unit || 'piece',
      stock_quantity: product.stock_quantity.toString(),
      reorder_level: (product.reorder_level || product.low_stock_threshold || 10).toString(),
      image_url: product.image_url || ''
    });
    if (product.image_url) {
      setImagePreview(product.image_url);
    }
    setShowModal(true);
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Product Management</h2>
          <p className="text-sm text-gray-600 mt-1">
            {products.length} / {getFeatureLimit(shopConfig?.plan_type, 'maxProducts') === -1 ? '∞' : getFeatureLimit(shopConfig?.plan_type, 'maxProducts')} products
          </p>
        </div>
        <button
          onClick={() => {
            if (!canAddProduct()) {
              const limit = getFeatureLimit(shopConfig?.plan_type, 'maxProducts');
              alert(`You've reached the maximum limit of ${limit} products. Upgrade your plan to add more products.`);
              return;
            }
            resetForm();
            setEditingProduct(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-swiggy-600 text-white rounded-lg hover:bg-swiggy-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-5 h-5" />
          Add Product
        </button>
      </div>

      {!canAddProduct() && (
        <LimitReachedMessage
          feature="products"
          limit={getFeatureLimit(shopConfig?.plan_type, 'maxProducts')}
          currentPlan={shopConfig?.plan_type || 'basic'}
        />
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Image</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">GST</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredProducts.map((product) => {
                const priceCalc = calculatePriceWithGST(product.price.toString(), product.gst_rate.toString());
                return (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} className="w-12 h-12 object-cover rounded" />
                      ) : (
                        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                          <span className="text-gray-400 text-xs">No image</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{product.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{product.category}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 capitalize">{product.unit || 'piece'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{product.price.toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{product.gst_rate}%</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-swiggy-600">₹{priceCalc.totalPrice.toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`${product.stock_quantity <= (product.reorder_level || product.low_stock_threshold || 0) ? 'text-swiggy-700 font-semibold' : 'text-gray-900'}`}>
                        {product.stock_quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="text-swiggy-600 hover:text-swiggy-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="text-swiggy-700 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Product Photo Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Photo {!canUsePhotos() && <span className="text-xs text-gray-500">(Available in Standard & Premium)</span>}
                  </label>
                  <div className="flex items-center gap-4">
                    {imagePreview ? (
                      <div className="relative">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-32 h-32 object-cover rounded-lg border-2 border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className={`w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center ${canUsePhotos() ? 'cursor-pointer hover:border-swiggy-500 hover:bg-swiggy-50' : 'cursor-not-allowed opacity-50'} transition-colors`}>
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <span className="text-xs text-gray-500">Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          className="hidden"
                          disabled={!canUsePhotos()}
                        />
                      </label>
                    )}
                    <div className="flex-1">
                      <p className="text-xs text-gray-500">
                        • Max size: 2MB<br/>
                        • JPG, PNG, GIF<br/>
                        • Recommended: Square images
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Measurement Unit *</label>
                    <select
                      required
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                    >
                      {units.map(unit => (
                        <option key={unit.value} value={unit.value}>{unit.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                    <input
                      type="text"
                      required
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                      placeholder="e.g., Beverages, Snacks"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Base Price (₹) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                      placeholder="Price per unit"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">GST Rate (%) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={formData.gst_rate}
                      onChange={(e) => setFormData({ ...formData, gst_rate: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Stock Quantity *</label>
                    <input
                      type="number"
                      required
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Reorder Level *</label>
                    <input
                      type="number"
                      required
                      value={formData.reorder_level}
                      onChange={(e) => setFormData({ ...formData, reorder_level: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* GST Calculation Display */}
                {formData.price && formData.gst_rate && (
                  <div className="bg-swiggy-50 border border-swiggy-200 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Price Breakdown</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Base Price per {formData.unit}:</span>
                        <span className="font-medium">₹{parseFloat(formData.price).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">GST ({formData.gst_rate}%):</span>
                        <span className="font-medium">₹{calculatePriceWithGST(formData.price, formData.gst_rate).gstAmount.toFixed(2)}</span>
                      </div>
                      <div className="border-t border-swiggy-300 pt-2 flex justify-between">
                        <span className="text-gray-800 font-semibold">Total Price (incl. GST):</span>
                        <span className="text-swiggy-600 font-bold text-lg">₹{calculatePriceWithGST(formData.price, formData.gst_rate).totalPrice.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-swiggy-600 text-white py-2 rounded-lg font-semibold hover:bg-swiggy-700 transition-colors"
                  >
                    {editingProduct ? 'Update Product' : 'Add Product'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingProduct(null);
                      resetForm();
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