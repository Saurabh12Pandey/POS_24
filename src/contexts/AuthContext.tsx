// src/contexts/AuthContext.tsx
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { localDB, User } from '../lib/localdb';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (userId: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = () => {
    const sessionData = localStorage.getItem('pos_session');
    if (sessionData) {
      try {
        const session = JSON.parse(sessionData);
        if (session.userId && session.expiresAt > Date.now()) {
          fetchUserData(session.userId);
        } else {
          localStorage.removeItem('pos_session');
          setLoading(false);
        }
      } catch {
        localStorage.removeItem('pos_session');
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  };

  const fetchUserData = async (userId: string) => {
    try {
      const result = await localDB.executeQuery(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );

      if (result.success && result.data && result.data.length > 0) {
        const userData = result.data[0] as User;
        // Remove password hash if present
        delete userData.password_hash;
        setUser(userData);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    if (user?.id) {
      await fetchUserData(user.id);
    }
  };

  const signIn = async (userId: string, password: string) => {
    try {
      console.log('🔐 Starting sign in process for:', userId);
      
      // Use the Electron IPC loginUser directly - it handles password verification
      const result = await localDB.loginUser(userId, password);
      
      console.log('📊 Login API result:', result);

      if (!result.success) {
        console.error('❌ Login failed:', result.error);
        return { error: new Error(result.error || 'Login failed') };
      }

      if (!result.user) {
        console.error('❌ No user data returned');
        return { error: new Error('Login failed - no user data') };
      }

      console.log('✅ Login successful for:', result.user.full_name);

      // Create session
      const session = {
        userId: result.user.id,
        expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000)
      };
      localStorage.setItem('pos_session', JSON.stringify(session));

      // Set user (password_hash already removed by loginUser function)
      setUser(result.user as User);

      return { error: null };
    } catch (error) {
      console.error('💥 Sign in exception:', error);
      return { error: error as Error };
    }
  };

  const signOut = () => {
    localStorage.removeItem('pos_session');
    setUser(null);
  };

  const value = {
    user,
    loading,
    signIn,
    signOut,
    refreshUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Export hook separately to avoid Fast Refresh issues
// This pattern is recommended by Vite for custom hooks
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};