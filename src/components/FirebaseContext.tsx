import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { AppLocale, DownloadHistoryEntry, ExtractedPost } from '../../shared/types.ts';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../firebase.ts';

const EMAIL_LINK_STORAGE_KEY = 'salvex_email_for_signin';

export interface CloudIntegrationsData {
  scrapeCreatorsKey: string;
  apifyToken: string;
}

export interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
  pendingEmailLinkPrompt: boolean;
  completeEmailLinkSignIn: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  sendMagicLink: (email: string) => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  ensureUserProfile: (locale: AppLocale, theme: 'light' | 'dark') => Promise<void>;
  saveUserPreferences: (locale: AppLocale, theme: 'light' | 'dark') => Promise<void>;
  loadCloudIntegrations: () => Promise<CloudIntegrationsData | null>;
  saveCloudIntegrations: (data: CloudIntegrationsData) => Promise<void>;
  loadCloudHistory: () => Promise<DownloadHistoryEntry[]>;
  saveCloudHistoryEntry: (post: ExtractedPost) => Promise<void>;
  deleteCloudHistoryEntry: (shortcode: string) => Promise<void>;
  clearCloudHistory: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || fallback;
}

function safeHttpsPhotoUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.startsWith('https://') ? raw.slice(0, 2048) : '';
}

function clip(raw: string, max: number): string {
  return raw.trim().slice(0, max);
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [pendingEmailLinkPrompt, setPendingEmailLinkPrompt] = useState(false);

  useEffect(() => {
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });

    // Handle returning from a Firebase dynamic Email Sign-In Link
    if (typeof window !== 'undefined' && isSignInWithEmailLink(auth, window.location.href)) {
      let savedEmail = '';
      try {
        savedEmail = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY) || '';
      } catch {
        savedEmail = '';
      }
      if (savedEmail) {
        void (async () => {
          try {
            await signInWithEmailLink(auth, savedEmail, window.location.href);
            try {
              window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
            } catch {
              // Ignore storage cleanup errors.
            }
            const cleanUrl = `${window.location.origin}${window.location.pathname}`;
            window.history.replaceState({}, '', cleanUrl);
          } catch {
            setPendingEmailLinkPrompt(true);
          }
        })();
      } else {
        setPendingEmailLinkPrompt(true);
      }
    }

    return unsubscribe;
  }, []);

  const completeEmailLinkSignIn = useCallback(async (email: string) => {
    const cleaned = email.trim();
    if (!cleaned || typeof window === 'undefined') return;
    await signInWithEmailLink(auth, cleaned, window.location.href);
    try {
      window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
    } catch {
      // Ignore.
    }
    setPendingEmailLinkPrompt(false);
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, '', cleanUrl);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const safeName = clip(displayName, 120);
      if (safeName) {
        await updateProfile(cred.user, { displayName: safeName });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal: user can resend verification later.
      }
    },
    []
  );

  const sendMagicLink = useCallback(async (email: string) => {
    const cleaned = email.trim();
    const actionCodeSettings = {
      url: `${window.location.origin}${window.location.pathname}`,
      handleCodeInApp: true,
    };
    await sendSignInLinkToEmail(auth, cleaned, actionCodeSettings);
    try {
      window.localStorage.setItem(EMAIL_LINK_STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const sendResetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setUser(refreshed ? ({ ...refreshed } as User) : null);
    return Boolean(refreshed?.emailVerified);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const ensureUserProfile = useCallback(
    async (locale: AppLocale, theme: 'light' | 'dark') => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified || !current.email) return;

      const userPath = `users/${current.uid}`;
      const userRef = doc(db, 'users', current.uid);
      try {
        const snap = await getDoc(userRef);
        const safeName = clip(current.displayName || current.email.split('@')[0] || 'User', 120);
        const safePhoto = safeHttpsPhotoUrl(current.photoURL);

        if (!snap.exists()) {
          await setDoc(userRef, {
            ownerId: current.uid,
            email: clip(current.email, 320),
            displayName: safeName,
            photoURL: safePhoto,
            locale,
            theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(userRef, {
            displayName: safeName,
            photoURL: safePhoto,
            email: clip(current.email, 320),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    },
    []
  );

  const saveUserPreferences = useCallback(
    async (locale: AppLocale, theme: 'light' | 'dark') => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) return;

      const userPath = `users/${current.uid}`;
      try {
        await updateDoc(doc(db, 'users', current.uid), {
          locale,
          theme,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    },
    []
  );

  const loadCloudIntegrations = useCallback(async (): Promise<CloudIntegrationsData | null> => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return null;

    const path = `users/${current.uid}/integrations/keys`;
    try {
      const snap = await getDoc(doc(db, 'users', current.uid, 'integrations', 'keys'));
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        scrapeCreatorsKey:
          typeof data.scrapeCreatorsKey === 'string' ? data.scrapeCreatorsKey : '',
        apifyToken: typeof data.apifyToken === 'string' ? data.apifyToken : '',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }, []);

  const saveCloudIntegrations = useCallback(async (data: CloudIntegrationsData) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;

    const path = `users/${current.uid}/integrations/keys`;
    const ref = doc(db, 'users', current.uid, 'integrations', 'keys');
    const cleanSc = clip(data.scrapeCreatorsKey, 512);
    const cleanApify = clip(data.apifyToken, 512);

    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ownerId: current.uid,
          scrapeCreatorsKey: cleanSc,
          apifyToken: cleanApify,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          scrapeCreatorsKey: cleanSc,
          apifyToken: cleanApify,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const loadCloudHistory = useCallback(async (): Promise<DownloadHistoryEntry[]> => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return [];

    const path = `users/${current.uid}/history`;
    try {
      const q = query(
        collection(db, 'users', current.uid, 'history'),
        where('ownerId', '==', current.uid),
        limit(40)
      );
      const snap = await getDocs(q);
      const items: DownloadHistoryEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          shortcode: String(d.shortcode || docSnap.id),
          canonicalUrl: String(d.canonicalUrl || ''),
          postType:
            d.postType === 'reel' ||
            d.postType === 'video' ||
            d.postType === 'photo' ||
            d.postType === 'carousel'
              ? d.postType
              : 'video',
          authorUsername: String(d.authorUsername || ''),
          captionPreview: String(d.captionPreview || ''),
          itemCount: typeof d.itemCount === 'number' ? d.itemCount : 1,
          primaryKind: d.primaryKind === 'image' ? 'image' : 'video',
          width: null,
          height: null,
          durationSec: null,
          fileSizeBytes: null,
          downloadedAt: typeof d.downloadedAt === 'number' ? d.downloadedAt : Date.now(),
        });
      });
      return items.sort((a, b) => b.downloadedAt - a.downloadedAt);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const saveCloudHistoryEntry = useCallback(async (post: ExtractedPost) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;

    const entryId = sanitizeId(post.shortcode);
    const path = `users/${current.uid}/history/${entryId}`;
    const ref = doc(db, 'users', current.uid, 'history', entryId);
    const canonicalUrl = post.canonicalUrl.startsWith('https://')
      ? clip(post.canonicalUrl, 512)
      : `https://www.instagram.com/p/${entryId}/`;
    const primaryKind = post.items[0]?.kind === 'image' ? 'image' : 'video';
    const itemCount = Math.max(1, Math.min(50, post.items.length || 1));

    try {
      const snap = await getDoc(ref);
      const payload = {
        canonicalUrl,
        postType: post.postType,
        authorUsername: clip(post.author.username || '', 64),
        captionPreview: clip(post.caption || '', 240),
        itemCount,
        primaryKind,
        downloadedAt: Math.floor(Date.now()),
      };
      if (!snap.exists()) {
        await setDoc(ref, {
          ownerId: current.uid,
          shortcode: entryId,
          ...payload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, payload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const deleteCloudHistoryEntry = useCallback(async (shortcode: string) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;

    const entryId = sanitizeId(shortcode);
    const path = `users/${current.uid}/history/${entryId}`;
    try {
      await deleteDoc(doc(db, 'users', current.uid, 'history', entryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const clearCloudHistory = useCallback(async () => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;

    const path = `users/${current.uid}/history`;
    try {
      const q = query(
        collection(db, 'users', current.uid, 'history'),
        where('ownerId', '==', current.uid),
        limit(40)
      );
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const value = useMemo<FirebaseContextValue>(
    () => ({
      user,
      authReady,
      emailVerified: Boolean(user?.emailVerified),
      pendingEmailLinkPrompt,
      completeEmailLinkSignIn,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendMagicLink,
      sendResetPassword,
      resendVerificationEmail,
      refreshAuthUser,
      signOutUser,
      ensureUserProfile,
      saveUserPreferences,
      loadCloudIntegrations,
      saveCloudIntegrations,
      loadCloudHistory,
      saveCloudHistoryEntry,
      deleteCloudHistoryEntry,
      clearCloudHistory,
    }),
    [
      user,
      authReady,
      pendingEmailLinkPrompt,
      completeEmailLinkSignIn,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendMagicLink,
      sendResetPassword,
      resendVerificationEmail,
      refreshAuthUser,
      signOutUser,
      ensureUserProfile,
      saveUserPreferences,
      loadCloudIntegrations,
      saveCloudIntegrations,
      loadCloudHistory,
      saveCloudHistoryEntry,
      deleteCloudHistoryEntry,
      clearCloudHistory,
    ]
  );

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
