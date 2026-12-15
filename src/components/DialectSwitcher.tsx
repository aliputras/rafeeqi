"use client";

import React from "react";
import { Plus, X } from "lucide-react";
import type { DialectPreset } from "@/types/rafeeqi";

interface DialectSwitcherProps {
  dialects: DialectPreset[];
  activeDialectId: string;
  onSelect: (dialectId: string) => void;
  onOpenAddModal: () => void;
  onRemoveCustomDialect: (dialectId: string) => void;
}

export function DialectSwitcher({
  dialects,
  activeDialectId,
  onSelect,
  onOpenAddModal,
  onRemoveCustomDialect,
}: DialectSwitcherProps) {
  return (
    <div className="border-b border-sand-200 dark:border-emeraldBrand-800 bg-sand-50/90 dark:bg-[#111B18]/90 backdrop-blur-sm">
      <div className="mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar px-3 sm:px-5 py-2">
        <span className="shrink-0 text-xs font-medium text-ink-500 dark:text-sand-400 pl-1">
          اللهجة:
        </span>

        {dialects.map((dialect) => {
          const isActive = dialect.id === activeDialectId;
          return (
            <div
              key={dialect.id}
              className={`group inline-flex shrink-0 items-center rounded-full border transition-all ${
                isActive
                  ? "border-emeraldBrand-700 bg-emeraldBrand-700 text-sand-50 shadow-sm"
                  : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#182622] text-ink-700 dark:text-sand-200 hover:border-gold-400"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(dialect.id)}
                className="px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold focus:outline-none"
                title={dialect.description}
              >
                {dialect.name}
              </button>

              {dialect.isCustom && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveCustomDialect(dialect.id);
                  }}
                  aria-label={`حذف لهجة ${dialect.name}`}
                  className={`ml-1.5 rounded-full p-0.5 transition-colors ${
                    isActive
                      ? "text-sand-200 hover:bg-emeraldBrand-600"
                      : "text-ink-400 hover:bg-sand-200 dark:hover:bg-emeraldBrand-900"
                  }`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}

        {/* Add Custom Dialect (+) Slot */}
        <button
          id="add-dialect-btn"
          type="button"
          onClick={onOpenAddModal}
          aria-label="إضافة لهجة جديدة"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-gold-500/70 bg-gold-100/50 dark:bg-gold-600/15 px-3 py-1.5 text-xs font-semibold text-gold-600 dark:text-gold-200 hover:bg-gold-100 dark:hover:bg-gold-600/25 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>لهجة جديدة</span>
        </button>
      </div>
    </div>
  );
}
