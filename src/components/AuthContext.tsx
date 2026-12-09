import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateAuthProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export type ProjectType = 'Private Residence' | 'Commercial Space' | 'Both';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  projectType: ProjectType;
  city?: string;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  emailVerified: boolean;
  profile: UserProfile | null;
  profileLoading: boolean;
  profileError: string | null;
  isSignUpOpen: boolean;
  openSignUp: () => void;
  closeSignUp: () => void;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
  signInWithEmail: (input: {
    email: string;
    password: string;
  }) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  saveProfile: (input: {
    displayName: string;
    projectType: ProjectType;
    city: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ALLOWED_PROJECT_TYPES: ProjectType[] = [
  'Private Residence',
  'Commercial Space',
  'Both',
];

function sanitizeDisplayName(
  raw: string | null | undefined,
  email: string | null | undefined,
): string {
  const candidate = (raw || email?.split('@')[0] || 'Client').trim();
  return candidate.slice(0, 100) || 'Client';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSignUpOpen, setIsSignUpOpen] = useState(false);

  const ensureUserProfile = useCallback(async (firebaseUser: User) => {
    if (!firebaseUser.emailVerified) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    const path = `users/${firebaseUser.uid}`;
    setProfileLoading(true);
    setProfileError(null);
    try {
      let tokenResult = await firebaseUser.getIdTokenResult();
      if (!tokenResult.claims.email_verified) {
        tokenResult = await firebaseUser.getIdTokenResult(true);
      }
      if (!tokenResult.claims.email_verified) {
        setEmailVerified(false);
        setProfile(null);
        return;
      }

      const ref = doc(db, 'users', firebaseUser.uid);
      let snap;
      try {
        snap = await getDoc(ref);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }

      if (snap.exists()) {
        const data = snap.data();
        const projectType: ProjectType = ALLOWED_PROJECT_TYPES.includes(
          data.projectType as ProjectType,
        )
          ? (data.projectType as ProjectType)
          : 'Private Residence';

        setProfile({
          uid: firebaseUser.uid,
          displayName: sanitizeDisplayName(data.displayName, firebaseUser.email),
          email:
            typeof data.email === 'string'
              ? data.email
              : firebaseUser.email || '',
          projectType,
          city: typeof data.city === 'string' ? data.city : '',
        });
      } else {
        const tokenEmail =
          typeof tokenResult.claims.email === 'string'
            ? tokenResult.claims.email
            : firebaseUser.email || '';
        const email = tokenEmail.trim().slice(0, 254);
        const displayName = sanitizeDisplayName(
          firebaseUser.displayName,
          email,
        );
        const initialProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName,
          email,
          projectType: 'Private Residence',
        };

        try {
          await setDoc(ref, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }

        setProfile({ ...initialProfile, city: '' });
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setAuthReady(true);

      if (nextUser && nextUser.emailVerified) {
        void ensureUserProfile(nextUser).catch((err) => {
          console.error('Failed to load user profile:', err);
          setProfileError('Unable to load your profile right now.');
        });
      } else {
        setProfile(null);
        setProfileError(null);
      }
    });

    return unsubscribe;
  }, [ensureUserProfile]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signUpWithEmail = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const cleanName = input.name.trim().slice(0, 100);
      const cleanEmail = input.email.trim();
      if (!cleanName) {
        throw new Error('Please enter an account name.');
      }
      if (!cleanEmail) {
        throw new Error('Please enter a valid email address.');
      }
      if (input.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const credential = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        input.password,
      );
      await updateAuthProfile(credential.user, { displayName: cleanName });
      await sendEmailVerification(credential.user);
      setEmailVerified(credential.user.emailVerified);
    },
    [],
  );

  const signInWithEmail = useCallback(
    async (input: { email: string; password: string }) => {
      const cleanEmail = input.email.trim();
      if (!cleanEmail || !input.password) {
        throw new Error('Please enter both email and password.');
      }
      const credential = await signInWithEmailAndPassword(
        auth,
        cleanEmail,
        input.password,
      );
      setEmailVerified(credential.user.emailVerified);
    },
    [],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    setEmailVerified(verified);
    if (verified) {
      await auth.currentUser.getIdToken(true);
      await ensureUserProfile(auth.currentUser);
    }
    return verified;
  }, [ensureUserProfile]);

  const saveProfile = useCallback(
    async (input: {
      displayName: string;
      projectType: ProjectType;
      city: string;
    }) => {
      if (!user || !emailVerified) return;
      const path = `users/${user.uid}`;
      const cleanName = input.displayName.trim().slice(0, 100);
      if (!cleanName) {
        throw new Error('Please enter your name.');
      }
      const cleanProjectType: ProjectType = ALLOWED_PROJECT_TYPES.includes(
        input.projectType,
      )
        ? input.projectType
        : 'Private Residence';
      const cleanCity = input.city.trim().slice(0, 100);

      try {
        let tokenResult = await user.getIdTokenResult();
        if (!tokenResult.claims.email_verified) {
          tokenResult = await user.getIdTokenResult(true);
        }
        const ref = doc(db, 'users', user.uid);
        if (profile) {
          await updateDoc(ref, {
            displayName: cleanName,
            projectType: cleanProjectType,
            city: cleanCity,
            updatedAt: serverTimestamp(),
          });
        } else {
          const tokenEmail =
            typeof tokenResult.claims.email === 'string'
              ? tokenResult.claims.email
              : user.email || '';
          await setDoc(ref, {
            uid: user.uid,
            displayName: cleanName,
            email: tokenEmail.trim().slice(0, 254),
            projectType: cleanProjectType,
            city: cleanCity,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setProfileError(null);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanName,
                projectType: cleanProjectType,
                city: cleanCity,
              }
            : {
                uid: user.uid,
                displayName: cleanName,
                email: user.email || '',
                projectType: cleanProjectType,
                city: cleanCity,
              },
        );
      } catch (error) {
        handleFirestoreError(
          error,
          profile ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    },
    [user, emailVerified, profile],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setEmailVerified(false);
    setProfile(null);
    setProfileError(null);
  }, []);

  const openSignUp = useCallback(() => setIsSignUpOpen(true), []);
  const closeSignUp = useCallback(() => setIsSignUpOpen(false), []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        emailVerified,
        profile,
        profileLoading,
        profileError,
        isSignUpOpen,
        openSignUp,
        closeSignUp,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        resendVerificationEmail,
        refreshVerificationStatus,
        saveProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
