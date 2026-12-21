"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  Keyboard,
  ListChecks,
  Sparkles,
  X,
} from "lucide-react";
import { formatArabicDisplay, normalizeArabicWord } from "@/lib/arabic";
import {
  buildDailyExercises,
  type ChoiceExerciseItem,
  type ExerciseItem,
  type ExerciseType,
  type MatchExerciseItem,
} from "@/lib/exercises";
import type { ProficiencyTier } from "@/types/rafeeqi";

interface DailyExerciseModalProps {
  open: boolean;
  tier: ProficiencyTier;
  tashkeelEnabled: boolean;
  filterType?: ExerciseType;
  onComplete: (score: number, total: number) => void;
  onDismiss: () => void;
}

function shufflePairs<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 5 + seed * 3 + 1) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr[0] === items[0]) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export function DailyExerciseModal({
  open,
  tier,
  tashkeelEnabled,
  filterType,
  onComplete,
  onDismiss,
}: DailyExerciseModalProps) {
  const exercises = useMemo<ExerciseItem[]>(
    () => buildDailyExercises(tier, filterType),
    [tier, filterType]
  );

  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Match exercise state
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [hadMissInMatch, setHadMissInMatch] = useState(false);
  const [wrongMatchFlash, setWrongMatchFlash] = useState<{
    left: string;
    right: string;
  } | null>(null);

  // Choice / Typing exercise state
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typingMode, setTypingMode] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [choiceEvaluated, setChoiceEvaluated] = useState<{
    correct: boolean;
    submitted: string;
  } | null>(null);

  const current = exercises[idx];

  const shuffledRight = useMemo(() => {
    if (!current || (current.type !== "match-translation" && current.type !== "match-definition")) {
      return [];
    }
    return shufflePairs(current.pairs, idx + 3);
  }, [current, idx]);

  if (!open || !current) return null;

  const resetForNext = () => {
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds(new Set());
    setHadMissInMatch(false);
    setWrongMatchFlash(null);
    setSelectedOption(null);
    setTypingMode(false);
    setTypedAnswer("");
    setChoiceEvaluated(null);
  };

  const advance = (earnedPoint: boolean) => {
    const nextScore = earnedPoint ? score + 1 : score;
    setScore(nextScore);
    if (idx + 1 < exercises.length) {
      setIdx(idx + 1);
      resetForNext();
    } else {
      setFinished(true);
    }
  };

  const handleClose = () => {
    setIdx(0);
    setScore(0);
    setFinished(false);
    resetForNext();
    onDismiss();
  };

  const handleFinishConfirm = () => {
    const finalScore = score;
    const total = exercises.length;
    setIdx(0);
    setScore(0);
    setFinished(false);
    resetForNext();
    onComplete(finalScore, total);
  };

  const matchItem: MatchExerciseItem | null =
    current.type === "match-translation" || current.type === "match-definition"
      ? current
      : null;
  const choiceItem: ChoiceExerciseItem | null = matchItem
    ? null
    : (current as ChoiceExerciseItem);

  const evaluateMatch = (
    leftId: string,
    rightId: string,
    item: MatchExerciseItem
  ) => {
    if (leftId === rightId) {
      const next = new Set(matchedIds);
      next.add(leftId);
      setMatchedIds(next);
      setSelectedLeft(null);
      setSelectedRight(null);

      if (next.size === item.pairs.length) {
        setTimeout(() => advance(!hadMissInMatch), 420);
      }
    } else {
      setHadMissInMatch(true);
      setWrongMatchFlash({ left: leftId, right: rightId });
      setTimeout(() => {
        setWrongMatchFlash(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 450);
    }
  };

  const evaluateChoice = (submitted: string, item: ChoiceExerciseItem) => {
    if (choiceEvaluated) return;
    const isCorrect =
      normalizeArabicWord(submitted) === normalizeArabicWord(item.correctAnswer);
    setSelectedOption(submitted);
    setChoiceEvaluated({ correct: isCorrect, submitted });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-exercise-title"
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto thin-scrollbar rounded-t-3xl sm:rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D272D] p-5 pb-safe shadow-2xl animate-fade-up">
        {/* Header with prominent X skip button */}
        <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emeraldBrand-600 text-white shadow-sm">
              <Dumbbell className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="daily-exercise-title"
                className="text-base font-bold text-ink-900 dark:text-sand-50"
              >
                التمرين اليومي · Daily Exercise
              </h2>
              <p className="text-[11px] text-ink-500 dark:text-sand-300">
                اختياري — يمكنك إغلاقه في أي وقت بالضغط على X
              </p>
            </div>
          </div>

          <button
            id="skip-exercise-x-btn"
            type="button"
            onClick={handleClose}
            aria-label="تخطي التمرين وإغلاق"
            className="rounded-xl p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900 transition-colors"
            title="Skip / Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {finished ? (
          <div className="mt-5 space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#63B2B6] to-[#267F8D] text-white shadow-md">
              <Sparkles className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-ink-900 dark:text-sand-50">
                أَحْسَنْتَ! · Great Work!
              </h3>
              <p className="mt-1 text-sm text-ink-600 dark:text-sand-200">
                Score:{" "}
                <strong className="font-mono text-emeraldBrand-700 dark:text-emeraldBrand-300">
                  {score} / {exercises.length}
                </strong>
              </p>
              <p className="mt-1 text-xs text-ink-500 dark:text-sand-300">
                Daily practice gradually boosts your Arabic mastery percentage.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFinishConfirm}
              className="w-full rounded-xl bg-emeraldBrand-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emeraldBrand-700 transition-colors"
            >
              العودة للمحادثة · Back to Chat
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Progress bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                  {current.titleAr}
                </span>
                <span className="font-mono text-ink-500 dark:text-sand-300">
                  {idx + 1} / {exercises.length}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-emeraldBrand-900">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#80CCCC] to-[#267F8D] transition-all duration-300"
                  style={{ width: `${((idx + 1) / exercises.length) * 100}%` }}
                />
              </div>
            </div>

            {/* MATCH TRANSLATION / MATCH DEFINITION */}
            {matchItem ? (
              <div className="space-y-3">
                <p
                  dir="ltr"
                  className="text-xs text-ink-500 dark:text-sand-300 text-left"
                >
                  {matchItem.titleEn} — tap a word and its matching meaning.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Arabic words column */}
                  <div className="space-y-2">
                    {matchItem.pairs.map((p) => {
                      const isMatched = matchedIds.has(p.id);
                      const isSel = selectedLeft === p.id;
                      const isWrong = wrongMatchFlash?.left === p.id;
                      return (
                        <button
                          key={`l-${p.id}`}
                          type="button"
                          disabled={isMatched}
                          onClick={() => {
                            if (selectedRight) {
                              evaluateMatch(p.id, selectedRight, matchItem);
                            } else {
                              setSelectedLeft(isSel ? null : p.id);
                            }
                          }}
                          className={`flex min-h-[54px] w-full items-center justify-between rounded-xl border px-3 py-2 text-right font-display text-xl font-bold transition-all ${
                            isMatched
                              ? "border-emeraldBrand-500/40 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/40 text-emeraldBrand-700 dark:text-emeraldBrand-200 opacity-65"
                              : isWrong
                              ? "border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700"
                              : isSel
                              ? "border-emeraldBrand-600 bg-emeraldBrand-600 text-white"
                              : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] text-ink-900 dark:text-sand-50 hover:border-emeraldBrand-500"
                          }`}
                        >
                          <span>
                            {formatArabicDisplay(p.left, tashkeelEnabled)}
                          </span>
                          {isMatched && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Shuffled translations / Arabic definitions column */}
                  <div className="space-y-2">
                    {shuffledRight.map((p) => {
                      const isMatched = matchedIds.has(p.id);
                      const isSel = selectedRight === p.id;
                      const isWrong = wrongMatchFlash?.right === p.id;
                      const isDef = matchItem.type === "match-definition";
                      return (
                        <button
                          key={`r-${p.id}`}
                          type="button"
                          disabled={isMatched}
                          dir={isDef ? "rtl" : "ltr"}
                          onClick={() => {
                            if (selectedLeft) {
                              evaluateMatch(selectedLeft, p.id, matchItem);
                            } else {
                              setSelectedRight(isSel ? null : p.id);
                            }
                          }}
                          className={`flex min-h-[54px] w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold leading-snug transition-all ${
                            isDef ? "text-right" : "text-left"
                          } ${
                            isMatched
                              ? "border-emeraldBrand-500/40 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/40 text-emeraldBrand-700 dark:text-emeraldBrand-200 opacity-65"
                              : isWrong
                              ? "border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700"
                              : isSel
                              ? "border-emeraldBrand-600 bg-emeraldBrand-600 text-white"
                              : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] text-ink-900 dark:text-sand-50 hover:border-emeraldBrand-500"
                          }`}
                        >
                          <span>
                            {isDef
                              ? formatArabicDisplay(p.right, tashkeelEnabled)
                              : p.right}
                          </span>
                          {isMatched && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : choiceItem ? (
              /* FILL BLANK / SYNONYM-ANTONYM / DEFINITION-TO-WORD */
              <div className="space-y-3.5">
                <div className="rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] p-4 space-y-1.5">
                  <p className="arabic-prose text-lg sm:text-xl font-bold text-ink-900 dark:text-sand-50">
                    {formatArabicDisplay(choiceItem.promptAr, tashkeelEnabled)}
                  </p>
                  {choiceItem.promptEn && (
                    <p
                      dir="ltr"
                      className="text-left text-xs text-ink-500 dark:text-sand-300"
                    >
                      {choiceItem.promptEn}
                    </p>
                  )}
                </div>

                {/* Toggle between Multiple Choice & Write-in for Definition->Word */}
                {choiceItem.allowTyping && !choiceEvaluated && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setTypingMode((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emeraldBrand-300/60 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/50 px-3 py-1 text-[11px] font-semibold text-emeraldBrand-800 dark:text-emeraldBrand-200"
                    >
                      {typingMode ? (
                        <>
                          <ListChecks className="h-3.5 w-3.5" />
                          <span>التبديل للاختيارات · Switch to Choices</span>
                        </>
                      ) : (
                        <>
                          <Keyboard className="h-3.5 w-3.5" />
                          <span>اكتب الكلمة بنفسك · Write the Word</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {typingMode ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!typedAnswer.trim()) return;
                      evaluateChoice(typedAnswer.trim(), choiceItem);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      dir="rtl"
                      value={typedAnswer}
                      disabled={Boolean(choiceEvaluated)}
                      onChange={(e) => setTypedAnswer(e.target.value)}
                      placeholder="اكتب الكلمة العربية هنا..."
                      className="h-11 flex-1 rounded-xl border border-sand-300 dark:border-emeraldBrand-700 bg-white dark:bg-[#12333A] px-3.5 text-base font-semibold focus:border-emeraldBrand-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={Boolean(choiceEvaluated) || !typedAnswer.trim()}
                      className="h-11 rounded-xl bg-emeraldBrand-600 px-4 text-xs font-bold text-white hover:bg-emeraldBrand-700 disabled:opacity-40"
                    >
                      تحقق
                    </button>
                  </form>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {choiceItem.options.map((opt) => {
                      const isCorrectOpt =
                        normalizeArabicWord(opt) ===
                        normalizeArabicWord(choiceItem.correctAnswer);
                      const isPicked = selectedOption === opt;

                      let btnStyle =
                        "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] text-ink-900 dark:text-sand-50 hover:border-emeraldBrand-500";
                      if (choiceEvaluated) {
                        if (isCorrectOpt) {
                          btnStyle =
                            "border-emeraldBrand-600 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/60 text-emeraldBrand-800 dark:text-emeraldBrand-100 ring-1 ring-emeraldBrand-500";
                        } else if (isPicked && !choiceEvaluated.correct) {
                          btnStyle =
                            "border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300";
                        } else {
                          btnStyle += " opacity-55";
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(choiceEvaluated)}
                          onClick={() => evaluateChoice(opt, choiceItem)}
                          className={`rounded-xl border px-3 py-3 text-center font-display text-xl font-bold transition-all ${btnStyle}`}
                        >
                          {formatArabicDisplay(opt, tashkeelEnabled)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {choiceEvaluated && (
                  <div
                    className={`rounded-xl border p-3 text-xs leading-relaxed ${
                      choiceEvaluated.correct
                        ? "border-emeraldBrand-400/50 bg-emeraldBrand-50/80 dark:bg-emeraldBrand-900/40 text-emeraldBrand-900 dark:text-emeraldBrand-100"
                        : "border-red-300 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 text-red-800 dark:text-red-200"
                    }`}
                  >
                    <p className="font-bold mb-1">
                      {choiceEvaluated.correct
                        ? "إجابة صحيحة! ✓"
                        : `الإجابة الصحيحة: ${formatArabicDisplay(
                            choiceItem.correctAnswer,
                            tashkeelEnabled
                          )}`}
                    </p>
                    <p>
                      {formatArabicDisplay(
                        choiceItem.explanationAr,
                        tashkeelEnabled
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => advance(choiceEvaluated.correct)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-emeraldBrand-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emeraldBrand-600"
                    >
                      <span>
                        {idx + 1 < exercises.length ? "التالي · Next" : "إنهاء · Finish"}
                      </span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
