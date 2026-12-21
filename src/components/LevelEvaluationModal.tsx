"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import {
  calculateEvaluationPercent,
  EVALUATION_ROUNDS,
  getTierMetadata,
  PROFICIENCY_TIERS,
  TIER_ORDER,
} from "@/lib/proficiency";

interface LevelEvaluationModalProps {
  open: boolean;
  currentPercent: number;
  hasCompletedBefore: boolean;
  onComplete: (newPercent: number) => void;
  onClose?: () => void;
}

type Stage = "intro" | "testing" | "result";

/** Deterministic shuffle per round so English options never line up 1-to-1 with Arabic */
function shuffleWithOffset<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 3 + 1) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure at least one item moved if > 1
  if (arr.length > 1 && arr[0] === items[0]) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export function LevelEvaluationModal({
  open,
  currentPercent,
  hasCompletedBefore,
  onComplete,
  onClose,
}: LevelEvaluationModalProps) {
  const [stage, setStage] = useState<Stage>("intro");
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedArabicId, setSelectedArabicId] = useState<string | null>(null);
  const [selectedEnglishId, setSelectedEnglishId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [missedIds, setMissedIds] = useState<Set<string>>(new Set());
  const [wrongFlash, setWrongFlash] = useState<{
    arabicId: string;
    englishId: string;
  } | null>(null);
  const [roundScores, setRoundScores] = useState<number[]>([0, 0, 0, 0]);
  const [finalPercent, setFinalPercent] = useState<number>(currentPercent);

  const currentRound = EVALUATION_ROUNDS[roundIdx];

  const shuffledEnglish = useMemo(
    () => shuffleWithOffset(currentRound.pairs, roundIdx + 2),
    [currentRound, roundIdx]
  );

  if (!open) return null;

  const resetTest = () => {
    setRoundIdx(0);
    setSelectedArabicId(null);
    setSelectedEnglishId(null);
    setMatchedIds(new Set());
    setMissedIds(new Set());
    setWrongFlash(null);
    setRoundScores([0, 0, 0, 0]);
    setStage("testing");
  };

  const finishEvaluation = (scores: number[]) => {
    const computed = calculateEvaluationPercent(scores);
    setFinalPercent(computed);
    setStage("result");
  };

  const evaluatePair = (arabicId: string, englishId: string) => {
    if (arabicId === englishId) {
      const nextMatched = new Set(matchedIds);
      nextMatched.add(arabicId);
      setMatchedIds(nextMatched);
      setSelectedArabicId(null);
      setSelectedEnglishId(null);

      // Award first-try point if user hadn't missed this word earlier in the round
      const nextScores = [...roundScores];
      if (!missedIds.has(arabicId)) {
        nextScores[roundIdx] = (nextScores[roundIdx] || 0) + 1;
        setRoundScores(nextScores);
      }

      // Advance to next round once all 4 pairs in current round are matched
      if (nextMatched.size === currentRound.pairs.length) {
        setTimeout(() => {
          if (roundIdx + 1 < EVALUATION_ROUNDS.length) {
            setRoundIdx(roundIdx + 1);
            setMatchedIds(new Set());
            setMissedIds(new Set());
            setSelectedArabicId(null);
            setSelectedEnglishId(null);
          } else {
            finishEvaluation(nextScores);
          }
        }, 420);
      }
    } else {
      // Mark mismatch briefly and record that this word had a miss
      const nextMissed = new Set(missedIds);
      nextMissed.add(arabicId);
      setMissedIds(nextMissed);
      setWrongFlash({ arabicId, englishId });
      setTimeout(() => {
        setWrongFlash(null);
        setSelectedArabicId(null);
        setSelectedEnglishId(null);
      }, 480);
    }
  };

  const handleSelectArabic = (id: string) => {
    if (matchedIds.has(id) || wrongFlash) return;
    if (selectedEnglishId) {
      evaluatePair(id, selectedEnglishId);
    } else {
      setSelectedArabicId(selectedArabicId === id ? null : id);
    }
  };

  const handleSelectEnglish = (id: string) => {
    if (matchedIds.has(id) || wrongFlash) return;
    if (selectedArabicId) {
      evaluatePair(selectedArabicId, id);
    } else {
      setSelectedEnglishId(selectedEnglishId === id ? null : id);
    }
  };

  const activeTierMeta = getTierMetadata(
    stage === "result" ? finalPercent : currentPercent
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-eval-title"
    >
      <div
        dir="ltr"
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto thin-scrollbar rounded-t-3xl sm:rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D272D] p-5 pb-safe shadow-2xl animate-fade-up text-left"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 pb-3">
          <div className="flex items-center gap-3">
            <img
              src="/icons/rafeeqi-logo.png"
              alt="Rafeeqi"
              className="h-10 w-10 rounded-xl shadow-sm ring-1 ring-emeraldBrand-300/50"
            />
            <div>
              <h2
                id="level-eval-title"
                className="text-base font-bold text-ink-900 dark:text-sand-50"
              >
                Arabic Level Check · تقييم مستواك
              </h2>
              <p className="text-xs text-ink-500 dark:text-sand-300">
                Match Arabic words with their meanings to personalize Rafeeqi
              </p>
            </div>
          </div>

          {hasCompletedBefore && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* STAGE 1: INTRO */}
        {stage === "intro" && (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-ink-700 dark:text-sand-200">
              Let&apos;s quickly measure your Arabic comfort level with a short{" "}
              <strong>4-round word matching test</strong> that gets gradually
              harder. Rafeeqi adapts its Arabic-to-English ratio smoothly by
              percentage as you improve:
            </p>

            {/* 4-Tier Visual Overview */}
            <div className="grid grid-cols-2 gap-2">
              {TIER_ORDER.map((tid) => {
                const t = PROFICIENCY_TIERS[tid];
                const isCurrent =
                  hasCompletedBefore && activeTierMeta.id === tid;
                return (
                  <div
                    key={tid}
                    className={`rounded-xl border p-2.5 ${
                      isCurrent
                        ? "border-emeraldBrand-600 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/50"
                        : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                        {t.labelEn} · {t.labelAr}
                      </span>
                      <span className="rounded-full bg-sand-100 dark:bg-emeraldBrand-900 px-2 py-0.5 text-[10px] font-mono font-semibold text-ink-600 dark:text-sand-300">
                        {t.minPercent}–{t.maxPercent}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasCompletedBefore && (
              <div className="rounded-xl border border-emeraldBrand-300/50 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/35 px-3.5 py-2.5 text-xs text-ink-700 dark:text-sand-200">
                Current progress:{" "}
                <strong className="text-emeraldBrand-800 dark:text-emeraldBrand-200">
                  {activeTierMeta.labelEn} ({currentPercent}%)
                </strong>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                id="start-level-test-btn"
                type="button"
                onClick={resetTest}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emeraldBrand-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emeraldBrand-700 transition-colors active:scale-[0.99]"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {hasCompletedBefore
                    ? "Retake Word-Matching Test"
                    : "Start Word-Matching Test (45 sec)"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onComplete(0)}
                className="w-full rounded-xl border border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] py-2.5 text-xs font-semibold text-ink-700 dark:text-sand-200 hover:border-emeraldBrand-500 transition-colors"
              >
                I&apos;m brand new to Arabic — start at 0% (English-first)
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: PROGRESSIVE MATCHING ROUNDS */}
        {stage === "testing" && (
          <div className="mt-4 space-y-4">
            {/* Round progress bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                  {currentRound.title}
                </span>
                <span className="rounded-full bg-emeraldBrand-100 dark:bg-emeraldBrand-900 px-2.5 py-0.5 text-[11px] font-semibold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                  {currentRound.difficultyLabel}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-emeraldBrand-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#80CCCC] to-[#267F8D] transition-all duration-300"
                  style={{
                    width: `${
                      ((roundIdx + matchedIds.size / currentRound.pairs.length) /
                        EVALUATION_ROUNDS.length) *
                      100
                    }%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-ink-500 dark:text-sand-300">
                Tap an Arabic word, then tap its matching English translation.
              </p>
            </div>

            {/* Two-column matching grid */}
            <div className="grid grid-cols-2 gap-3">
              {/* Left column: Shuffled English translations */}
              <div className="space-y-2.5">
                {shuffledEnglish.map((pair) => {
                  const isMatched = matchedIds.has(pair.id);
                  const isSelected = selectedEnglishId === pair.id;
                  const isWrong = wrongFlash?.englishId === pair.id;

                  return (
                    <button
                      key={`en-${pair.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleSelectEnglish(pair.id)}
                      className={`flex min-h-[54px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs sm:text-sm font-semibold transition-all ${
                        isMatched
                          ? "border-emeraldBrand-500/40 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/40 text-emeraldBrand-700 dark:text-emeraldBrand-200 opacity-65"
                          : isWrong
                          ? "border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                          : isSelected
                          ? "border-emeraldBrand-600 bg-emeraldBrand-600 text-white shadow-sm"
                          : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] text-ink-900 dark:text-sand-50 hover:border-emeraldBrand-500"
                      }`}
                    >
                      <span>{pair.english}</span>
                      {isMatched && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right column: Arabic words with full Tashkeel */}
              <div className="space-y-2.5" dir="rtl">
                {currentRound.pairs.map((pair) => {
                  const isMatched = matchedIds.has(pair.id);
                  const isSelected = selectedArabicId === pair.id;
                  const isWrong = wrongFlash?.arabicId === pair.id;

                  return (
                    <button
                      key={`ar-${pair.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleSelectArabic(pair.id)}
                      className={`flex min-h-[54px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-right font-display text-xl sm:text-2xl font-bold transition-all ${
                        isMatched
                          ? "border-emeraldBrand-500/40 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/40 text-emeraldBrand-700 dark:text-emeraldBrand-200 opacity-65"
                          : isWrong
                          ? "border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                          : isSelected
                          ? "border-emeraldBrand-600 bg-emeraldBrand-600 text-white shadow-sm"
                          : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] text-ink-900 dark:text-sand-50 hover:border-emeraldBrand-500"
                      }`}
                    >
                      <span>{pair.arabic}</span>
                      {isMatched && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Escape hatch so beginners never feel stuck on harder rounds */}
            <div className="flex items-center justify-between pt-2 border-t border-sand-200 dark:border-emeraldBrand-800">
              <span className="text-xs text-ink-500 dark:text-sand-400">
                Round {roundIdx + 1} of {EVALUATION_ROUNDS.length}
              </span>
              <button
                type="button"
                onClick={() => finishEvaluation(roundScores)}
                className="text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300 hover:underline"
              >
                These are too hard — finish &amp; calculate my level →
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: RESULT & TIER PLACEMENT */}
        {stage === "result" && (
          <div className="mt-4 space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#63B2B6] to-[#267F8D] text-white shadow-md">
              <Award className="h-7 w-7" />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emeraldBrand-700 dark:text-emeraldBrand-300">
                Your Starting Level
              </p>
              <h3 className="mt-1 text-2xl font-extrabold text-ink-900 dark:text-sand-50">
                {activeTierMeta.labelEn} · {activeTierMeta.labelAr}
              </h3>
              <p className="mt-1 text-3xl font-black text-emeraldBrand-600 dark:text-emeraldBrand-300">
                {finalPercent}%
              </p>
            </div>

            {/* Visual percentage meter */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] p-3.5 text-left">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-emeraldBrand-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#80CCCC] to-[#267F8D]"
                  style={{ width: `${Math.max(4, finalPercent)}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-medium text-ink-400 dark:text-sand-400">
                <span>0% Beginner</span>
                <span>50% Interm.</span>
                <span>70% Fluent</span>
                <span>99% Expert</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-700 dark:text-sand-200">
                {activeTierMeta.summary}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={resetTest}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sand-300 dark:border-emeraldBrand-800 bg-white dark:bg-[#12333A] px-4 py-3 text-xs font-semibold text-ink-700 dark:text-sand-200 hover:border-emeraldBrand-500"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
              <button
                id="confirm-level-btn"
                type="button"
                onClick={() => onComplete(finalPercent)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emeraldBrand-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emeraldBrand-700 transition-colors"
              >
                <span>Start Chatting with رفيقي</span>
                <ArrowLeft className="h-4 w-4 rotate-180" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
