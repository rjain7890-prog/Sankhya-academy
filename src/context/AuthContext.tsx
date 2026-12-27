import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { ADMIN_EMAIL, type UserProfile } from '../types/models';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  hasProAccess: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadOrCreateProfile = useCallback(async (firebaseUser: User) => {
    const profileRef = doc(db, 'users', firebaseUser.uid);
    const isBootstrappedAdmin =
      firebaseUser.emailVerified &&
      (firebaseUser.email || '').toLowerCase() === ADMIN_EMAIL;

    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
        return;
      }

      const initialProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
        uid: firebaseUser.uid,
        displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Student').slice(0, 100),
        email: (firebaseUser.email || 'student@example.com').slice(0, 150),
        role: isBootstrappedAdmin ? 'admin' : 'student',
        targetExam: 'All',
        phone: '',
        hasProAccess: isBootstrappedAdmin,
        planLabel: isBootstrappedAdmin ? 'Teacher Admin' : 'Free Learner',
      };

      await setDoc(profileRef, {
        ...initialProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setProfile(initialProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadOrCreateProfile(firebaseUser);
        } catch (err) {
          console.error('Could not sync user profile:', err);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadOrCreateProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError('Google sign-in could not complete. Please allow popups and try again.');
      }
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }
  }, [user]);

  const isAdmin = Boolean(
    user?.emailVerified &&
      ((user.email || '').toLowerCase() === ADMIN_EMAIL || profile?.role === 'admin')
  );

  const hasProAccess = isAdmin || Boolean(profile?.hasProAccess);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        hasProAccess,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
