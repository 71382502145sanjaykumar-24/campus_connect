import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { api } from '../api/client';
import { mockDb } from '../api/mockDatabase';
import {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from '../firebase';

interface AuthContextType {
  user: User | null;
  role: Role | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (payload: any) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('cc_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    try {
      const activeToken = localStorage.getItem('cc_token');
      if (!activeToken) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      const data = await api.auth.getMe();
      setUser(data);
    } catch (err) {
      console.error('Failed to load user session:', err);
      localStorage.removeItem('cc_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string, rememberMe = true) => {
    setIsLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      // 1. Authenticate with Firebase Email/Password
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const session = await mockDb.loginWithOAuth({
          email: cred.user.email || cleanEmail,
          name: cred.user.displayName,
          avatar: cred.user.photoURL,
        });
        localStorage.setItem('cc_token', session.token);
        if (rememberMe) {
          localStorage.setItem('cc_saved_email', cleanEmail);
        } else {
          localStorage.removeItem('cc_saved_email');
        }
        setToken(session.token);
        setUser(session.user as User);
        return;
      } catch (fbErr: any) {
        // Fallback to local/demo database accounts (e.g. admin@college.com) if user is not in Firebase
        const isNotFound =
          fbErr?.code === 'auth/user-not-found' ||
          fbErr?.code === 'auth/invalid-credential';
        if (!isNotFound) {
          throw fbErr;
        }
        const res = await api.auth.login({ email: cleanEmail, password });
        localStorage.setItem('cc_token', res.token);
        if (rememberMe) {
          localStorage.setItem('cc_saved_email', cleanEmail);
        } else {
          localStorage.removeItem('cc_saved_email');
        }
        setToken(res.token);
        setUser(res.user);
      }
    } catch (err: any) {
      if (err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-credential') {
        throw new Error('Incorrect password. You can send a password reset verification link to your email.');
      }
      if (err?.code === 'auth/too-many-requests') {
        throw new Error('Too many failed attempts. Please reset your password via email.');
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      if (!fbUser.email) {
        throw new Error('Google account did not provide an email address.');
      }
      const session = await mockDb.loginWithOAuth({
        email: fbUser.email,
        name: fbUser.displayName,
        avatar: fbUser.photoURL,
      });
      localStorage.setItem('cc_token', session.token);
      localStorage.setItem('cc_saved_email', fbUser.email);
      setToken(session.token);
      setUser(session.user as User);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: any) => {
    setIsLoading(true);
    try {
      // Register user in Firebase Auth first
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim().toLowerCase(),
        payload.password
      );
      if (payload.name) {
        await updateProfile(cred.user, { displayName: payload.name });
      }
      const res = await api.auth.register(payload);
      if (res.token && res.user) {
        localStorage.setItem('cc_token', res.token);
        setToken(res.token);
        setUser(res.user);
      }
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') {
        throw new Error('This email is already registered in Firebase. Please sign in or reset your password.');
      }
      if (err?.code === 'auth/weak-password') {
        throw new Error('Password must be at least 6 characters long.');
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Please enter your email address.');
    }
    await sendPasswordResetEmail(auth, cleanEmail);
  };

  const logout = () => {
    signOut(auth).catch(() => {});
    localStorage.removeItem('cc_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: (user?.role as Role) || null,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        loginWithGoogle,
        register,
        sendPasswordReset,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
