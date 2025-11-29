// Auth Store - Zustand store for authentication state

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import {
  initializeFirebase,
  getPersistedUser,
  signOut as authSignOut,
  onAuthStateChanged,
  signInWithGoogleCredential,
  persistUser,
} from '../services/auth';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  
  // Actions
  initialize: () => Promise<void>;
  signInWithGoogle: (idToken: string) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  isInitialized: false,
  error: null,
  
  initialize: async () => {
    try {
      set({ isLoading: true, error: null });
      
      // Initialize Firebase
      initializeFirebase();
      
      // Check for persisted user first (for offline support)
      const persistedUser = await getPersistedUser();
      if (persistedUser) {
        set({
          user: persistedUser,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
        });
      }
      
      // Subscribe to auth state changes
      onAuthStateChanged((user) => {
        set({
          user,
          isAuthenticated: user !== null,
          isLoading: false,
          isInitialized: true,
        });
      });
    } catch (error) {
      console.error('Error initializing auth:', error);
      set({
        isLoading: false,
        isInitialized: true,
        error: 'Failed to initialize authentication',
      });
    }
  },
  
  signInWithGoogle: async (idToken: string) => {
    try {
      set({ isLoading: true, error: null });
      const user = await signInWithGoogleCredential(idToken);
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      console.error('Error signing in with Google:', error);
      set({
        isLoading: false,
        error: error.message || 'Failed to sign in with Google',
      });
      throw error;
    }
  },
  
  // Demo sign in for testing without Google OAuth
  signInDemo: async () => {
    try {
      set({ isLoading: true, error: null });
      const demoUser: User = {
        id: 'demo-user-' + Date.now(),
        email: 'demo@artisanstock.app',
        displayName: 'Demo User',
        photoURL: null,
      };
      await persistUser(demoUser);
      set({
        user: demoUser,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      console.error('Error signing in demo:', error);
      set({
        isLoading: false,
        error: error.message || 'Failed to sign in',
      });
      throw error;
    }
  },
  
  signOut: async () => {
    try {
      set({ isLoading: true, error: null });
      await authSignOut();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    } catch (error: any) {
      console.error('Error signing out:', error);
      set({
        isLoading: false,
        error: error.message || 'Failed to sign out',
      });
    }
  },
  
  setError: (error: string | null) => {
    set({ error });
  },
  
  clearError: () => {
    set({ error: null });
  },
}));
