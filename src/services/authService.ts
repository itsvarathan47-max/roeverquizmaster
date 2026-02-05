/**
 * Auth Service - Firebase Implementation
 */

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth } from '@/lib/firebase';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
}

// Map Firebase User to our AdminUser interface
const mapUser = (user: User): AdminUser => ({
  id: user.uid,
  email: user.email || '',
  displayName: user.displayName || 'Admin',
});

export const login = async (email: string, password: string): Promise<AdminUser> => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return mapUser(userCredential.user);
};

export const logout = async (): Promise<void> => {
  await signOut(auth);
  sessionStorage.removeItem('adminUser');
};

export const getCurrentUser = (): AdminUser | null => {
  const user = auth.currentUser;
  if (user) return mapUser(user);

  // Check sessionStorage as fallback/cache (though onAuthStateChanged is better source of truth)
  const stored = sessionStorage.getItem('adminUser');
  if (stored) {
    return JSON.parse(stored);
  }

  return null;
};

export const isAuthenticated = (): boolean => {
  return !!auth.currentUser || !!sessionStorage.getItem('adminUser');
};

// Initialize auth state listener to keep session storage in sync
// This should technically be called at app startup
onAuthStateChanged(auth, (user) => {
  if (user) {
    sessionStorage.setItem('adminUser', JSON.stringify(mapUser(user)));
  } else {
    sessionStorage.removeItem('adminUser');
  }
});

