"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cloud,
  Dumbbell,
  Library,
  Mic,
  Sparkles,
  X,
} from "lucide-react";

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
}

const TUTORIAL_STEPS = [
  {
    icon: Mic,
    titleEn: "1. Hands-Free Voice & Typing",
    titleAr: "المحادثة الصوتية الحرة والكتابة",
    body: "Tap the teal Voice Orb once and speak naturally — no need to hold any button. Tap it again while Rafeeqi is speaking to interrupt. In quiet places, just type in the bottom bar in English or Arabic.",
  },
  {
    icon: BookOpen,
    titleEn: "2. Tap Any Arabic Word",
    titleAr: "انقر على أي كلمة للترجمة الفورية",
    body: "Tap any Arabic word in Rafeeqi's reply to open an instant dictionary translation right below the bubble (without cluttering the chat). You can still tap «ما معنى هذه الكلمة؟» for the 3-step Arabic explanation or save the word to your Vocabulary Notebook.",
  },
  {
    icon: Sparkles,
    titleEn: "3. Gradual 4-Tier Progress & Tashkeel",
    titleAr: "التدرج الذكي والتشكيل الفوري",
    body: "Rafeeqi grows with you smoothly by percentage: Beginner (0–49%), Intermediate (50–69%), Fluent (70–98%), and Expert (99–100%). Tap «تشكيل» at the top anytime to hide or restore vowel marks with zero delay.",
  },
  {
    icon: Library,
    titleEn: "4. Menu (☰), Dialects, Focus & Maktabah Shamela",
    titleAr: "القائمة، اللهجات، التمارين، والمكتبة الشاملة",
    body: "Open the three-line menu (☰) to access Daily Exercises (تمارين), your Vocabulary Notebook, and Settings — where you can switch dialects, pin/hide the dialect bar, choose your focus (Daily, Classical, Academic, Travel), and enable classical books from Maktabah Shamela.",
  },
  {
    icon: Cloud,
    titleEn: "5. What the Cloud Icon (☁️) Does",
    titleAr: "المزامنة السحابية بين أجهزتك",
    body: "The Cloud icon at the top lets you optionally sign in with Firebase so your chats, vocabulary, custom dialects, and progress sync automatically between your iPhone and iPad. Without signing in, everything still saves safely on your device.",
  },
];

export function TutorialModal({ open, onClose }: TutorialModalProps) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const current = TUTORIAL_STEPS[step];
  const Icon = current.icon;
  const isLast = step === TUTORIAL_STEPS.length - 1;

  const handleClose = () => {
    setStep(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
    >
      <div
        dir="ltr"
        className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D272D] p-5 pb-safe shadow-2xl animate-fade-up text-left"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 pb-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/icons/rafeeqi-logo.png"
              alt="Rafeeqi"
              className="h-9 w-9 rounded-xl shadow-sm ring-1 ring-emeraldBrand-300/45"
            />
            <div>
              <h2
                id="tutorial-modal-title"
                className="text-sm font-bold text-ink-900 dark:text-sand-50"
              >
                Welcome to Rafeeqi · جولة سريعة
              </h2>
              <p className="text-[11px] text-ink-500 dark:text-sand-300">
                Step {step + 1} of {TUTORIAL_STEPS.length} (revisit anytime in Settings)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close tutorial"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Slide Body */}
        <div className="mt-5 flex flex-col items-center text-center px-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#63B2B6] to-[#267F8D] text-white shadow-md">
            <Icon className="h-7 w-7" />
          </div>

          <h3 className="mt-4 text-base font-extrabold text-ink-900 dark:text-sand-50">
            {current.titleEn}
          </h3>
          <p
            dir="rtl"
            className="mt-0.5 text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300"
          >
            {current.titleAr}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-ink-700 dark:text-sand-200">
            {current.body}
          </p>

          {/* Dots */}
          <div className="mt-5 flex items-center gap-1.5">
            {TUTORIAL_STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`Go to step ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === step
                    ? "w-6 bg-emeraldBrand-600"
                    : "w-2 bg-sand-300 dark:bg-emeraldBrand-800"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-sand-200 dark:border-emeraldBrand-800">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] px-3.5 py-2 text-xs font-semibold text-ink-700 dark:text-sand-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-ink-500 hover:text-ink-900 dark:text-sand-300"
            >
              Skip
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                handleClose();
              } else {
                setStep(step + 1);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emeraldBrand-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emeraldBrand-700 transition-colors"
          >
            <span>{isLast ? "Get Started · ابدأ الآن" : "Next"}</span>
            {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
