import {
  createUserWithEmailAndPassword,
  getIdToken,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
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
  emailNeedsVerification: boolean;
  authError: string | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadUserStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please switch to Sign In.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password login is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication.';
    case 'auth/popup-blocked':
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google popup login is blocked inside this app WebView. Please use Email & Password login below.';
    default:
      return err instanceof Error && err.message
        ? `Could not sign in${code ? ` (${code})` : ''}. Please try again.`
        : 'Could not sign in. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadOrCreateProfile = useCallback(async (firebaseUser: User) => {
    // Only write/sync Firestore profile once email is verified (enforced by firestore.rules)
    if (!firebaseUser.emailVerified) {
      setProfile({
        uid: firebaseUser.uid,
        displayName: (
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Student'
        ).slice(0, 100),
        email: (firebaseUser.email || '').slice(0, 150),
        role: 'student',
        targetExam: 'All',
        phone: '',
        hasProAccess: false,
        planLabel: 'Verify Email',
      });
      return;
    }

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
        displayName: (
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Student'
        ).slice(0, 100),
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
      setAuthModalOpen(false);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const message = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || message.includes('popup-closed-by-user')) {
        return;
      }
      const friendly = mapAuthError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthModalOpen(false);
    } catch (err) {
      const friendly = mapAuthError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch (verifyErr) {
          console.error('Could not send verification email:', verifyErr);
        }
        setAuthModalOpen(false);
      } catch (err) {
        const friendly = mapAuthError(err);
        setAuthError(friendly);
        throw new Error(friendly);
      }
    },
    []
  );

  const resetPassword = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const friendly = mapAuthError(err);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const reloadUserStatus = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await getIdToken(auth.currentUser, true);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed.emailVerified) {
      await loadOrCreateProfile(refreshed);
      return true;
    }
    return false;
  }, [loadOrCreateProfile]);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user || !user.emailVerified) return;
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
  const emailNeedsVerification = Boolean(user && !user.emailVerified);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        hasProAccess,
        emailNeedsVerification,
        authError,
        authModalOpen,
        openAuthModal: () => {
          setAuthError(null);
          setAuthModalOpen(true);
        },
        closeAuthModal: () => setAuthModalOpen(false),
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        resendVerificationEmail,
        reloadUserStatus,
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
