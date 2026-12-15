"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  HelpCircle,
  Lightbulb,
  Volume2,
  X,
} from "lucide-react";
import {
  formatArabicDisplay,
  normalizeArabicWord,
  tokenizeArabicMessage,
} from "@/lib/arabic";
import type { ChatMessage } from "@/types/rafeeqi";

interface MessageBubbleProps {
  message: ChatMessage;
  tashkeelEnabled: boolean;
  savedWordKeys: Set<string>;
  vocabAttempts: Record<string, number>;
  isSpeakingThis?: boolean;
  onAskWordMeaning: (wordWithTashkeel: string, contextSentence: string) => void;
  onSaveWord: (payload: {
    word: string;
    explanation: string;
    contextSentence: string;
  }) => void;
  onSpeakText: (text: string, messageId?: string) => void;
}

interface SelectedWordState {
  wordWithTashkeel: string;
  wordPlain: string;
  index: number;
}

export function MessageBubble({
  message,
  tashkeelEnabled,
  savedWordKeys,
  vocabAttempts,
  isSpeakingThis = false,
  onAskWordMeaning,
  onSaveWord,
  onSpeakText,
}: MessageBubbleProps) {
  const isAssistant = message.role === "assistant";
  const [selectedWord, setSelectedWord] = useState<SelectedWordState | null>(
    null
  );
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedWord) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setSelectedWord(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [selectedWord]);

  if (!isAssistant) {
    return (
      <div className="flex justify-start animate-fade-up">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-emeraldBrand-700 text-sand-50 px-4 py-3 shadow-card">
          <p className="arabic-prose text-[16.5px] sm:text-[17px] whitespace-pre-wrap">
            {formatArabicDisplay(message.content, tashkeelEnabled)}
          </p>
          <div className="mt-1 flex items-center justify-end gap-2 text-[11px] text-emeraldBrand-100/80">
            {message.source === "voice" && <span>صوتي</span>}
            {message.source === "word-lookup" && <span>استفسار عن كلمة</span>}
            <span>{formatTimeArabic(message.createdAt)}</span>
          </div>
        </div>
      </div>
    );
  }

  const tokens = tokenizeArabicMessage(message.content);
  const definedWordPlain = message.definedWord
    ? normalizeArabicWord(message.definedWord)
    : "";
  const isDefinedWordSaved = definedWordPlain
    ? savedWordKeys.has(definedWordPlain)
    : false;

  const selectedAttemptCount = selectedWord
    ? vocabAttempts[selectedWord.wordPlain] || 0
    : 0;
  const isSelectedSaved = selectedWord
    ? savedWordKeys.has(selectedWord.wordPlain)
    : false;

  return (
    <div className="flex justify-end animate-fade-up">
      <div className="relative max-w-[92%] sm:max-w-[82%] rounded-2xl rounded-tl-sm border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E] px-4 sm:px-5 py-3.5 shadow-card">
        {/* Assistant header strip */}
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-emeraldBrand-700 dark:text-gold-400">
              رفيقي
            </span>
            {message.definitionAttemptUsed && (
              <span className="rounded-full bg-gold-100 dark:bg-gold-600/20 px-2 py-0.5 text-[11px] font-medium text-gold-600 dark:text-gold-200">
                {message.definitionAttemptUsed === 1 && "شرح بالمرادف والسياق (١/٣)"}
                {message.definitionAttemptUsed === 2 && "تبسيط عربي يومي (٢/٣)"}
                {message.definitionAttemptUsed === 3 && "تلميح أخير (٣/٣)"}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSpeakText(message.content, message.id)}
            aria-label="الاستماع إلى رد رفيقي"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
              isSpeakingThis
                ? "bg-emeraldBrand-700 text-sand-50"
                : "bg-sand-100 dark:bg-emeraldBrand-900/60 text-ink-700 dark:text-sand-200 hover:bg-sand-200 dark:hover:bg-emeraldBrand-800"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{isSpeakingThis ? "يقرأ..." : "استمع"}</span>
          </button>
        </div>

        {/* Tappable Arabic Words */}
        <p className="arabic-prose text-[18px] sm:text-[19px] text-ink-900 dark:text-sand-50 whitespace-pre-wrap">
          {tokens.map((token, idx) => {
            if (!token.isArabicWord) {
              return <React.Fragment key={idx}>{token.text}</React.Fragment>;
            }

            const isSelected = selectedWord?.index === idx;
            const isSaved = savedWordKeys.has(token.plain);
            const displayWord = formatArabicDisplay(token.text, tashkeelEnabled);

            return (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  setSelectedWord(
                    isSelected
                      ? null
                      : {
                          wordWithTashkeel: token.text,
                          wordPlain: token.plain,
                          index: idx,
                        }
                  )
                }
                className={`inline rounded-md px-0.5 transition-colors focus:outline-none ${
                  isSelected
                    ? "bg-gold-200/80 dark:bg-gold-500/30 text-emeraldBrand-900 dark:text-gold-100"
                    : isSaved
                    ? "underline decoration-gold-400/80 decoration-dotted underline-offset-[6px] hover:bg-gold-100/70 dark:hover:bg-gold-500/20"
                    : "hover:bg-sand-100 dark:hover:bg-emeraldBrand-900/70 active:bg-gold-100"
                }`}
              >
                {displayWord}
              </button>
            );
          })}
        </p>

        {/* Tap-to-Inspect Word Action Popover */}
        {selectedWord && (
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="خيارات الكلمة المحددة"
            className="mt-3 rounded-xl border border-gold-400/40 bg-sand-50 dark:bg-[#101A17] p-3 shadow-soft animate-fade-up"
          >
            <div className="flex items-center justify-between gap-2 border-b border-sand-200 dark:border-emeraldBrand-800 pb-2">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-emeraldBrand-700 dark:text-gold-400">
                  {selectedWord.wordWithTashkeel}
                </span>
                {selectedAttemptCount > 0 && (
                  <span className="text-[11px] text-ink-500 dark:text-sand-400">
                    (سألت عنها {selectedAttemptCount} {selectedAttemptCount === 1 ? "مرة" : "مرات"})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedWord(null)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedWord.wordWithTashkeel;
                  setSelectedWord(null);
                  onAskWordMeaning(target, message.content);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emeraldBrand-700 px-3 py-1.5 text-xs font-semibold text-sand-50 hover:bg-emeraldBrand-600 transition-colors"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>
                  {selectedAttemptCount === 0
                    ? "ما معنى هذه الكلمة؟"
                    : selectedAttemptCount === 1
                    ? "اشرحها بشكل أبسط بالعربية"
                    : "ما زلت لم أفهمها"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSaveWord({
                    word: selectedWord.wordWithTashkeel,
                    explanation:
                      message.definedWord &&
                      normalizeArabicWord(message.definedWord) ===
                        selectedWord.wordPlain &&
                      message.definitionSummary
                        ? message.definitionSummary
                        : "كلمة محفوظة من المحادثة — اضغط «ما معنى هذه الكلمة؟» لشرحها.",
                    contextSentence: message.content,
                  });
                  setSelectedWord(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelectedSaved
                    ? "border-emeraldBrand-500/40 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/50 text-emeraldBrand-700 dark:text-emeraldBrand-200"
                    : "border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#182622] text-ink-900 dark:text-sand-100 hover:border-gold-400"
                }`}
              >
                {isSelectedSaved ? (
                  <BookmarkCheck className="h-3.5 w-3.5 text-emeraldBrand-600 dark:text-gold-400" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5 text-gold-500" />
                )}
                <span>{isSelectedSaved ? "محفوظة في الدفتر" : "حفظ في الدفتر"}</span>
              </button>

              <button
                type="button"
                onClick={() => onSpeakText(selectedWord.wordWithTashkeel)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#182622] px-2.5 py-1.5 text-xs font-medium text-ink-700 dark:text-sand-200 hover:border-gold-400 transition-colors"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>نطق الكلمة</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick-Save Banner when Rafeeqi just explained a word */}
        {message.definedWord && message.definitionSummary && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-400/35 bg-gold-100/50 dark:bg-gold-600/10 px-3 py-2">
            <div className="text-xs text-ink-700 dark:text-sand-200">
              <span className="font-bold text-emeraldBrand-700 dark:text-gold-400">
                {formatArabicDisplay(message.definedWord, tashkeelEnabled)}:
              </span>{" "}
              <span>
                {formatArabicDisplay(message.definitionSummary, tashkeelEnabled)}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onSaveWord({
                  word: message.definedWord!,
                  explanation: message.definitionSummary!,
                  contextSentence: message.content,
                })
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emeraldBrand-700 px-2.5 py-1 text-xs font-semibold text-sand-50 hover:bg-emeraldBrand-600 transition-colors"
            >
              {isDefinedWordSaved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span>تم الحفظ</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>حفظ في الدفتر</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Gentle Caring Phrasing Tip (when helpful) */}
        {message.gentleTip && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-sand-100/80 dark:bg-emeraldBrand-900/40 px-3 py-2 text-xs text-ink-700 dark:text-sand-200">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-500" />
            <p className="leading-relaxed">
              {formatArabicDisplay(message.gentleTip, tashkeelEnabled)}
            </p>
          </div>
        )}

        {/* Footer subtle hint & timestamp */}
        <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400 dark:text-sand-400/80">
          <span>انقر على أي كلمة للسؤال عن معناها أو حفظها</span>
          <span>{formatTimeArabic(message.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}

function formatTimeArabic(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("ar-SA", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}
