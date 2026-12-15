"use client";

import React, { useState } from "react";
import { Globe2, Plus, X } from "lucide-react";
import {
  buildCustomDialect,
  CUSTOM_DIALECT_SUGGESTIONS,
} from "@/lib/dialects";
import type { DialectPreset } from "@/types/rafeeqi";

interface AddDialectModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (dialect: DialectPreset) => void;
}

export function AddDialectModal({
  open,
  onClose,
  onSave,
}: AddDialectModalProps) {
  const [name, setName] = useState("");
  const [englishName, setEnglishName] = useState("");
  const [notes, setNotes] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const dialect = buildCustomDialect({
      name,
      englishName,
      notes,
    });
    onSave(dialect);
    setName("");
    setEnglishName("");
    setNotes("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-dialect-title"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#131F1C] p-5 pb-safe shadow-2xl animate-fade-up">
        <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emeraldBrand-700 text-gold-200">
              <Globe2 className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="add-dialect-title"
                className="text-base font-bold text-ink-900 dark:text-sand-50"
              >
                إضافة لهجة جديدة
              </h2>
              <p className="text-xs text-ink-500 dark:text-sand-400">
                تُحفظ تلقائياً في ملفك وتظهر دائماً في شريط اللهجات
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick suggestions */}
        <div className="mt-4">
          <p className="text-xs font-medium text-ink-500 dark:text-sand-400 mb-2">
            اختيارات سريعة شائعة:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CUSTOM_DIALECT_SUGGESTIONS.map((s) => (
              <button
                key={s.englishName}
                type="button"
                onClick={() => {
                  setName(s.name);
                  setEnglishName(s.englishName);
                  setNotes(s.description);
                }}
                className="rounded-full border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#1A2A25] px-3 py-1 text-xs font-medium text-ink-700 dark:text-sand-200 hover:border-gold-400 transition-colors"
              >
                + {s.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="custom-dialect-name"
              className="block text-xs font-semibold text-ink-700 dark:text-sand-200 mb-1"
            >
              اسم اللهجة (بالعربية) *
            </label>
            <input
              id="custom-dialect-name"
              type="text"
              required
              dir="rtl"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: المغربية الدارجة، العراقية، الحجازية..."
              className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#192823] px-3.5 py-2.5 text-sm text-ink-900 dark:text-sand-50 focus:border-emeraldBrand-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="custom-dialect-notes"
              className="block text-xs font-semibold text-ink-700 dark:text-sand-200 mb-1"
            >
              توجيهات إضافية لرفيقي (اختياري)
            </label>
            <textarea
              id="custom-dialect-notes"
              rows={2}
              dir="rtl"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: لهجة أهل جدة، أو لهجة بغدادية بسيطة وواضحة..."
              className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#192823] px-3.5 py-2 text-sm text-ink-900 dark:text-sand-50 focus:border-emeraldBrand-600 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-ink-600 dark:text-sand-300 hover:bg-sand-200/60 dark:hover:bg-emeraldBrand-900"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emeraldBrand-700 px-5 py-2 text-sm font-semibold text-sand-50 hover:bg-emeraldBrand-600 disabled:opacity-40 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>حفظ اللهجة وتفعيلها</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
