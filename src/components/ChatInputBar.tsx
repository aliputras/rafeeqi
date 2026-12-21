"use client";

import React, { useState } from "react";
import { SendHorizontal, Mic } from "lucide-react";

interface ChatInputBarProps {
  disabled?: boolean;
  voiceActive?: boolean;
  onSend: (text: string) => void;
  onVoiceQuickToggle: () => void;
}

export function ChatInputBar({
  disabled = false,
  voiceActive = false,
  onSend,
  onVoiceQuickToggle,
}: ChatInputBarProps) {
  const [value, setValue] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-sand-200 dark:border-emeraldBrand-800 bg-white/90 dark:bg-[#131E1B]/95 backdrop-blur-md px-3 sm:px-5 pt-2.5 pb-safe"
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <button
          type="button"
          onClick={onVoiceQuickToggle}
          aria-label={voiceActive ? "إيقاف الجلسة الصوتية" : "تشغيل التحدث الصوتي"}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all ${
            voiceActive
              ? "border-gold-400 bg-emeraldBrand-700 text-gold-200 shadow-sm"
              : "border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-emeraldBrand-900/50 text-emeraldBrand-700 dark:text-sand-200 hover:border-gold-400"
          }`}
        >
          <Mic className="h-5 w-5" />
        </button>

        <div className="relative flex-1">
          <input
            id="rafeeqi-text-input"
            type="text"
            dir="auto"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={disabled}
            placeholder="اكتب هنا بالعربية أو الإنجليزية... / Type in Arabic or English"
            className="h-11 w-full rounded-full border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#192823] px-4 text-[15px] text-ink-900 dark:text-sand-50 placeholder:text-ink-400 dark:placeholder:text-sand-400/70 focus:border-emeraldBrand-600 focus:bg-white dark:focus:bg-[#1E302A] focus:outline-none transition-colors"
          />
        </div>

        <button
          id="rafeeqi-send-btn"
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label="إرسال الرسالة"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emeraldBrand-700 text-sand-50 shadow-sm transition-all hover:bg-emeraldBrand-600 disabled:opacity-40 disabled:hover:bg-emeraldBrand-700 active:scale-95"
        >
          {/* Flip arrow horizontally in RTL so it points naturally forward (left) */}
          <SendHorizontal className="h-5 w-5 -scale-x-100" />
        </button>
      </div>
    </form>
  );
}
