// Firebase configuration and Google Sign-In for ArtisanStock

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  signInWithCredential,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  User as FirebaseUser,
  Auth,
} from 'firebase/auth';
// @ts-ignore - getReactNativePersistence exists in React Native bundle but not in types
import { getReactNativePersistence } from 'firebase/auth';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';

// Complete the auth session for web browsers
WebBrowser.maybeCompleteAuthSession();

// Firebase configuration from your Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyBEMZBWJuPRD8cgoh7XKVcosGT5QFnsiOQ",
  authDomain: "artisanstock-project.firebaseapp.com",
  projectId: "artisanstock-project",
  storageBucket: "artisanstock-project.firebasestorage.app",
  messagingSenderId: "818572950608",
  appId: "1:818572950608:web:79995b1de206bf86bb2555"
};

// Google OAuth Web Client ID from Firebase Console
const GOOGLE_WEB_CLIENT_ID = '818572950608-vm06bom6f7lif9hlbk4frgoojfebfuap.apps.googleusercontent.com';

// Storage key for persisted user
const USER_STORAGE_KEY = '@artisanstock_user';

// Initialize Firebase (singleton)
let app: FirebaseApp;
let auth: Auth;

export const initializeFirebase = (): void => {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
    // Initialize Auth with React Native persistence
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } else {
    app = getApps()[0];
    auth = getAuth(app);
  }
};

// Get Firebase Auth instance
export const getFirebaseAuth = (): Auth => {
  if (!auth) {
    initializeFirebase();
  }
  return auth;
};

/**
 * Convert Firebase User to our User type
 */
export const firebaseUserToUser = (firebaseUser: FirebaseUser): User => {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
  };
};

/**
 * Persist user to AsyncStorage
 */
export const persistUser = async (user: User | null): Promise<void> => {
  try {
    if (user) {
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch (error) {
    console.error('Error persisting user:', error);
  }
};

/**
 * Get persisted user from AsyncStorage
 */
export const getPersistedUser = async (): Promise<User | null> => {
  try {
    const userJson = await AsyncStorage.getItem(USER_STORAGE_KEY);
    if (userJson) {
      return JSON.parse(userJson) as User;
    }
    return null;
  } catch (error) {
    console.error('Error getting persisted user:', error);
    return null;
  }
};

/**
 * Hook for Google Sign-In request
 * Must be called at the top level of a component
 */
export const useGoogleAuth = () => {
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_WEB_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID,
  });

  return { request, response, promptAsync };
};

/**
 * Sign in with Google credential (after OAuth flow)
 */
export const signInWithGoogleCredential = async (idToken: string): Promise<User> => {
  const auth = getFirebaseAuth();
  const credential = GoogleAuthProvider.credential(idToken);
  const userCredential = await signInWithCredential(auth, credential);
  const user = firebaseUserToUser(userCredential.user);
  await persistUser(user);
  return user;
};

/**
 * Sign out
 */
export const signOut = async (): Promise<void> => {
  const auth = getFirebaseAuth();
  await firebaseSignOut(auth);
  await persistUser(null);
};

/**
 * Subscribe to auth state changes
 */
export const onAuthStateChanged = (callback: (user: User | null) => void): (() => void) => {
  const auth = getFirebaseAuth();
  return firebaseOnAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      const user = firebaseUserToUser(firebaseUser);
      await persistUser(user);
      callback(user);
    } else {
      // Check for persisted user (offline case)
      const persistedUser = await getPersistedUser();
      callback(persistedUser);
    }
  });
};

/**
 * Get current user (from Firebase or persisted)
 */
export const getCurrentUser = async (): Promise<User | null> => {
  const auth = getFirebaseAuth();
  const firebaseUser = auth.currentUser;
  
  if (firebaseUser) {
    return firebaseUserToUser(firebaseUser);
  }
  
  // Fallback to persisted user (for offline mode)
  return await getPersistedUser();
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = async (): Promise<boolean> => {
  const user = await getCurrentUser();
  return user !== null;
};
