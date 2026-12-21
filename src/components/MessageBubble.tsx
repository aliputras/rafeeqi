"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  HelpCircle,
  Lightbulb,
  Loader2,
  Volume2,
  X,
} from "lucide-react";
import {
  formatArabicDisplay,
  normalizeArabicWord,
  splitBilingualBlocks,
  tokenizeArabicMessage,
} from "@/lib/arabic";
import { PROFICIENCY_TIERS } from "@/lib/proficiency";
import type { ChatMessage, InlineWordDefinition } from "@/types/rafeeqi";

// Client-side dictionary cache so re-tapping any word is instant with zero network latency
const DICTIONARY_CACHE = new Map<string, InlineWordDefinition>();

interface MessageBubbleProps {
  message: ChatMessage;
  dialectName: string;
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
  dialectName,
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
  const [dictEntry, setDictEntry] = useState<InlineWordDefinition | null>(null);
  const [dictLoading, setDictLoading] = useState(false);
  const [dictError, setDictError] = useState<string | null>(null);
  const extensionRef = useRef<HTMLDivElement | null>(null);

  // Close inline extension when tapping outside
  useEffect(() => {
    if (!selectedWord) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        extensionRef.current &&
        !extensionRef.current.contains(event.target as Node)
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

  // Automatically fetch instant inline dictionary translation when a word is tapped
  useEffect(() => {
    if (!selectedWord) {
      setDictEntry(null);
      setDictLoading(false);
      setDictError(null);
      return;
    }

    const cacheKey = `${selectedWord.wordPlain}::${message.dialectId}`;
    const cached = DICTIONARY_CACHE.get(cacheKey);
    if (cached) {
      setDictEntry(cached);
      setDictLoading(false);
      setDictError(null);
      return;
    }

    let cancelled = false;
    setDictEntry(null);
    setDictError(null);
    setDictLoading(true);

    fetch("/api/define", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        word: selectedWord.wordWithTashkeel,
        contextSentence: message.content,
        dialectName,
      }),
    })
      .then(async (res) => {
        const data = (await res.json()) as InlineWordDefinition & {
          error?: string;
        };
        if (!res.ok || data.error) {
          throw new Error(data.error || "Lookup failed");
        }
        DICTIONARY_CACHE.set(cacheKey, data);
        if (!cancelled) {
          setDictEntry(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDictError("Could not load instant translation right now.");
        }
      })
      .finally(() => {
        if (!cancelled) setDictLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedWord, message.content, message.dialectId, dialectName]);

  if (!isAssistant) {
    return (
      <div className="flex justify-start animate-fade-up">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-emeraldBrand-700 text-sand-50 px-4 py-3 shadow-card">
          <p
            dir="auto"
            className="arabic-prose text-[16.5px] sm:text-[17px] whitespace-pre-wrap"
          >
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
  const hasArabicTokens = tokens.some((t) => t.isArabicWord);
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

  const tierUpgradeMeta = message.tierUpgradedTo
    ? PROFICIENCY_TIERS[message.tierUpgradedTo]
    : null;

  return (
    <div className="flex justify-end animate-fade-up">
      <div className="relative max-w-[92%] sm:max-w-[82%] flex flex-col">
        {/* Main Bot Message Bubble */}
        <div
          className={`border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] px-4 sm:px-5 py-3.5 shadow-card ${
            selectedWord
              ? "rounded-t-2xl rounded-b-none border-b-0"
              : "rounded-2xl rounded-tl-sm"
          }`}
        >
          {/* Tier Level-Up Celebration Banner (attached to the bubble) */}
          {tierUpgradeMeta && (
            <div
              dir="ltr"
              className="mb-2.5 flex items-center gap-2 rounded-xl border border-emeraldBrand-300/60 bg-gradient-to-r from-[#EBF8F8] to-[#D8F1F1] dark:from-emeraldBrand-900/70 dark:to-emeraldBrand-800/60 px-3 py-2 text-xs font-bold text-emeraldBrand-800 dark:text-emeraldBrand-100"
            >
              <Award className="h-4 w-4 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
              <span>
                Level Up! You reached {tierUpgradeMeta.labelEn} (
                {tierUpgradeMeta.labelAr})
              </span>
            </div>
          )}

          {/* Assistant header strip */}
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold text-emeraldBrand-700 dark:text-emeraldBrand-300">
                رفيقي
              </span>
              {message.definitionAttemptUsed && (
                <span className="rounded-full bg-gold-100 dark:bg-gold-600/20 px-2 py-0.5 text-[11px] font-medium text-gold-600 dark:text-gold-200">
                  {message.definitionAttemptUsed === 1 &&
                    "شرح بالمرادف والسياق (١/٣)"}
                  {message.definitionAttemptUsed === 2 &&
                    "تبسيط عربي يومي (٢/٣)"}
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

          {/* Cleanly aligned Bilingual Blocks (Arabic = RTL right, English = LTR left, compact spacing) */}
          <div className="space-y-1.5">
            {splitBilingualBlocks(message.content).map((block, blockIdx) => {
              const blockTokens = tokenizeArabicMessage(block.text);
              const isRtlBlock = block.dir === "rtl";

              return (
                <p
                  key={blockIdx}
                  dir={block.dir}
                  className={`${
                    isRtlBlock
                      ? "arabic-prose text-right text-[18px] sm:text-[19px]"
                      : "text-left text-[15.5px] sm:text-[16px] leading-relaxed"
                  } text-ink-900 dark:text-sand-50`}
                >
                  {blockTokens.map((token, tokIdx) => {
                    const globalKey = blockIdx * 10000 + tokIdx;
                    if (!token.isArabicWord) {
                      return (
                        <React.Fragment key={globalKey}>
                          {token.text}
                        </React.Fragment>
                      );
                    }

                    const isSelected = selectedWord?.index === globalKey;
                    const isSaved = savedWordKeys.has(token.plain);
                    const displayWord = formatArabicDisplay(
                      token.text,
                      tashkeelEnabled
                    );

                    return (
                      <bdi key={globalKey} dir="rtl">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedWord(
                              isSelected
                                ? null
                                : {
                                    wordWithTashkeel: token.text,
                                    wordPlain: token.plain,
                                    index: globalKey,
                                  }
                            )
                          }
                          className={`inline rounded-md px-0.5 font-arabic transition-colors focus:outline-none ${
                            isSelected
                              ? "bg-emeraldBrand-200/90 dark:bg-emeraldBrand-600/50 text-emeraldBrand-900 dark:text-white"
                              : isSaved
                              ? "underline decoration-emeraldBrand-500/80 decoration-dotted underline-offset-[6px] hover:bg-emeraldBrand-50 dark:hover:bg-emeraldBrand-900/60"
                              : "hover:bg-sand-100 dark:hover:bg-emeraldBrand-900/70 active:bg-emeraldBrand-100"
                          }`}
                        >
                          {displayWord}
                        </button>
                      </bdi>
                    );
                  })}
                </p>
              );
            })}
          </div>

          {/* Quick-Save Banner when Rafeeqi just explained a word in chat */}
          {message.definedWord && message.definitionSummary && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emeraldBrand-300/45 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/35 px-3 py-2">
              <div className="text-xs text-ink-700 dark:text-sand-200">
                <span className="font-bold text-emeraldBrand-700 dark:text-emeraldBrand-200">
                  {formatArabicDisplay(message.definedWord, tashkeelEnabled)}:
                </span>{" "}
                <span>
                  {formatArabicDisplay(
                    message.definitionSummary,
                    tashkeelEnabled
                  )}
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
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
              <p dir="auto" className="leading-relaxed">
                {formatArabicDisplay(message.gentleTip, tashkeelEnabled)}
              </p>
            </div>
          )}

          {/* Footer subtle hint & timestamp */}
          <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400 dark:text-sand-400/80">
            <span>
              {hasArabicTokens
                ? "انقر على أي كلمة عربية للترجمة الفورية أو الشرح"
                : ""}
            </span>
            <span>{formatTimeArabic(message.createdAt)}</span>
          </div>
        </div>

        {/* ================================================================
            INLINE DICTIONARY EXTENSION DIRECTLY BELOW THE BOT BUBBLE
            (No new chat bubble created — keeps «ما معنى هذه الكلمة؟» intact)
        ================================================================ */}
        {selectedWord && (
          <div
            ref={extensionRef}
            role="region"
            aria-label="القاموس الفوري للكلمة المحددة"
            className="rounded-b-2xl border border-t border-emeraldBrand-300/60 dark:border-emeraldBrand-700 bg-sand-50 dark:bg-[#0B2227] px-4 py-3 shadow-soft animate-fade-up"
          >
            {/* Dictionary Header */}
            <div className="flex items-start justify-between gap-2 border-b border-sand-200 dark:border-emeraldBrand-800 pb-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emeraldBrand-600 dark:text-emeraldBrand-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>القاموس</span>
                </span>
                <span className="font-display text-2xl font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                  {dictEntry?.word || selectedWord.wordWithTashkeel}
                </span>
                {dictEntry?.partOfSpeech && (
                  <span className="rounded-full bg-white dark:bg-emeraldBrand-900/70 border border-sand-200 dark:border-emeraldBrand-800 px-2 py-0.5 text-[10px] font-medium text-ink-600 dark:text-sand-300">
                    {dictEntry.partOfSpeech}
                  </span>
                )}
                {dictEntry?.root && (
                  <span className="text-[11px] text-ink-500 dark:text-sand-400">
                    الجذر: {dictEntry.root}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedWord(null)}
                aria-label="إغلاق القاموس"
                className="rounded-lg p-1 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Instant Dictionary Body */}
            <div className="mt-2.5">
              {dictLoading && (
                <div className="flex items-center gap-2 text-xs text-ink-500 dark:text-sand-300 py-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emeraldBrand-600" />
                  <span>Looking up dictionary translation...</span>
                </div>
              )}

              {dictError && !dictLoading && (
                <p dir="ltr" className="text-xs text-red-600 dark:text-red-400">
                  {dictError}
                </p>
              )}

              {dictEntry && !dictLoading && (
                <div className="space-y-1.5">
                  <div
                    dir="ltr"
                    className="flex items-baseline justify-between gap-2"
                  >
                    <p className="text-sm sm:text-[15px] font-bold text-ink-900 dark:text-white">
                      {dictEntry.englishTranslation}
                    </p>
                  </div>
                  {dictEntry.arabicMeaning && (
                    <p className="text-xs leading-relaxed text-ink-700 dark:text-sand-200">
                      <span className="font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300">
                        بالعربية:{" "}
                      </span>
                      {formatArabicDisplay(
                        dictEntry.arabicMeaning,
                        tashkeelEnabled
                      )}
                    </p>
                  )}
                  {dictEntry.usageNote && (
                    <p
                      dir="ltr"
                      className="text-[11px] leading-relaxed text-ink-500 dark:text-sand-300"
                    >
                      {dictEntry.usageNote}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons (keeps «ما معنى هذه الكلمة؟» 3-step feature intact!) */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sand-200/80 dark:border-emeraldBrand-800/80 pt-2.5">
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
                  const combinedExplanation = dictEntry
                    ? `${dictEntry.englishTranslation}${
                        dictEntry.arabicMeaning
                          ? ` — ${dictEntry.arabicMeaning}`
                          : ""
                      }`
                    : message.definedWord &&
                      normalizeArabicWord(message.definedWord) ===
                        selectedWord.wordPlain &&
                      message.definitionSummary
                    ? message.definitionSummary
                    : "كلمة محفوظة من المحادثة";

                  onSaveWord({
                    word: dictEntry?.word || selectedWord.wordWithTashkeel,
                    explanation: combinedExplanation,
                    contextSentence: message.content,
                  });
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelectedSaved
                    ? "border-emeraldBrand-500/40 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/50 text-emeraldBrand-700 dark:text-emeraldBrand-200"
                    : "border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] text-ink-900 dark:text-sand-100 hover:border-emeraldBrand-500"
                }`}
              >
                {isSelectedSaved ? (
                  <BookmarkCheck className="h-3.5 w-3.5 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                )}
                <span>
                  {isSelectedSaved ? "محفوظة في الدفتر" : "حفظ في الدفتر"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSpeakText(selectedWord.wordWithTashkeel)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] px-2.5 py-1.5 text-xs font-medium text-ink-700 dark:text-sand-200 hover:border-emeraldBrand-500 transition-colors"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>نطق</span>
              </button>
            </div>
          </div>
        )}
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
