"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BookMarked,
  CheckCircle2,
  Circle,
  Cloud,
  MessageSquarePlus,
  MessagesSquare,
  Search,
  Settings,
  Smartphone,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { formatArabicDisplay, stripTashkeel } from "@/lib/arabic";
import { getTierMetadata } from "@/lib/proficiency";
import type {
  ConversationThread,
  UserPreferences,
  VocabularyEntry,
} from "@/types/rafeeqi";

interface SidebarPanelProps {
  vocabulary: VocabularyEntry[];
  conversations: ConversationThread[];
  activeConversationId: string;
  preferences: UserPreferences;
  isSyncedToCloud: boolean;
  userEmail?: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onToggleMastered: (id: string, mastered: boolean) => void;
  onDeleteVocabulary: (id: string) => void;
  onSpeakWord: (text: string) => void;
  onUpdatePreferences: (partial: Partial<UserPreferences>) => void;
  onOpenAuthModal: () => void;
  onOpenLevelModal: () => void;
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
  activeConversationId,
  preferences,
  isSyncedToCloud,
  userEmail,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onToggleMastered,
  onDeleteVocabulary,
  onSpeakWord,
  onUpdatePreferences,
  onOpenAuthModal,
  onOpenLevelModal,
  onCloseMobile,
}: SidebarPanelProps) {
  const tierMeta = getTierMetadata(preferences.arabicLevelPercent);
  const [activeTab, setActiveTab] = useState<"vocab" | "history" | "settings">(
    "vocab"
  );
  const [search, setSearch] = useState("");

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

  return (
    <aside className="flex h-full w-full flex-col bg-sand-50 dark:bg-[#111B18] border-l border-sand-200 dark:border-emeraldBrand-800">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-sand-200 dark:border-emeraldBrand-800 px-4 pt-safe pb-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl font-bold text-emeraldBrand-800 dark:text-gold-400">
            مكتبة رفيقي
          </h2>
          <span className="rounded-full bg-gold-100 dark:bg-gold-600/20 px-2 py-0.5 text-[11px] font-semibold text-gold-600 dark:text-gold-200">
            {vocabulary.length} كلمة
          </span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="إغلاق القائمة"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-sand-200 dark:border-emeraldBrand-800 bg-sand-100/60 dark:bg-[#0E1614] p-1.5 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("vocab")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors ${
            activeTab === "vocab"
              ? "bg-white dark:bg-[#1B2B26] text-emeraldBrand-800 dark:text-gold-300 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          <span>المفردات</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors ${
            activeTab === "history"
              ? "bg-white dark:bg-[#1B2B26] text-emeraldBrand-800 dark:text-gold-300 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <MessagesSquare className="h-3.5 w-3.5" />
          <span>المحادثات</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors ${
            activeTab === "settings"
              ? "bg-white dark:bg-[#1B2B26] text-emeraldBrand-800 dark:text-gold-300 shadow-sm"
              : "text-ink-500 dark:text-sand-400 hover:text-ink-900"
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>الإعدادات</span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto thin-scrollbar p-3.5">
        {activeTab === "vocab" && (
          <div className="space-y-3">
            {/* Search Box */}
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-ink-400" />
              <input
                type="text"
                dir="rtl"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث في دفتر المفردات..."
                className="w-full rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#172520] pr-9 pl-3 py-2 text-xs text-ink-900 dark:text-sand-50 focus:border-emeraldBrand-600 focus:outline-none"
              />
            </div>

            {filteredVocab.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-sand-300 dark:border-emeraldBrand-800 bg-white/60 dark:bg-[#16221E]/50 p-6 text-center">
                <BookMarked className="mx-auto h-8 w-8 text-gold-500/80 mb-2" />
                <p className="text-sm font-semibold text-ink-700 dark:text-sand-200">
                  دفتر مفرداتك جاهز
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-500 dark:text-sand-400">
                  انقر على أي كلمة في ردود رفيقي لتسأل عن معناها أو تحفظها هنا مع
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
                      : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-display text-xl font-bold text-emeraldBrand-800 dark:text-gold-400">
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

                  <p className="mt-1.5 text-xs leading-relaxed text-ink-700 dark:text-sand-200">
                    {formatArabicDisplay(
                      entry.explanation,
                      preferences.tashkeelEnabled
                    )}
                  </p>

                  {entry.contextSentence && (
                    <p className="mt-2 rounded-lg bg-sand-50 dark:bg-[#101A17] px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-500 dark:text-sand-400 line-clamp-2">
                      «
                      {formatArabicDisplay(
                        entry.contextSentence,
                        preferences.tashkeelEnabled
                      )}
                      »
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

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
                      : "border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E] hover:border-gold-400"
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

        {activeTab === "settings" && (
          <div className="space-y-4">
            {/* Arabic Level & Gradual Percentage Card */}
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
                  يرتفع تلقائياً بالتدريج مع المحادثة
                </span>
                <button
                  type="button"
                  onClick={onOpenLevelModal}
                  className="text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-300 hover:underline"
                >
                  إعادة التقييم
                </button>
              </div>
            </div>

            {/* Sync Status Card */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E] p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cloud
                    className={`h-4 w-4 ${
                      isSyncedToCloud ? "text-emeraldBrand-600" : "text-gold-500"
                    }`}
                  />
                  <span className="text-xs font-bold text-ink-900 dark:text-sand-50">
                    {isSyncedToCloud ? "متزامن سحابياً (Firebase)" : "الحفظ المحلي"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="text-xs font-semibold text-emeraldBrand-700 dark:text-gold-400 hover:underline"
                >
                  {isSyncedToCloud ? "الحساب" : "تفعيل المزامنة"}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-ink-500 dark:text-sand-400">
                {userEmail
                  ? `مسجل الدخول بحساب ${userEmail}`
                  : "سجّل الدخول لمزامنة المحادثات والمفردات تلقائياً بين الآيفون والآيباد."}
              </p>
            </div>

            {/* Neural Voice Selector */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E] p-3.5 space-y-2.5">
              <label
                htmlFor="rafeeqi-voice-select"
                className="block text-xs font-bold text-ink-900 dark:text-sand-50"
              >
                نبرة صوت رفيقي (Gemini Neural TTS)
              </label>
              <select
                id="rafeeqi-voice-select"
                value={preferences.voiceName}
                onChange={(e) =>
                  onUpdatePreferences({ voiceName: e.target.value })
                }
                className="w-full rounded-lg border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#111B18] px-3 py-2 text-xs text-ink-900 dark:text-sand-50 focus:outline-none"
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
            </div>

            {/* VAD Silence Delay */}
            <div className="rounded-xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-ink-900 dark:text-sand-50">
                  مهلة الصمت قبل الإرسال (VAD)
                </span>
                <span className="font-mono text-emeraldBrand-700 dark:text-gold-400">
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
                  onUpdatePreferences({ vadSilenceMs: Number(e.target.value) })
                }
                className="mt-2 w-full accent-emeraldBrand-700"
              />
              <p className="mt-1 text-[11px] text-ink-500 dark:text-sand-400">
                زِد المهلة إذا كنت تحب التوقف قليلاً للتفكير أثناء التحدث بالعربية.
              </p>
            </div>

            {/* iOS Add to Home Screen Tip */}
            <div className="rounded-xl border border-gold-400/35 bg-gold-100/40 dark:bg-gold-600/10 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emeraldBrand-800 dark:text-gold-300">
                <Smartphone className="h-4 w-4" />
                <span>تثبيت رفيقي على الآيفون والآيباد</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-700 dark:text-sand-300">
                في متصفح Safari اضغط على زر المشاركة ثم اختر{" "}
                <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>{" "}
                لتجربة ملء الشاشة الكاملة.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
