"use client";

import React, { useState } from "react";
import { Cloud, CloudOff, KeyRound, LogOut, Mail, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const {
    user,
    firebaseEnabled,
    authError,
    signInWithGoogle,
    signInWithEmailPin,
    signUpWithEmailPin,
    logout,
    clearError,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || pin.length < 6) return;
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signInWithEmailPin(email, pin);
      } else {
        await signUpWithEmailPin(email, pin, displayName);
      }
      onClose();
    } catch {
      // Error surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#131F1C] p-5 pb-safe shadow-2xl animate-fade-up">
        <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emeraldBrand-700 text-gold-200">
              {firebaseEnabled ? (
                <Cloud className="h-5 w-5" />
              ) : (
                <CloudOff className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2
                id="auth-modal-title"
                className="text-base font-bold text-ink-900 dark:text-sand-50"
              >
                المزامنة بين الآيفون والآيباد
              </h2>
              <p className="text-xs text-ink-500 dark:text-sand-400">
                حفظ المحادثات ودفتر المفردات واللهجات المخصصة سحابياً
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              clearError();
              onClose();
            }}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!firebaseEnabled ? (
          <div className="mt-4 rounded-xl border border-gold-400/40 bg-gold-100/50 dark:bg-gold-600/10 p-4 text-xs leading-relaxed text-ink-700 dark:text-sand-200">
            <p className="font-bold text-emeraldBrand-800 dark:text-gold-300 mb-1">
              يعمل التطبيق حالياً في الوضع المحلي (Local Sync)
            </p>
            <p>
              لتفعيل المزامنة السحابية التلقائية بين الآيفون والآيباد عبر Firebase،
              أضف متغيرات{" "}
              <code dir="ltr" className="font-mono font-semibold">
                NEXT_PUBLIC_FIREBASE_*
              </code>{" "}
              إلى ملف{" "}
              <code dir="ltr" className="font-mono font-semibold">
                .env.local
              </code>{" "}
              كما هو موضح في{" "}
              <code dir="ltr" className="font-mono font-semibold">
                .env.example
              </code>
              .
            </p>
          </div>
        ) : user ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-emeraldBrand-500/30 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/35 p-4">
              <p className="text-xs font-medium text-emeraldBrand-700 dark:text-emeraldBrand-200">
                متصل ومتزامن سحابياً
              </p>
              <p className="mt-1 text-base font-bold text-ink-900 dark:text-sand-50">
                {user.displayName || "صديق رفيقي"}
              </p>
              <p dir="ltr" className="text-right text-xs text-ink-500 dark:text-sand-400">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 dark:border-red-900/60 bg-white dark:bg-[#192823] py-2.5 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Google Sign-In */}
            <button
              type="button"
              onClick={async () => {
                await signInWithGoogle();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-sand-300 dark:border-emeraldBrand-700 bg-white dark:bg-[#192823] py-2.5 text-sm font-semibold text-ink-900 dark:text-sand-50 shadow-sm hover:border-gold-400 transition-colors"
            >
              <span>المتابعة عبر حساب Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-sand-200 dark:border-emeraldBrand-800" />
              <span className="bg-sand-50 dark:bg-[#131F1C] px-3 text-xs text-ink-400">
                أو بالبريد والرمز السري
              </span>
              <div className="w-full border-t border-sand-200 dark:border-emeraldBrand-800" />
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 rounded-xl bg-sand-200/60 dark:bg-emeraldBrand-900/50 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  clearError();
                  setMode("login");
                }}
                className={`rounded-lg py-1.5 transition-colors ${
                  mode === "login"
                    ? "bg-white dark:bg-[#1C2E28] text-emeraldBrand-800 dark:text-sand-50 shadow-sm"
                    : "text-ink-500 dark:text-sand-400"
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => {
                  clearError();
                  setMode("signup");
                }}
                className={`rounded-lg py-1.5 transition-colors ${
                  mode === "signup"
                    ? "bg-white dark:bg-[#1C2E28] text-emeraldBrand-800 dark:text-sand-50 shadow-sm"
                    : "text-ink-500 dark:text-sand-400"
                }`}
              >
                إنشاء حساب جديد
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-semibold text-ink-700 dark:text-sand-200 mb-1">
                    الاسم (اختياري)
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="مثال: أحمد"
                    className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#192823] px-3.5 py-2.5 text-sm focus:border-emeraldBrand-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink-700 dark:text-sand-200 mb-1">
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-ink-400" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#192823] pr-9 pl-3.5 py-2.5 text-sm text-left focus:border-emeraldBrand-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-700 dark:text-sand-200 mb-1">
                  الرمز السري أو كلمة المرور (٦ أحرف/أرقام فأكثر)
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-ink-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    dir="ltr"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#192823] pr-9 pl-3.5 py-2.5 text-sm text-left focus:border-emeraldBrand-600 focus:outline-none"
                  />
                </div>
              </div>

              {authError && (
                <p className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emeraldBrand-700 py-2.5 text-sm font-semibold text-sand-50 hover:bg-emeraldBrand-600 disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? "جارٍ المتابعة..."
                  : mode === "login"
                  ? "دخول ومزامنة"
                  : "إنشاء حساب ومزامنة"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
