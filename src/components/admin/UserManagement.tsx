import { useState, useEffect } from 'react';
import { localDB as supabase, User, ShopConfig } from '../../lib/localdb';
import { Plus, Edit2, Trash2, Upload, X, UserCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { hasReachedLimit, getFeatureLimit } from '../../lib/planFeatures';
import { LimitReachedMessage } from '../UpgradePrompt';

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [shopConfig, setShopConfig] = useState<ShopConfig | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    phone_number: '',
    role: 'counter' as 'admin' | 'counter',
    user_id_display: '',
    profile_photo: ''
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  useEffect(() => {
    loadUsers();
    loadShopConfig();
  }, []);

  const loadShopConfig = async () => {
    const result = await supabase.executeQuery('SELECT * FROM shop_config LIMIT 1');
    if (result.success && result.data && result.data.length > 0) {
      setShopConfig(result.data[0] as ShopConfig);
    }
  };

  const loadUsers = async () => {
    const result = await supabase.getAllUsers();
    if (result.success && result.users) {
      // Remove password hashes before setting state
      const cleanUsers = result.users.map((u: any) => {
        const { password_hash, ...userWithoutHash } = u;
        return userWithoutHash;
      });
      setUsers(cleanUsers as User[]);
    }
  };

  const canAddUser = () => {
    return !hasReachedLimit(shopConfig?.plan_type, 'maxUsers', users.length);
  };

  const generateUserId = (role: 'admin' | 'counter') => {
    const prefix = role === 'admin' ? 'ADMIN' : 'COUNTER';
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `${prefix}${random}`;
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 2MB for profile photos)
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
    setFormData({ ...formData, profile_photo: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (!canAddUser()) {
        const limit = getFeatureLimit(shopConfig?.plan_type, 'maxUsers');
        alert(`You've reached the maximum limit of ${limit} users. Upgrade your plan to add more users.`);
        return;
      }

      if (!formData.full_name || !formData.email || !formData.password || !formData.user_id_display) {
        alert('Please fill all required fields');
        return;
      }

      if (formData.password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
      }

      console.log('🔍 Checking if user exists...');
      
      // Check if user ID already exists by getting all users
      const allUsersResult = await supabase.getAllUsers();
      
      if (allUsersResult.success && allUsersResult.users) {
        // Check if user_id_display already exists
        const existingUser = allUsersResult.users.find(
          (u: any) => u.user_id_display === formData.user_id_display
        );

        if (existingUser) {
          alert('User ID already exists. Please choose a different one.');
          return;
        }

        // Check if trying to create another admin
        if (formData.role === 'admin') {
          const existingAdmin = allUsersResult.users.find((u: any) => u.role === 'admin');
          if (existingAdmin) {
            alert('An admin account already exists. Only one admin per shop is allowed.');
            return;
          }
        }
      }

      let profilePhotoUrl = formData.profile_photo;

      // Convert image to base64 if file is selected
      if (imageFile) {
        const reader = new FileReader();
        reader.onloadend = async () => {
          profilePhotoUrl = reader.result as string;
          await saveUser(profilePhotoUrl);
        };
        reader.readAsDataURL(imageFile);
      } else {
        await saveUser(profilePhotoUrl);
      }
    } catch (error) {
      console.error('❌ Error in handleSubmit:', error);
      alert('Failed to create user: ' + (error as Error).message);
    }
  };

  const saveUser = async (profilePhotoUrl: string) => {
    try {
      console.log('💾 Saving user...');
      
      // Use the Electron API to create user
      const result = await supabase.createUser(
        formData.user_id_display,
        formData.password,
        formData.role,
        formData.full_name,
        formData.email,
        formData.phone_number || null
      );

      console.log('📊 Create user result:', result);

      if (!result.success) {
        throw new Error(result.error || 'Failed to create user');
      }

      // If there's a profile photo, update it
      if (profilePhotoUrl && result.user && result.user.id) {
        await supabase.updateUser(result.user.id, { profile_photo: profilePhotoUrl });
      }

      setShowModal(false);
      resetForm();
      loadUsers();
      
      alert(`✅ User created successfully!\n\nUser ID: ${formData.user_id_display}\nPassword: ${formData.password}\n\nPlease share these credentials with the user.`);
    } catch (error) {
      console.error('❌ Error saving user:', error);
      throw error;
    }
  };

  const handleDelete = async (id: string) => {
    if (id === currentUser?.id) {
      alert('You cannot delete your own account');
      return;
    }

    if (confirm('Are you sure you want to delete this user?')) {
      await supabase.deleteUser(id);
      loadUsers();
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      password: '',
      phone_number: '',
      role: 'counter',
      user_id_display: '',
      profile_photo: ''
    });
    setImageFile(null);
    setImagePreview('');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">User Management</h2>
          <p className="text-sm text-gray-600 mt-1">
            {users.length} / {getFeatureLimit(shopConfig?.plan_type, 'maxUsers') === -1 ? '∞' : getFeatureLimit(shopConfig?.plan_type, 'maxUsers')} users
          </p>
        </div>
        <button
          onClick={() => {
            if (!canAddUser()) {
              const limit = getFeatureLimit(shopConfig?.plan_type, 'maxUsers');
              alert(`You've reached the maximum limit of ${limit} users. Upgrade your plan to add more users.`);
              return;
            }
            resetForm();
            setFormData({ ...formData, user_id_display: generateUserId('counter') });
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add User
        </button>
      </div>

      {!canAddUser() && (
        <LimitReachedMessage
          feature="users"
          limit={getFeatureLimit(shopConfig?.plan_type, 'maxUsers')}
          currentPlan={shopConfig?.plan_type || 'basic'}
        />
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Photo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Login</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    {user.profile_photo ? (
                      <img
                        src={user.profile_photo}
                        alt={user.full_name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-sm font-bold text-orange-600 border-2 border-orange-200">
                        {getInitials(user.full_name)}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.user_id_display}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.full_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      user.role === 'admin'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {user.role.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="text-red-600 hover:text-red-800"
                        disabled={user.id === currentUser?.id}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4"
          style={{ zIndex: 9999 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(false);
              resetForm();
            }
          }}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
            style={{ position: 'relative', zIndex: 10000 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Add New User</h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Profile Photo Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Profile Photo (Optional)</label>
                  <div className="flex items-center gap-4">
                    {imagePreview ? (
                      <div className="relative">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-20 h-20 object-cover rounded-full border-2 border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-full flex flex-col items-center justify-center cursor-pointer hover:border-orange-500 hover:bg-orange-50 transition-colors">
                        <Upload className="w-6 h-6 text-gray-400 pointer-events-none" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          className="hidden"
                        />
                      </label>
                    )}
                    <div className="flex-1">
                      <p className="text-xs text-gray-500">
                        • Max size: 2MB<br/>
                        • JPG, PNG, GIF
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                  <input
                    id="full_name"
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent focus:outline-none"
                    style={{ position: 'relative', zIndex: 1 }}
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent focus:outline-none"
                    style={{ position: 'relative', zIndex: 1 }}
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    id="phone_number"
                    type="tel"
                    value={formData.phone_number}
                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent focus:outline-none"
                    style={{ position: 'relative', zIndex: 1 }}
                    placeholder="+91 XXXXX XXXXX"
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                  <input
                    id="password"
                    type="text"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent focus:outline-none"
                    style={{ position: 'relative', zIndex: 1 }}
                    placeholder="Enter a strong password"
                    autoComplete="new-password"
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
                </div>

                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
                  <select
                    id="role"
                    value={formData.role}
                    onChange={(e) => {
                      const role = e.target.value as 'admin' | 'counter';
                      setFormData({
                        ...formData,
                        role,
                        user_id_display: generateUserId(role)
                      });
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent focus:outline-none"
                    style={{ position: 'relative', zIndex: 1 }}
                  >
                    <option value="counter">Counter User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="user_id" className="block text-sm font-medium text-gray-700 mb-2">User ID *</label>
                  <input
                    id="user_id"
                    type="text"
                    value={formData.user_id_display}
                    onChange={(e) => setFormData({ ...formData, user_id_display: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-gray-50 focus:outline-none"
                    style={{ position: 'relative', zIndex: 1 }}
                    required
                    autoComplete="off"
                  />
                  <p className="text-xs text-gray-500 mt-1">User will use this ID to login</p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-orange-600 text-white py-2 rounded-lg font-semibold hover:bg-orange-700 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    Create User
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-semibold hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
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