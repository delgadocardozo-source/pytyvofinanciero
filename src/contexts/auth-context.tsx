
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, onAuthStateChanged, signInWithRedirect, GoogleAuthProvider, signOut as firebaseSignOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, getRedirectResult, sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import { auth, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import type { AuthCredentials } from '@/lib/types';

interface UpdateProfilePayload {
    displayName?: string;
    photoFile?: File | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmailPassword: (credentials: AuthCredentials) => Promise<{ success: boolean; error: string | null }>;
  signInWithEmailPassword: (credentials: AuthCredentials) => Promise<{ success: boolean; error: string | null }>;
  signOut: () => Promise<void>;
  resendVerificationEmail: () => Promise<{ success: boolean, error?: string }>;
  sendPasswordReset: (email?: string) => Promise<{ success: boolean; error?: string | null; }>;
  updateUserProfile: (payload: UpdateProfilePayload) => Promise<{ success: boolean; error?: string | null; }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// We no longer use MOCK_USER to avoid bypassing authentication
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    getRedirectResult(auth)
      .catch((error) => {
        console.error("Error processing redirect result:", error);
      });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithRedirect(auth, provider);
  };

  const signUpWithEmailPassword = async ({ email, password, displayName }: AuthCredentials) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password || '');
      if (userCredential.user) {
        if (displayName) {
          await updateProfile(userCredential.user, { displayName });
        }
        await sendEmailVerification(userCredential.user);
        setUser(userCredential.user);
        return { success: true, error: null };
      }
      return { success: false, error: "No se pudo crear el usuario." };
    } catch (error: any) {
       console.error("Error signing up: ", error);
       return { success: false, error: error.message };
    }
  };

  const signInWithEmailPassword = async ({ email, password }: AuthCredentials) => {
    try {
      await signInWithEmailAndPassword(auth, email, password || '');
      return { success: true, error: null };
    } catch (error: any) {
      console.error("Error signing in: ", error);
      return { success: false, error: error.message };
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return { success: false, error: 'No autorizado' };
    try {
        await sendEmailVerification(auth.currentUser);
        return { success: true };
    } catch (error: any) {
        console.error("Error resending verification email: ", error);
        return { success: false, error: error.message };
    }
  }

  const sendPasswordReset = async (emailFromForm?: string) => {
    const trimmed = emailFromForm?.trim() || '';
    const targetEmail = trimmed || auth.currentUser?.email || '';
    if (!targetEmail) {
      return { success: false, error: 'Ingresá tu correo o iniciá sesión para restablecer la contraseña.' };
    }
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      return { success: true, error: null };
    } catch (error: any) {
      const code = error?.code as string | undefined;
      if (code === 'auth/user-not-found') {
        return { success: false, error: 'auth/user-not-found' };
      }
      if (code === 'auth/invalid-email') {
        return { success: false, error: 'auth/invalid-email' };
      }
      if (code === 'auth/too-many-requests') {
        return { success: false, error: 'auth/too-many-requests' };
      }
      return { success: false, error: error?.message ?? 'Error desconocido' };
    }
  };

  const updateUserProfile = async ({ displayName, photoFile }: UpdateProfilePayload) => {
    if (!auth.currentUser) {
        return { success: false, error: 'No autorizado' };
    }

    try {
        let photoURL: string | undefined = undefined;
        if (photoFile) {
            const filePath = `profile-pictures/${auth.currentUser.uid}/${photoFile.name}`;
            const storageRef = ref(storage, filePath);
            const uploadResult = await uploadBytes(storageRef, photoFile);
            photoURL = await getDownloadURL(uploadResult.ref);
        }
        await updateProfile(auth.currentUser, {
            ...(displayName && { displayName }),
            ...(photoURL && { photoURL }),
        });
        await auth.currentUser.reload();
        setUser(auth.currentUser);
        return { success: true, error: null };
    } catch (error: any) {
        console.error("Error updating profile:", error);
        return { success: false, error: error.message };
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signUpWithEmailPassword, signInWithEmailPassword, signOut, resendVerificationEmail, sendPasswordReset, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
