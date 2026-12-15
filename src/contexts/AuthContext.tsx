"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  getFirebaseAuth,
  googleProvider,
  isFirebaseConfigured,
  isIosStandalonePwa,
} from "@/lib/firebase";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  firebaseEnabled: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmailPin: (email: string, pinOrPassword: string) => Promise<void>;
  signUpWithEmailPin: (
    email: string,
    pinOrPassword: string,
    displayName?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    // Complete pending redirect sign-in on iOS standalone PWA
    getRedirectResult(auth).catch((err) => {
      console.warn("[Auth] Redirect sign-in result warning:", err);
    });

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthError("إعدادات Firebase غير مضافة بعد في ملف .env.local.");
      return;
    }
    try {
      if (isIosStandalonePwa()) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-blocked") {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      setAuthError(mapFirebaseAuthError(code));
    }
  };

  const signInWithEmailPin = async (email: string, pinOrPassword: string) => {
    setAuthError(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthError("إعدادات Firebase غير مضافة بعد في ملف .env.local.");
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pinOrPassword);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setAuthError(mapFirebaseAuthError(code));
      throw err;
    }
  };

  const signUpWithEmailPin = async (
    email: string,
    pinOrPassword: string,
    displayName?: string
  ) => {
    setAuthError(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthError("إعدادات Firebase غير مضافة بعد في ملف .env.local.");
      return;
    }
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        pinOrPassword
      );
      if (displayName?.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setAuthError(mapFirebaseAuthError(code));
      throw err;
    }
  };

  const logout = async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        firebaseEnabled: isFirebaseConfigured,
        authError,
        signInWithGoogle,
        signInWithEmailPin,
        signUpWithEmailPin,
        logout,
        clearError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

function mapFirebaseAuthError(code?: string): string {
  switch (code) {
    case "auth/invalid-email":
      return "البريد الإلكتروني غير صحيح.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "البريد الإلكتروني أو الرمز السري غير صحيح.";
    case "auth/email-already-in-use":
      return "هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.";
    case "auth/weak-password":
      return "يرجى إدخال رمز سري من ٦ أرقام أو أحرف على الأقل.";
    case "auth/popup-closed-by-user":
      return "تم إلغاء نافذة تسجيل الدخول.";
    default:
      return "تعذر إتمام تسجيل الدخول. تأكد من اتصالك بالإنترنت وحاول مجدداً.";
  }
}
