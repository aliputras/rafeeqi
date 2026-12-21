"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Circle,
  Cloud,
  Compass,
  Dumbbell,
  Globe2,
  HelpCircle,
  Library,
  MessageSquarePlus,
  MessagesSquare,
  Plus,
  Search,
  Settings,
  Smartphone,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { formatArabicDisplay, stripTashkeel } from "@/lib/arabic";
import { EXERCISE_CATEGORIES, type ExerciseType } from "@/lib/exercises";
import { getTierMetadata } from "@/lib/proficiency";
import {
  CONVERSATION_FOCUS_MODES,
  MAKTABAH_SHAMELA_BOOKS,
} from "@/lib/resources";
import type {
  ConversationThread,
  DialectPreset,
  ShamelaBookPlugin,
  UserPreferences,
  VocabularyEntry,
} from "@/types/rafeeqi";

export type MenuTab = "vocab" | "exercises" | "history" | "settings";

interface SidebarPanelProps {
  vocabulary: VocabularyEntry[];
  conversations: ConversationThread[];
  dialects: DialectPreset[];
  activeConversationId: string;
  preferences: UserPreferences;
  isSyncedToCloud: boolean;
  userEmail?: string | null;
  initialTab?: MenuTab;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onToggleMastered: (id: string, mastered: boolean) => void;
  onDeleteVocabulary: (id: string) => void;
  onSpeakWord: (text: string) => void;
  onSelectDialect: (dialectId: string) => void;
  onOpenAddDialectModal: () => void;
  onUpdatePreferences: (partial: Partial<UserPreferences>) => void;
  onOpenAuthModal: () => void;
  onOpenLevelModal: () => void;
  onOpenTutorialModal: () => void;
  onStartExercise: (filterType?: ExerciseType) => void;
  onCloseMobile?: () => void;
}

const VOICE_OPTIONS = [
  { id: "Aoede", label: "أويدي — أنثوي واضح وممتاز للتشكيل (افتراضي)" },
  { id: "Kore", label: "كوري — أنثوي ناعم ومرتب" },
  { id: "Sulafat", label: "سُلافات — أنثوي دافئ وطبيعي" },
  { id: "Leda", label: "ليدا — أنثوي هادئ وسلس" },
  { id: "Zephyr", label: "زفير — أنثوي حيوي وواضح" },
];

export function SidebarPanel({
  vocabulary,
  conversations,
  dialects,
  activeConversationId,
  preferences,
  isSyncedToCloud,
  userEmail,
  initialTab = "vocab",
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onToggleMastered,
  onDeleteVocabulary,
  onSpeakWord,
  onSelectDialect,
  onOpenAddDialectModal,
  onUpdatePreferences,
  onOpenAuthModal,
  onOpenLevelModal,
  onOpenTutorialModal,
  onStartExercise,
  onCloseMobile,
}: SidebarPanelProps) {
  const tierMeta = getTierMetadata(preferences.arabicLevelPercent);
  const [activeTab, setActiveTab] = useState<MenuTab>(initialTab);
  const [search, setSearch] = useState("");
  const [customBookTitle, setCustomBookTitle] = useState("");
  const [customBookAuthor, setCustomBookAuthor] = useState("");

  const filteredVocab = useMemo(() => {
    const q = stripTashkeel(search).trim().toLowerCase();
    if (!q) return vocabulary;
    return vocabulary.filter(
      (item) =>
        item.wordPlain.toLowerCase().includes(q) ||
        stripTashkeel(item.explanation).toLowerCase().includes(q) ||
        item.dialectName.toLowerCase().includes(q)
    );
  }, [search, vocabulary]);

  const allShamelaBooks = useMemo<ShamelaBookPlugin[]>(
    () => [
      ...MAKTABAH_SHAMELA_BOOKS,
      ...(preferences.customShamelaBooks || []),
    ],
    [preferences.customShamelaBooks]
  );

  const toggleShamelaBook = (bookId: string) => {
    const current = new Set(preferences.selectedShamelaBookIds || []);
    if (current.has(bookId)) {
      current.delete(bookId);
    } else {
      current.add(bookId);
    }
    onUpdatePreferences({ selectedShamelaBookIds: Array.from(current) });
  };

  const handleAddCustomShamelaBook = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customBookTitle.trim();
    if (!title) return;
    const newBook: ShamelaBookPlugin = {
      id: `custom-shamela-${Date.now()}`,
      titleAr: title,
      authorAr: customBookAuthor.trim() || "المكتبة الشاملة",
      titleEn: title,
      category: "Custom Shamela Book · كتاب مخصص",
      isCustom: true,
    };
    const nextCustom = [...(preferences.customShamelaBooks || []), newBook];
    const nextSelected = Array.from(
      new Set([...(preferences.selectedShamelaBookIds || []), newBook.id])
    );
    onUpdatePreferences({
      shamelaEnabled: true,
      customShamelaBooks: nextCustom,
      selectedShamelaBookIds: nextSelected,
    });
    setCustomBookTitle("");
    setCustomBookAuthor("");
  };

  const removeCustomShamelaBook = (bookId: string) => {
    onUpdatePreferences({
      customShamelaBooks: (preferences.customShamelaBooks || []).filter(
        (b) => b.id !== bookId
      ),
      selectedShamelaBookIds: (preferences.selectedShamelaBookIds || []).filter(
        (id) => id !== bookId
      ),
    });
  };

  return (
    <aside className="flex h-full w-full flex-col bg-sand-50 dark:bg-[#0B2227] border-l border-sand-200 dark:border-emeraldBrand-800">
      {/* Menu Header */}
      <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 px-4 pt-safe pb-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
            قائمة رفيقي
          </h2>
          <span className="rounded-full bg-emeraldBrand-50 dark:bg-emeraldBrand-900 px-2 py-0.5 text-[11px] font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-200">
            {vocabulary.length} كلمة
          </span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="إغلاق القائمة"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* 4-Tab Navigation: Vocabulary, Exercises, History, Settings */}
      <div className="grid grid-cols-4 gap-1 border-b border-sand-200 dark:border-emeraldBrand-800 bg-sand-100/60 dark:bg-[#081A1E] p-1.5 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("vocab")}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg py-2 transition-colors ${
            activeTab === "vocab"
              ? "bg-white dark:bg-[#14373F] text-emeraldBrand-800 dark:text-emeraldBrand-200 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          <span>المفردات</span>
        </button>

        <button
          id="menu-tab-exercises"
          type="button"
          onClick={() => setActiveTab("exercises")}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg py-2 transition-colors ${
            activeTab === "exercises"
              ? "bg-white dark:bg-[#14373F] text-emeraldBrand-800 dark:text-emeraldBrand-200 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <Dumbbell className="h-3.5 w-3.5" />
          <span>تمارين</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg py-2 transition-colors ${
            activeTab === "history"
              ? "bg-white dark:bg-[#14373F] text-emeraldBrand-800 dark:text-emeraldBrand-200 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <MessagesSquare className="h-3.5 w-3.5" />
          <span>المحادثات</span>
        </button>

        <button
          id="menu-tab-settings"
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg py-2 transition-colors ${
            activeTab === "settings"
              ? "bg-white dark:bg-[#14373F] text-emeraldBrand-800 dark:text-emeraldBrand-200 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>الإعدادات</span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto thin-scrollbar p-3.5">
        {/* ================= TAB 1: VOCABULARY ================= */}
        {activeTab === "vocab" && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-ink-400" />
              <input
                type="text"
                dir="rtl"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث في دفتر المفردات..."
                className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] pr-9 pl-3 py-2 text-xs text-ink-900 dark:text-sand-50 focus:border-emeraldBrand-600 focus:outline-none"
              />
            </div>

            {filteredVocab.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-sand-300 dark:border-emeraldBrand-800 bg-white/60 dark:bg-[#102B31]/50 p-6 text-center">
                <BookMarked className="mx-auto h-8 w-8 text-emeraldBrand-500/80 mb-2" />
                <p className="text-sm font-semibold text-ink-700 dark:text-sand-200">
                  دفتر مفرداتك جاهز
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-500 dark:text-sand-400">
                  انقر على أي كلمة في ردود رفيقي للترجمة الفورية أو حفظها هنا مع
                  التشكيل والسياق.
                </p>
              </div>
            ) : (
              filteredVocab.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    entry.mastered
                      ? "border-emeraldBrand-200 dark:border-emeraldBrand-800/70 bg-emeraldBrand-50/40 dark:bg-emeraldBrand-900/20"
                      : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-display text-xl font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                        {formatArabicDisplay(
                          entry.word,
                          preferences.tashkeelEnabled
                        )}
                      </span>
                      <span className="mr-2 rounded-full bg-sand-100 dark:bg-emeraldBrand-900/70 px-2 py-0.5 text-[10px] font-medium text-ink-500 dark:text-sand-300">
                        {entry.dialectName}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSpeakWord(entry.word)}
                        aria-label="نطق الكلمة"
                        className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-100 dark:hover:bg-emeraldBrand-900"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleMastered(entry.id, !entry.mastered)
                        }
                        aria-label={
                          entry.mastered ? "إلغاء الإتقان" : "تمييز كمتقنة"
                        }
                        className={`rounded-lg p-1.5 transition-colors ${
                          entry.mastered
                            ? "text-emeraldBrand-600 dark:text-emeraldBrand-300"
                            : "text-ink-400 hover:text-emeraldBrand-600"
                        }`}
                      >
                        {entry.mastered ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Circle className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteVocabulary(entry.id)}
                        aria-label="حذف الكلمة"
                        className="rounded-lg p-1.5 text-ink-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p
                    dir="auto"
                    className="mt-1.5 text-xs leading-relaxed text-ink-700 dark:text-sand-200"
                  >
                    {formatArabicDisplay(
                      entry.explanation,
                      preferences.tashkeelEnabled
                    )}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= TAB 2: DAILY EXERCISES ================= */}
        {activeTab === "exercises" && (
          <div className="space-y-3.5">
            <div className="rounded-2xl border border-emeraldBrand-300/60 bg-gradient-to-br from-[#EBF8F8] to-white dark:from-emeraldBrand-900/60 dark:to-[#102B31] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                  التمرين اليومي الشامل · Daily Mix
                </span>
                <span className="rounded-full bg-white dark:bg-emeraldBrand-900 px-2 py-0.5 text-[10px] font-bold text-emeraldBrand-700 dark:text-emeraldBrand-200">
                  {preferences.exercisesCompletedCount || 0} مكتمل
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-600 dark:text-sand-200">
                5 تمارين متنوعة تناسب مستواك الحالي ({tierMeta.labelAr} ·{" "}
                {preferences.arabicLevelPercent}%) تشمل المطابقة، الفراغات،
                المرادفات والأضداد، والتعريفات.
              </p>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile?.();
                  onStartExercise(undefined);
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emeraldBrand-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emeraldBrand-700 transition-colors"
              >
                <Dumbbell className="h-4 w-4" />
                <span>ابدأ التمرين اليومي · Start Daily Quiz</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-ink-500 dark:text-sand-400 px-1">
                أو اختر نوع تمرين محدد:
              </p>
              {EXERCISE_CATEGORIES.map((cat) => (
                <button
                  key={cat.type}
                  type="button"
                  onClick={() => {
                    onCloseMobile?.();
                    onStartExercise(cat.type);
                  }}
                  className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3 text-right hover:border-emeraldBrand-500 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink-900 dark:text-sand-50">
                      {cat.labelAr}
                    </span>
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                  </div>
                  <p
                    dir="ltr"
                    className="mt-0.5 text-left text-[11px] text-ink-500 dark:text-sand-300"
                  >
                    {cat.labelEn} — {cat.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB 3: HISTORY ================= */}
        {activeTab === "history" && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onNewConversation();
                onCloseMobile?.();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emeraldBrand-700 py-2.5 text-xs font-semibold text-sand-50 hover:bg-emeraldBrand-600 transition-colors"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>محادثة جديدة</span>
            </button>

            {conversations.map((thread) => {
              const isActive = thread.id === activeConversationId;
              return (
                <div
                  key={thread.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                    isActive
                      ? "border-emeraldBrand-600 bg-emeraldBrand-50/80 dark:bg-emeraldBrand-900/40"
                      : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] hover:border-emeraldBrand-500"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConversation(thread.id);
                      onCloseMobile?.();
                    }}
                    className="min-w-0 flex-1 text-right"
                  >
                    <p className="truncate text-xs font-semibold text-ink-900 dark:text-sand-50">
                      {thread.title}
                    </p>
                    {thread.lastMessagePreview && (
                      <p className="mt-0.5 truncate text-[11px] text-ink-500 dark:text-sand-400">
                        {formatArabicDisplay(
                          thread.lastMessagePreview,
                          preferences.tashkeelEnabled
                        )}
                      </p>
                    )}
                  </button>

                  {conversations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(thread.id)}
                      aria-label="حذف المحادثة"
                      className="rounded-lg p-1.5 text-ink-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ================= TAB 4: SETTINGS ================= */}
        {activeTab === "settings" && (
          <div className="space-y-4">
            {/* 1. Arabic Level & Gradual Percentage Card */}
            <div className="rounded-xl border border-emeraldBrand-300/50 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                  <span className="text-xs font-bold text-ink-900 dark:text-sand-50">
                    {tierMeta.labelEn} · {tierMeta.labelAr}
                  </span>
                </div>
                <span className="rounded-full bg-emeraldBrand-50 dark:bg-emeraldBrand-900 px-2 py-0.5 text-xs font-mono font-bold text-emeraldBrand-700 dark:text-emeraldBrand-200">
                  {preferences.arabicLevelPercent}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sand-200 dark:bg-emeraldBrand-900">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#80CCCC] to-[#267F8D] transition-all duration-300"
                  style={{
                    width: `${Math.max(4, preferences.arabicLevelPercent)}%`,
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-ink-500 dark:text-sand-400">
                  يرتفع تدريجياً مع المحادثة والتمارين
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile?.();
                    onOpenLevelModal();
                  }}
                  className="text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300 hover:underline"
                >
                  إعادة التقييم
                </button>
              </div>
            </div>

            {/* 2. Dialect Selector + Always-Show Top Bar Preference */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe2 className="h-4 w-4 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                  <span className="text-xs font-bold text-ink-900 dark:text-sand-50">
                    اللهجة العربية · Dialect
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile?.();
                    onOpenAddDialectModal();
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-emeraldBrand-50 dark:bg-emeraldBrand-900 px-2.5 py-1 text-[11px] font-bold text-emeraldBrand-700 dark:text-emeraldBrand-200"
                >
                  <Plus className="h-3 w-3" />
                  <span>لهجة جديدة</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {dialects.map((d) => {
                  const active = d.id === preferences.activeDialectId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onSelectDialect(d.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-emeraldBrand-700 bg-emeraldBrand-700 text-white"
                          : "border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D2328] text-ink-700 dark:text-sand-200 hover:border-emeraldBrand-500"
                      }`}
                    >
                      {d.name}
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center justify-between gap-2 pt-2 border-t border-sand-100 dark:border-emeraldBrand-800/80 cursor-pointer">
                <span className="text-xs text-ink-700 dark:text-sand-200">
                  إظهار شريط اللهجات دائماً أعلى المحادثة
                </span>
                <input
                  type="checkbox"
                  checked={preferences.showDialectBarAlways}
                  onChange={(e) =>
                    onUpdatePreferences({
                      showDialectBarAlways: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emeraldBrand-700"
                />
              </label>
            </div>

            {/* 3. Conversation Focus Track (Daily / Classical / Academic / Travel) */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                <span className="text-xs font-bold text-ink-900 dark:text-sand-50">
                  نوع المحادثة · Learning Focus
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {CONVERSATION_FOCUS_MODES.map((m) => {
                  const active = preferences.conversationFocus === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({ conversationFocus: m.id })
                      }
                      className={`rounded-xl border p-2.5 text-right transition-colors ${
                        active
                          ? "border-emeraldBrand-600 bg-emeraldBrand-50/80 dark:bg-emeraldBrand-900/50"
                          : "border-sand-200 dark:border-emeraldBrand-800 bg-sand-50/60 dark:bg-[#0D2328] hover:border-emeraldBrand-500"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-ink-900 dark:text-sand-50">
                        <span>{m.labelAr}</span>
                        <span className="text-[10px] font-medium text-emeraldBrand-700 dark:text-emeraldBrand-300">
                          {m.labelEn}
                        </span>
                      </div>
                      <p
                        dir="ltr"
                        className="mt-0.5 text-left text-[11px] text-ink-500 dark:text-sand-300"
                      >
                        {m.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {preferences.conversationFocus === "travel" && (
                <div className="pt-1">
                  <label className="block text-[11px] font-semibold text-ink-600 dark:text-sand-300 mb-1">
                    الوجهة (الدولة) · Destination Country
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={preferences.travelCountry}
                    onChange={(e) =>
                      onUpdatePreferences({ travelCountry: e.target.value })
                    }
                    placeholder="e.g. Egypt, Saudi Arabia, Jordan, Morocco..."
                    className="w-full rounded-lg border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D2328] px-3 py-1.5 text-xs focus:border-emeraldBrand-600 focus:outline-none"
                  />
                </div>
              )}

              {/* Topic Adherence Mode: Stick to Today's Topic vs Flexible */}
              <div className="pt-2.5 border-t border-sand-100 dark:border-emeraldBrand-800/80 space-y-1.5">
                <span className="block text-xs font-bold text-ink-900 dark:text-sand-50">
                  الالتزام بموضوع اليوم · Topic Style
                </span>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-sand-100 dark:bg-[#081A1E] p-1 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ stickToTopic: true })}
                    className={`rounded-lg py-1.5 px-2 transition-colors ${
                      preferences.stickToTopic
                        ? "bg-emeraldBrand-700 text-white shadow-sm"
                        : "text-ink-600 dark:text-sand-300 hover:text-ink-900"
                    }`}
                  >
                    موضوع اليوم · Stick
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ stickToTopic: false })}
                    className={`rounded-lg py-1.5 px-2 transition-colors ${
                      !preferences.stickToTopic
                        ? "bg-emeraldBrand-700 text-white shadow-sm"
                        : "text-ink-600 dark:text-sand-300 hover:text-ink-900"
                    }`}
                  >
                    مرن · Flexible
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-ink-500 dark:text-sand-400">
                  {preferences.stickToTopic
                    ? "يحرص رفيقي على البقاء في موضوع اليوم، مع حرية كاملة لك للحديث في أي موضوع آخر متى أردت."
                    : "يبدأ رفيقي بموضوع اليوم ثم ينساب بحرية مع أي موضوع تتجه إليه المحادثة."}
                </p>
              </div>
            </div>

            {/* 4. Maktabah Shamela (المكتبة الشاملة) Classical Books Plugin */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Library className="h-4 w-4 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                  <div>
                    <span className="block text-xs font-bold text-ink-900 dark:text-sand-50">
                      إضافة المكتبة الشاملة · Maktabah Shamela
                    </span>
                    <span className="block text-[10px] text-ink-500 dark:text-sand-400">
                      تدريب على قراءة وفهم نصوص العلماء والكتب التراثية
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.shamelaEnabled}
                  onChange={(e) =>
                    onUpdatePreferences({ shamelaEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-emeraldBrand-700"
                />
              </div>

              {preferences.shamelaEnabled && (
                <div className="space-y-2 pt-2 border-t border-sand-100 dark:border-emeraldBrand-800/80">
                  <p className="text-[11px] text-ink-500 dark:text-sand-300">
                    اختر الكتب التي ترغب في أن يستلهم منها رفيقي مقاطع ومفردات:
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto thin-scrollbar pl-1">
                    {allShamelaBooks.map((book) => {
                      const checked = (
                        preferences.selectedShamelaBookIds || []
                      ).includes(book.id);
                      return (
                        <div
                          key={book.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-sand-200/80 dark:border-emeraldBrand-800 bg-sand-50/70 dark:bg-[#0D2328] px-2.5 py-2"
                        >
                          <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleShamelaBook(book.id)}
                              className="h-3.5 w-3.5 shrink-0 accent-emeraldBrand-700"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-ink-900 dark:text-sand-50">
                                {book.titleAr}
                              </p>
                              <p className="truncate text-[10px] text-ink-500 dark:text-sand-400">
                                {book.authorAr} · {book.category}
                              </p>
                            </div>
                          </label>
                          {book.isCustom && (
                            <button
                              type="button"
                              onClick={() => removeCustomShamelaBook(book.id)}
                              aria-label="حذف الكتاب"
                              className="p-1 text-ink-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Add any book from Maktabah Shamela */}
                  <form
                    onSubmit={handleAddCustomShamelaBook}
                    className="space-y-1.5 pt-2 border-t border-sand-100 dark:border-emeraldBrand-800/80"
                  >
                    <input
                      type="text"
                      dir="rtl"
                      value={customBookTitle}
                      onChange={(e) => setCustomBookTitle(e.target.value)}
                      placeholder="أضف كتاباً من المكتبة الشاملة (مثال: زاد المعاد)"
                      className="w-full rounded-lg border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D2328] px-2.5 py-1.5 text-xs focus:border-emeraldBrand-600 focus:outline-none"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        dir="rtl"
                        value={customBookAuthor}
                        onChange={(e) => setCustomBookAuthor(e.target.value)}
                        placeholder="المؤلف (اختياري)"
                        className="flex-1 rounded-lg border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D2328] px-2.5 py-1.5 text-xs focus:border-emeraldBrand-600 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!customBookTitle.trim()}
                        className="rounded-lg bg-emeraldBrand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emeraldBrand-600 disabled:opacity-40"
                      >
                        إضافة
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* 5. Tutorial Walkthrough Replay */}
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenTutorialModal();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5 text-right hover:border-emeraldBrand-500 transition-colors"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
                <div>
                  <span className="block text-xs font-bold text-ink-900 dark:text-sand-50">
                    الجولة التعريفية · App Tutorial
                  </span>
                  <span className="block text-[11px] text-ink-500 dark:text-sand-400">
                    استعرض شرح استخدام رفيقي في أي وقت
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300">
                عرض
              </span>
            </button>

            {/* 6. Neural Female Voice & VAD Delay */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5 space-y-2.5">
              <label
                htmlFor="rafeeqi-voice-select"
                className="block text-xs font-bold text-ink-900 dark:text-sand-50"
              >
                نبرة الصوت (أنثوي ثابت · Female Neural TTS)
              </label>
              <select
                id="rafeeqi-voice-select"
                value={preferences.voiceName}
                onChange={(e) =>
                  onUpdatePreferences({ voiceName: e.target.value })
                }
                className="w-full rounded-lg border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#0D2328] px-3 py-2 text-xs text-ink-900 dark:text-sand-50 focus:outline-none"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs text-ink-700 dark:text-sand-200">
                  نطق ردود رفيقي تلقائياً
                </span>
                <input
                  type="checkbox"
                  checked={preferences.autoSpeak}
                  onChange={(e) =>
                    onUpdatePreferences({ autoSpeak: e.target.checked })
                  }
                  className="h-4 w-4 accent-emeraldBrand-700"
                />
              </label>

              <div className="pt-2 border-t border-sand-100 dark:border-emeraldBrand-800/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-ink-900 dark:text-sand-50">
                    مهلة الصمت قبل الإرسال (VAD)
                  </span>
                  <span className="font-mono text-emeraldBrand-700 dark:text-emeraldBrand-300">
                    {(preferences.vadSilenceMs / 1000).toFixed(1)} ث
                  </span>
                </div>
                <input
                  type="range"
                  min={800}
                  max={2200}
                  step={150}
                  value={preferences.vadSilenceMs}
                  onChange={(e) =>
                    onUpdatePreferences({
                      vadSilenceMs: Number(e.target.value),
                    })
                  }
                  className="mt-2 w-full accent-emeraldBrand-700"
                />
              </div>
            </div>

            {/* 7. Cloud Sync Card */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#102B31] p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cloud
                    className={`h-4 w-4 ${
                      isSyncedToCloud
                        ? "text-emeraldBrand-600"
                        : "text-emeraldBrand-400"
                    }`}
                  />
                  <span className="text-xs font-bold text-ink-900 dark:text-sand-50">
                    {isSyncedToCloud
                      ? "متزامن سحابياً (Firebase)"
                      : "المزامنة السحابية (☁️)"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300 hover:underline"
                >
                  {isSyncedToCloud ? "الحساب" : "تسجيل الدخول"}
                </button>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-500 dark:text-sand-400">
                {userEmail
                  ? `مسجل الدخول بحساب ${userEmail} — تتزامن محادثاتك ومفرداتك بين الآيفون والآيباد.`
                  : "رمز السحابة اختياري: سجّل الدخول فقط إذا أردت مزامنة محادثاتك ودفترك بين الآيفون والآيباد. بدون تسجيل يُحفظ كل شيء محلياً."}
              </p>
            </div>

            {/* iOS Add to Home Screen Tip */}
            <div className="rounded-xl border border-emeraldBrand-300/40 bg-emeraldBrand-50/50 dark:bg-emeraldBrand-900/25 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200">
                <Smartphone className="h-4 w-4" />
                <span>تثبيت رفيقي على الآيفون والآيباد</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-700 dark:text-sand-300">
                في Safari اضغط زر المشاركة ثم{" "}
                <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
