"use client";

import React from "react";
import { Mic, MicOff, Pause, Radio, Sparkles, Volume2 } from "lucide-react";
import type { VoiceEngineMode, VoiceSessionState } from "@/types/rafeeqi";

interface VoiceOrbProps {
  state: VoiceSessionState;
  audioLevel: number;
  voiceMode: VoiceEngineMode;
  isWakeLocked: boolean;
  compact?: boolean;
  onToggle: () => void;
  onToggleMode: () => void;
}

const STATE_COPY: Record<
  VoiceSessionState,
  { label: string; hint: string }
> = {
  idle: {
    label: "اضغط لبدء المحادثة الصوتية",
    hint: "تحدث بحرّية بدون الضغط المستمر — رفيقي يرد عليك فوراً",
  },
  connecting: {
    label: "جارٍ تجهيز الصوت...",
    hint: "لحظة واحدة يا صديقي",
  },
  listening: {
    label: "أستمع إليك الآن...",
    hint: "تكلّم بالعربية بشكل طبيعي، وسأرد عليك بمجرد أن تنتهي",
  },
  hearing: {
    label: "أسمع صوتك...",
    hint: "أكمل حديثك يا صديقي",
  },
  thinking: {
    label: "رفيقي يُفكّر...",
    hint: "جارٍ صياغة الرد بالتشكيل الكامل",
  },
  speaking: {
    label: "رفيقي يتحدّث...",
    hint: "اضغط على الدائرة للمقاطعة والتحدث مباشرة",
  },
  error: {
    label: "تعذر الوصول للميكروفون",
    hint: "اضغط لإعادة المحاولة أو استخدم الكتابة بالأسفل",
  },
};

export function VoiceOrb({
  state,
  audioLevel,
  voiceMode,
  isWakeLocked,
  compact = false,
  onToggle,
  onToggleMode,
}: VoiceOrbProps) {
  const isActive = state !== "idle" && state !== "error";
  const copy = STATE_COPY[state];

  // Smooth scale response to real microphone energy
  const dynamicScale =
    state === "hearing"
      ? 1 + Math.min(0.18, audioLevel * 0.22)
      : state === "speaking"
      ? 1.05
      : 1;

  const orbSizeClass = compact
    ? "h-16 w-16 sm:h-[72px] sm:w-[72px]"
    : "h-28 w-28 sm:h-32 sm:w-32";

  return (
    <div
      className={`flex flex-col items-center justify-center transition-all duration-300 ${
        compact ? "gap-1.5 py-2" : "gap-3 py-5"
      }`}
    >
      {/* Interactive Central Orb */}
      <div className="relative flex items-center justify-center">
        {/* Outer reactive acoustic halo */}
        {isActive && (
          <>
            <span
              className={`pointer-events-none absolute rounded-full transition-transform duration-150 ${
                compact ? "h-20 w-20" : "h-36 w-36"
              } ${
                state === "hearing"
                  ? "bg-emeraldBrand-300/35"
                  : state === "speaking"
                  ? "bg-emeraldBrand-500/30"
                  : "bg-emeraldBrand-300/20 animate-orb-breathe"
              }`}
              style={{
                transform: `scale(${1 + audioLevel * 0.45})`,
              }}
            />
            {(state === "listening" || state === "speaking") && (
              <span
                className={`pointer-events-none absolute rounded-full border border-emeraldBrand-300/60 animate-ripple-out ${
                  compact ? "h-16 w-16" : "h-28 w-28"
                }`}
              />
            )}
          </>
        )}

        <button
          id="rafeeqi-voice-orb"
          type="button"
          onClick={onToggle}
          aria-label={copy.label}
          style={{ transform: `scale(${dynamicScale})` }}
          className={`relative z-10 flex items-center justify-center rounded-full shadow-orb transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-emeraldBrand-300/60 active:scale-95 ${orbSizeClass} ${
            state === "hearing"
              ? "bg-gradient-to-br from-[#80CCCC] via-[#3C99A4] to-[#1D6976] text-white ring-2 ring-white/80"
              : state === "speaking"
              ? "bg-gradient-to-br from-[#63B2B6] via-[#267F8D] to-[#14505B] text-white ring-2 ring-emeraldBrand-200/80"
              : state === "thinking"
              ? "bg-gradient-to-br from-[#3C99A4] to-[#14505B] text-white ring-2 ring-emeraldBrand-300/60"
              : state === "error"
              ? "bg-red-700/90 text-white"
              : "bg-gradient-to-br from-[#63B2B6] via-[#267F8D] to-[#1B6673] text-white hover:from-[#72C0C3] hover:to-[#1D6976]"
          }`}
        >
          {/* Subtle crisp white inner ring echoing the sculpted white ribbon logo */}
          <span className="pointer-events-none absolute inset-1.5 rounded-full border border-white/35" />

          {state === "idle" && (
            <Mic className={compact ? "h-7 w-7" : "h-11 w-11"} strokeWidth={1.8} />
          )}
          {state === "connecting" && (
            <Sparkles
              className={`${compact ? "h-6 w-6" : "h-10 w-10"} animate-spin`}
              strokeWidth={1.8}
            />
          )}
          {state === "listening" && (
            <Mic
              className={`${compact ? "h-7 w-7" : "h-11 w-11"} text-white`}
              strokeWidth={2}
            />
          )}
          {state === "hearing" && (
            <div className="flex items-end gap-1" aria-hidden="true">
              {[0.55, 1, 0.8, 0.95, 0.5].map((multiplier, idx) => (
                <span
                  key={idx}
                  className="w-1 rounded-full bg-white transition-all duration-75"
                  style={{
                    height: `${Math.max(
                      compact ? 10 : 14,
                      Math.round(
                        (compact ? 26 : 42) *
                          Math.min(1, 0.25 + audioLevel * multiplier * 1.4)
                      )
                    )}px`,
                  }}
                />
              ))}
            </div>
          )}
          {state === "thinking" && (
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-white animate-bounce [animation-delay:-0.2s]" />
              <span className="h-2 w-2 rounded-full bg-white animate-bounce [animation-delay:-0.1s]" />
              <span className="h-2 w-2 rounded-full bg-white animate-bounce" />
            </div>
          )}
          {state === "speaking" && (
            <Volume2
              className={`${compact ? "h-7 w-7" : "h-11 w-11"} text-white animate-pulse`}
              strokeWidth={1.9}
            />
          )}
          {state === "error" && (
            <MicOff className={compact ? "h-7 w-7" : "h-10 w-10"} strokeWidth={1.8} />
          )}
        </button>
      </div>

      {/* Status label & subtle engine badge */}
      <div className="flex flex-col items-center text-center px-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink-900 dark:text-sand-100">
            {copy.label}
          </span>
          {isActive && (
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex items-center gap-1 rounded-full bg-sand-200/80 dark:bg-emeraldBrand-900/70 px-2.5 py-0.5 text-xs font-medium text-ink-700 dark:text-sand-200 hover:bg-sand-300/70 transition-colors"
              title="إيقاف الجلسة الصوتية"
            >
              <Pause className="h-3 w-3" />
              <span>إيقاف</span>
            </button>
          )}
        </div>

        {!compact && (
          <p className="mt-1 max-w-xs text-xs text-ink-500 dark:text-sand-300">
            {copy.hint}
          </p>
        )}

        {/* Voice Engine Mode Pill (Smart VAD vs Gemini Live WebSocket) */}
        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-ink-500 dark:text-sand-400">
          <button
            id="voice-mode-toggle"
            type="button"
            disabled={isActive}
            onClick={onToggleMode}
            className="inline-flex items-center gap-1 rounded-full border border-sand-200 dark:border-emeraldBrand-800 bg-white/80 dark:bg-emeraldBrand-900/40 px-2.5 py-0.5 transition-colors hover:border-gold-400 disabled:opacity-60"
            title="التبديل بين الاستماع الذكي التلقائي والصوت الفوري Live"
          >
            <Radio className="h-3 w-3 text-gold-500" />
            <span>
              {voiceMode === "live"
                ? "وضع الصوت الفوري (Live API)"
                : "الاستماع التلقائي الذكي (VAD)"}
            </span>
          </button>

          {isActive && isWakeLocked && (
            <span className="inline-flex items-center gap-1 text-emeraldBrand-600 dark:text-emeraldBrand-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emeraldBrand-500" />
              الشاشة نشطة
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
