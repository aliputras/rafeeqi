"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Cloud,
  CloudOff,
  Dumbbell,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useVoiceSession } from "@/hooks/useVoiceSession";
import {
  createConversationTitle,
  detectVocabularyIntent,
  normalizeArabicWord,
} from "@/lib/arabic";
import {
  speakArabicText,
  stopAllAudioPlayback,
  unlockSafariAudio,
} from "@/lib/audio";
import { BUILTIN_DIALECTS, getDefaultDialect } from "@/lib/dialects";
import { type ExerciseType } from "@/lib/exercises";
import {
  DEFAULT_PREFERENCES,
  deleteConversation,
  deleteVocabularyEntry,
  saveMessage,
  saveUserPreferences,
  saveVocabularyEntry,
  subscribeConversations,
  subscribeMessages,
  subscribeUserPreferences,
  subscribeVocabulary,
  toggleVocabularyMastered,
  upsertConversation,
} from "@/lib/firestore";
import {
  buildOpeningMessage,
  clampPercent,
  getTierFromPercent,
  getTierMetadata,
  getTodayDateKey,
  pickDailyTopic,
  PROFICIENCY_TIERS,
} from "@/lib/proficiency";
import { MAKTABAH_SHAMELA_BOOKS } from "@/lib/resources";
import type {
  ChatApiResponse,
  ChatMessage,
  ConversationThread,
  DialectPreset,
  ProficiencyTier,
  ShamelaBookPlugin,
  UserPreferences,
  VocabularyEntry,
} from "@/types/rafeeqi";
import { DialectSwitcher } from "./DialectSwitcher";
import { AddDialectModal } from "./AddDialectModal";
import { AuthModal } from "./AuthModal";
import { LevelEvaluationModal } from "./LevelEvaluationModal";
import { TutorialModal } from "./TutorialModal";
import { DailyExerciseModal } from "./DailyExerciseModal";
import { VoiceOrb } from "./VoiceOrb";
import { MessageBubble } from "./MessageBubble";
import { ChatInputBar } from "./ChatInputBar";
import { SidebarPanel } from "./SidebarPanel";

const LS_KEYS = {
  prefs: "rafeeqi:prefs:v1",
  threads: "rafeeqi:threads:v1",
  messagesPrefix: "rafeeqi:messages:v1:",
  vocab: "rafeeqi:vocab:v1",
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeWelcomeMessage(
  dialect: DialectPreset,
  percent: number,
  topic: string
): ChatMessage {
  return {
    id: `welcome_${dialect.id}_${percent}`,
    role: "assistant",
    content: buildOpeningMessage(percent, dialect, topic),
    dialectId: dialect.id,
    createdAt: Date.now(),
  };
}

export function RafeeqiApp() {
  const { user } = useAuth();

  // Core synced state
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>([]);

  // 3-step vocabulary escalation state per session
  const [vocabAttempts, setVocabAttempts] = useState<Record<string, number>>({});
  const lastAskedWordRef = useRef<string | undefined>(undefined);

  // Live streaming draft transcripts (Gemini Live API mode)
  const [liveDraftUser, setLiveDraftUser] = useState<string>("");
  const [liveDraftAssistant, setLiveDraftAssistant] = useState<string>("");

  // UI state
  const [isSending, setIsSending] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [orbExpanded, setOrbExpanded] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [addDialectOpen, setAddDialectOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [tutorialModalOpen, setTutorialModalOpen] = useState(false);
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [exerciseFilterType, setExerciseFilterType] = useState<
    ExerciseType | undefined
  >(undefined);
  const [toast, setToast] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  const showToast = useCallback((text: string) => {
    setToast(text);
    setTimeout(() => {
      setToast((prev) => (prev === text ? null : prev));
    }, 3400);
  }, []);

  // Combined dialects (Built-in + User's Saved Custom Dialects)
  const allDialects = useMemo<DialectPreset[]>(() => {
    return [...BUILTIN_DIALECTS, ...(preferences.customDialects || [])];
  }, [preferences.customDialects]);

  const activeDialect = useMemo<DialectPreset>(() => {
    return (
      allDialects.find((d) => d.id === preferences.activeDialectId) ||
      getDefaultDialect()
    );
  }, [allDialects, preferences.activeDialectId]);

  const savedWordKeys = useMemo(
    () => new Set(vocabulary.map((v) => v.wordPlain)),
    [vocabulary]
  );

  // Apply Night Majlis dark mode class on <html>
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", preferences.darkMode);
  }, [preferences.darkMode]);

  const activeTierMeta = useMemo(
    () => getTierMetadata(preferences.arabicLevelPercent),
    [preferences.arabicLevelPercent]
  );

  const activeTopic = useMemo(() => {
    const today = getTodayDateKey();
    if (preferences.currentTopic && preferences.lastTopicDate === today) {
      return preferences.currentTopic;
    }
    return pickDailyTopic(preferences.arabicLevelPercent);
  }, [
    preferences.arabicLevelPercent,
    preferences.currentTopic,
    preferences.lastTopicDate,
  ]);

  const activeShamelaBooks = useMemo<ShamelaBookPlugin[]>(() => {
    if (!preferences.shamelaEnabled) return [];
    const pool = [
      ...MAKTABAH_SHAMELA_BOOKS,
      ...(preferences.customShamelaBooks || []),
    ];
    const selected = new Set(preferences.selectedShamelaBookIds || []);
    return pool.filter((b) => selected.has(b.id));
  }, [
    preferences.shamelaEnabled,
    preferences.customShamelaBooks,
    preferences.selectedShamelaBookIds,
  ]);

  const showDailyQuizBanner =
    prefsHydrated &&
    preferences.hasCompletedEvaluation &&
    preferences.hasSeenTutorial &&
    preferences.lastExercisePromptDate !== getTodayDateKey();

  // ============================================================================
  // Persistence & Real-Time Cross-Device Sync (Firestore when signed in,
  // LocalStorage fallback when offline/local)
  // ============================================================================

  useEffect(() => {
    if (user) {
      const unsubPrefs = subscribeUserPreferences(user.uid, (prefs) => {
        setPreferences(prefs);
        setPrefsHydrated(true);
      });
      const unsubVocab = subscribeVocabulary(user.uid, (items) => {
        setVocabulary(items);
      });
      const unsubConvs = subscribeConversations(user.uid, (threads) => {
        if (threads.length === 0) {
          const initialId = makeId("conv");
          const initialThread: ConversationThread = {
            id: initialId,
            title: "مُحادثة جديدة",
            dialectId: DEFAULT_PREFERENCES.activeDialectId,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          setConversations([initialThread]);
          setActiveConversationId((prev) => prev || initialId);
          upsertConversation(user.uid, initialThread).catch(() => {});
        } else {
          setConversations(threads);
          setActiveConversationId((prev) =>
            prev && threads.some((t) => t.id === prev) ? prev : threads[0].id
          );
        }
      });

      return () => {
        unsubPrefs();
        unsubVocab();
        unsubConvs();
      };
    }

    // LocalStorage bootstrap for instant guest/offline usage
    try {
      const rawPrefs = localStorage.getItem(LS_KEYS.prefs);
      if (rawPrefs) {
        setPreferences({ ...DEFAULT_PREFERENCES, ...JSON.parse(rawPrefs) });
      }
      const rawVocab = localStorage.getItem(LS_KEYS.vocab);
      if (rawVocab) {
        setVocabulary(JSON.parse(rawVocab));
      }
      const rawThreads = localStorage.getItem(LS_KEYS.threads);
      if (rawThreads) {
        const parsed = JSON.parse(rawThreads) as ConversationThread[];
        if (parsed.length > 0) {
          setConversations(parsed);
          setActiveConversationId(parsed[0].id);
          setPrefsHydrated(true);
          return;
        }
      }
    } catch {
      // Ignore corrupt local storage
    }

    const firstId = makeId("conv");
    const firstThread: ConversationThread = {
      id: firstId,
      title: "مُحادثة جديدة",
      dialectId: DEFAULT_PREFERENCES.activeDialectId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setConversations([firstThread]);
    setActiveConversationId(firstId);
    setPrefsHydrated(true);
  }, [user]);

  // Open the progressive Arabic level evaluation test automatically on first visit
  useEffect(() => {
    if (prefsHydrated && !preferences.hasCompletedEvaluation) {
      setLevelModalOpen(true);
    }
  }, [prefsHydrated, preferences.hasCompletedEvaluation]);

  // Subscribe to messages for the active conversation
  useEffect(() => {
    if (!activeConversationId) return;

    if (user) {
      const unsub = subscribeMessages(
        user.uid,
        activeConversationId,
        (cloudMessages) => {
          if (cloudMessages.length === 0) {
            setMessages([
              makeWelcomeMessage(
                activeDialect,
                preferences.arabicLevelPercent,
                activeTopic
              ),
            ]);
          } else {
            setMessages(cloudMessages);
          }
        }
      );
      return () => unsub();
    }

    try {
      const raw = localStorage.getItem(
        `${LS_KEYS.messagesPrefix}${activeConversationId}`
      );
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        setMessages(
          parsed.length > 0
            ? parsed
            : [
                makeWelcomeMessage(
                  activeDialect,
                  preferences.arabicLevelPercent,
                  activeTopic
                ),
              ]
        );
        return;
      }
    } catch {
      // Ignore
    }
    setMessages([
      makeWelcomeMessage(
        activeDialect,
        preferences.arabicLevelPercent,
        activeTopic
      ),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversationId, user]);

  // Smooth auto-scroll on new messages or live transcript drafts
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, liveDraftUser, liveDraftAssistant, isSending]);

  // Helper to update preferences in state + Cloud Firestore / localStorage
  const updatePreferences = useCallback(
    (partial: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...partial };
        if (user) {
          saveUserPreferences(user.uid, partial).catch((err) =>
            console.error("[Sync] Prefs save failed:", err)
          );
        } else {
          try {
            localStorage.setItem(LS_KEYS.prefs, JSON.stringify(next));
          } catch {
            // Ignore quota errors
          }
        }
        return next;
      });
    },
    [user]
  );

  // Persist a message locally & to Firestore (idempotent & deduplicated)
  const persistMessage = useCallback(
    (convId: string, msg: ChatMessage, updatedTitle?: string) => {
      setMessages((prev) => {
        // Replace placeholder welcome message when real conversation starts
        const cleaned = prev.filter((m) => !m.id.startsWith("welcome_"));

        // Prevent duplicate IDs (e.g., StrictMode or Firestore optimistic + snapshot echo)
        if (cleaned.some((m) => m.id === msg.id)) {
          return cleaned;
        }

        // Prevent accidental consecutive duplicate user bubbles with identical text
        const last = cleaned[cleaned.length - 1];
        if (
          msg.role === "user" &&
          last?.role === "user" &&
          last.content.trim() === msg.content.trim() &&
          Math.abs(msg.createdAt - last.createdAt) < 5000
        ) {
          return cleaned;
        }

        const next = [...cleaned, msg];
        if (!user) {
          try {
            localStorage.setItem(
              `${LS_KEYS.messagesPrefix}${convId}`,
              JSON.stringify(next)
            );
          } catch {
            // Ignore
          }
        }
        return next;
      });

      setConversations((prev) => {
        const now = Date.now();
        const next = prev
          .map((t) =>
            t.id === convId
              ? {
                  ...t,
                  title: updatedTitle || t.title,
                  dialectId: activeDialect.id,
                  updatedAt: now,
                  lastMessagePreview: msg.content.slice(0, 72),
                }
              : t
          )
          .sort((a, b) => b.updatedAt - a.updatedAt);

        if (!user) {
          try {
            localStorage.setItem(LS_KEYS.threads, JSON.stringify(next));
          } catch {
            // Ignore
          }
        } else {
          const target = next.find((t) => t.id === convId);
          if (target) {
            upsertConversation(user.uid, target).catch(() => {});
          }
        }
        return next;
      });

      if (user) {
        saveMessage(user.uid, convId, msg).catch((err) =>
          console.error("[Sync] Message save failed:", err)
        );
      }
    },
    [activeDialect.id, user]
  );

  // ============================================================================
  // Core AI Chat + 3-Step Vocabulary Escalation + Audio Speech Playback
  // ============================================================================

  const inFlightTurnRef = useRef(false);

  const resolvedFemaleVoice = useMemo(() => {
    const allowed = new Set(["Aoede", "Kore", "Sulafat", "Leda", "Zephyr"]);
    return allowed.has(preferences.voiceName) ? preferences.voiceName : "Aoede";
  }, [preferences.voiceName]);

  const speakReply = useCallback(
    async (text: string, messageId?: string) => {
      unlockSafariAudio();
      if (messageId) setSpeakingMessageId(messageId);
      try {
        await speakArabicText({
          text,
          voiceName: resolvedFemaleVoice,
          dialectName: activeDialect.name,
          speechLang: activeDialect.speechLang,
        });
      } finally {
        setSpeakingMessageId((curr) => (curr === messageId ? null : curr));
      }
    },
    [activeDialect.name, activeDialect.speechLang, resolvedFemaleVoice]
  );

  const sendTurn = useCallback(
    async (options: {
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
      source: "voice" | "text" | "word-lookup";
      explicitLookupWord?: string;
      requestNewTopic?: boolean;
      fromHandsFreeLoop?: boolean;
      onSpeakingChange?: (speaking: boolean) => void;
    }) => {
      if (!activeConversationId || inFlightTurnRef.current) return;
      inFlightTurnRef.current = true;
      const convId = activeConversationId;

      // Determine if this turn is asking for a word meaning (for 3-step rule)
      let activeLookupWord = options.explicitLookupWord;
      let activeLookupAttempt: number | undefined;
      let nextAttemptsMap = vocabAttempts;

      if (!activeLookupWord && options.text) {
        const intent = detectVocabularyIntent(
          options.text,
          lastAskedWordRef.current
        );
        if (intent.isLookup && intent.targetWord) {
          activeLookupWord = intent.targetWord;
        }
      }

      if (activeLookupWord) {
        const key = normalizeArabicWord(activeLookupWord);
        if (key) {
          const nextCount = Math.min(3, (vocabAttempts[key] || 0) + 1);
          activeLookupAttempt = nextCount;
          nextAttemptsMap = { ...vocabAttempts, [key]: nextCount };
          setVocabAttempts(nextAttemptsMap);
          lastAskedWordRef.current = activeLookupWord;
        }
      }

      // If typed text or tapped word, show user message immediately
      const realHistory = messagesRef.current.filter(
        (m) => !m.id.startsWith("welcome_")
      );
      const isFirstRealMessage = realHistory.length === 0;

      if (options.text) {
        const userMsg: ChatMessage = {
          id: makeId("msg_u"),
          role: "user",
          content: options.text,
          dialectId: activeDialect.id,
          createdAt: Date.now(),
          source: options.source,
        };
        persistMessage(
          convId,
          userMsg,
          isFirstRealMessage ? createConversationTitle(options.text) : undefined
        );
      }

      setIsSending(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: options.text,
            audioBase64: options.audioBase64,
            audioMimeType: options.audioMimeType,
            dialect: activeDialect,
            arabicLevelPercent: preferences.arabicLevelPercent,
            conversationFocus: preferences.conversationFocus,
            travelCountry: preferences.travelCountry,
            shamelaBooks: activeShamelaBooks,
            currentTopic: activeTopic,
            stickToTopic: preferences.stickToTopic,
            requestNewTopic: options.requestNewTopic,
            history: realHistory.slice(-16).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            vocabAttempts: nextAttemptsMap,
            activeLookupWord,
            activeLookupAttempt,
          }),
        });

        const data = (await res.json()) as ChatApiResponse & { error?: string };
        if (!res.ok || data.error) {
          throw new Error(data.error || "تعذر الاتصال برفيقي.");
        }

        // If this was a voice clip with only silence/noise, ignore cleanly (no phantom bubble)
        if (!options.text && (!data.userTranscript?.trim() || !data.reply?.trim())) {
          return;
        }

        // For voice utterances, add the transcribed user message now
        if (!options.text && data.userTranscript?.trim()) {
          const transcript = data.userTranscript.trim();
          const spokenIntent = detectVocabularyIntent(
            transcript,
            lastAskedWordRef.current
          );
          if (spokenIntent.isLookup && spokenIntent.targetWord) {
            const key = normalizeArabicWord(spokenIntent.targetWord);
            if (key) {
              lastAskedWordRef.current = spokenIntent.targetWord;
              setVocabAttempts((prev) => ({
                ...prev,
                [key]: data.definitionAttemptUsed || (prev[key] || 0) + 1,
              }));
            }
          }

          const spokenUserMsg: ChatMessage = {
            id: makeId("msg_u"),
            role: "user",
            content: transcript,
            dialectId: activeDialect.id,
            createdAt: Date.now(),
            source: "voice",
          };
          persistMessage(
            convId,
            spokenUserMsg,
            isFirstRealMessage ? createConversationTitle(transcript) : undefined
          );
        }

        // Apply gradual percentage progression & detect tier boundary crossings
        let tierUpgradedTo: ProficiencyTier | undefined;
        const delta = data.progressDelta ?? 0;
        const prefUpdates: Partial<UserPreferences> = {};

        if (delta > 0) {
          const prevPercent = clampPercent(preferences.arabicLevelPercent);
          const nextPercent = clampPercent(prevPercent + delta);
          const prevTier = getTierFromPercent(prevPercent);
          const nextTier = getTierFromPercent(nextPercent);

          prefUpdates.arabicLevelPercent = nextPercent;
          if (nextTier !== prevTier) {
            tierUpgradedTo = nextTier;
            const newMeta = PROFICIENCY_TIERS[nextTier];
            showToast(
              `Level Up! ${newMeta.labelEn} (${newMeta.labelAr}) · ${nextPercent}%`
            );
          }
        }

        if (data.activeTopic) {
          prefUpdates.currentTopic = data.activeTopic;
          prefUpdates.lastTopicDate = getTodayDateKey();
        }

        if (Object.keys(prefUpdates).length > 0) {
          updatePreferences(prefUpdates);
        }

        // If AI defined a word, keep attempt tracker synced
        if (data.definedWord) {
          const key = normalizeArabicWord(data.definedWord);
          if (key) {
            lastAskedWordRef.current = data.definedWord;
            if (data.definitionAttemptUsed) {
              setVocabAttempts((prev) => ({
                ...prev,
                [key]: data.definitionAttemptUsed!,
              }));
            }
          }
        }

        const assistantMsg: ChatMessage = {
          id: makeId("msg_a"),
          role: "assistant",
          content: data.reply,
          dialectId: activeDialect.id,
          createdAt: Date.now(),
          definedWord: data.definedWord,
          definitionSummary: data.definitionSummary,
          definitionAttemptUsed: data.definitionAttemptUsed,
          gentleTip: data.gentleTip,
          tierUpgradedTo,
        };
        persistMessage(convId, assistantMsg);

        // Speak reply automatically during hands-free loop or if autoSpeak enabled
        if (options.fromHandsFreeLoop || preferences.autoSpeak) {
          options.onSpeakingChange?.(true);
          try {
            await speakReply(data.reply, assistantMsg.id);
          } finally {
            options.onSpeakingChange?.(false);
          }
        }
      } catch (err) {
        console.error("[Chat] Turn failed:", err);
        showToast(
          err instanceof Error
            ? err.message
            : "حدث خطأ في الاتصال. تأكد من إعداد GEMINI_API_KEY."
        );
      } finally {
        inFlightTurnRef.current = false;
        setIsSending(false);
      }
    },
    [
      activeConversationId,
      activeDialect,
      activeShamelaBooks,
      activeTopic,
      persistMessage,
      preferences.arabicLevelPercent,
      preferences.autoSpeak,
      preferences.conversationFocus,
      preferences.stickToTopic,
      preferences.travelCountry,
      showToast,
      speakReply,
      updatePreferences,
      vocabAttempts,
    ]
  );

  // Ref for voice hook callback so it always sees the latest sendTurn
  const setVoiceSpeakingRef = useRef<(speaking: boolean) => void>(() => {});

  const handleVoiceUtterance = useCallback(
    async (audioBase64: string, mimeType: string) => {
      await sendTurn({
        audioBase64,
        audioMimeType: mimeType,
        source: "voice",
        fromHandsFreeLoop: true,
        onSpeakingChange: (speaking) => setVoiceSpeakingRef.current(speaking),
      });
    },
    [sendTurn]
  );

  const handleLiveTranscript = useCallback(
    (role: "user" | "assistant", text: string, isFinal: boolean) => {
      if (role === "user") {
        if (!isFinal) {
          setLiveDraftUser(text);
        } else {
          setLiveDraftUser("");
          if (activeConversationId && text.trim()) {
            const isFirst =
              messagesRef.current.filter((m) => !m.id.startsWith("welcome_"))
                .length === 0;
            persistMessage(
              activeConversationId,
              {
                id: makeId("msg_u"),
                role: "user",
                content: text.trim(),
                dialectId: activeDialect.id,
                createdAt: Date.now(),
                source: "voice",
              },
              isFirst ? createConversationTitle(text.trim()) : undefined
            );
          }
        }
      } else {
        if (!isFinal) {
          setLiveDraftAssistant(text);
        } else {
          setLiveDraftAssistant("");
          if (activeConversationId && text.trim()) {
            persistMessage(activeConversationId, {
              id: makeId("msg_a"),
              role: "assistant",
              content: text.trim(),
              dialectId: activeDialect.id,
              createdAt: Date.now(),
              source: "voice",
            });
          }
        }
      }
    },
    [activeConversationId, activeDialect.id, persistMessage]
  );

  const voice = useVoiceSession({
    mode: preferences.voiceMode,
    dialect: activeDialect,
    voiceName: resolvedFemaleVoice,
    vadSilenceMs: preferences.vadSilenceMs,
    onAudioUtterance: handleVoiceUtterance,
    onLiveTranscript: handleLiveTranscript,
    onNotice: showToast,
  });

  setVoiceSpeakingRef.current = voice.setSpeakingState;

  // Keep screen awake during active hands-free sessions
  const { isWakeLocked } = useWakeLock(voice.isActive);

  // ============================================================================
  // Interactive Actions (Word Lookup, Save Word, Dialects, Threads)
  // ============================================================================

  const handleAskWordMeaning = useCallback(
    (wordWithTashkeel: string) => {
      unlockSafariAudio();
      const plain = normalizeArabicWord(wordWithTashkeel);
      const count = vocabAttempts[plain] || 0;
      const promptText =
        count === 0
          ? `مَا مَعْنَى كَلِمَةِ «${wordWithTashkeel}»؟`
          : count === 1
          ? `لَمْ أَفْهَمْ كَلِمَةَ «${wordWithTashkeel}» بَعْدُ، هَلْ يُمْكِنُ أَنْ تَشْرَحَهَا بِعَرَبِيَّةٍ أَبْسَطَ؟`
          : `مَا زِلْتُ لَا أَفْهَمُ مَعْنَى كَلِمَةِ «${wordWithTashkeel}»!`;

      sendTurn({
        text: promptText,
        source: "word-lookup",
        explicitLookupWord: wordWithTashkeel,
      });
    },
    [sendTurn, vocabAttempts]
  );

  const handleSaveWord = useCallback(
    (payload: { word: string; explanation: string; contextSentence: string }) => {
      const wordPlain = normalizeArabicWord(payload.word);
      if (!wordPlain) return;

      const existing = vocabulary.find((v) => v.wordPlain === wordPlain);
      const entry: VocabularyEntry = {
        id: existing?.id || makeId("word"),
        word: payload.word,
        wordPlain,
        explanation: payload.explanation,
        contextSentence: payload.contextSentence,
        dialectId: activeDialect.id,
        dialectName: activeDialect.name,
        mastered: existing?.mastered || false,
        createdAt: existing?.createdAt || Date.now(),
      };

      setVocabulary((prev) => {
        const filtered = prev.filter((v) => v.id !== entry.id);
        const next = [entry, ...filtered];
        if (!user) {
          try {
            localStorage.setItem(LS_KEYS.vocab, JSON.stringify(next));
          } catch {
            // Ignore
          }
        }
        return next;
      });

      if (user) {
        saveVocabularyEntry(user.uid, entry).catch((err) =>
          console.error("[Sync] Vocab save failed:", err)
        );
      }

      showToast(`تم حفظ «${payload.word}» في دفتر المفردات`);
    },
    [activeDialect.id, activeDialect.name, showToast, user, vocabulary]
  );

  const handleToggleMastered = useCallback(
    (wordId: string, mastered: boolean) => {
      setVocabulary((prev) => {
        const next = prev.map((v) =>
          v.id === wordId ? { ...v, mastered } : v
        );
        if (!user) {
          localStorage.setItem(LS_KEYS.vocab, JSON.stringify(next));
        }
        return next;
      });
      if (user) {
        toggleVocabularyMastered(user.uid, wordId, mastered).catch(() => {});
      }
    },
    [user]
  );

  const handleDeleteVocabulary = useCallback(
    (wordId: string) => {
      setVocabulary((prev) => {
        const next = prev.filter((v) => v.id !== wordId);
        if (!user) {
          localStorage.setItem(LS_KEYS.vocab, JSON.stringify(next));
        }
        return next;
      });
      if (user) {
        deleteVocabularyEntry(user.uid, wordId).catch(() => {});
      }
    },
    [user]
  );

  const handleSelectDialect = useCallback(
    (dialectId: string) => {
      const target = allDialects.find((d) => d.id === dialectId);
      if (!target) return;
      updatePreferences({ activeDialectId: dialectId });
      showToast(`تم التبديل إلى لهجة: ${target.name}`);

      // Update welcome greeting if conversation hasn't started yet
      setMessages((prev) => {
        if (prev.length === 1 && prev[0].id.startsWith("welcome_")) {
          return [
            makeWelcomeMessage(
              target,
              preferences.arabicLevelPercent,
              activeTopic
            ),
          ];
        }
        return prev;
      });
    },
    [
      activeTopic,
      allDialects,
      preferences.arabicLevelPercent,
      showToast,
      updatePreferences,
    ]
  );

  const handleAddCustomDialect = useCallback(
    (dialect: DialectPreset) => {
      const nextCustom = [...(preferences.customDialects || []), dialect];
      updatePreferences({
        customDialects: nextCustom,
        activeDialectId: dialect.id,
      });
      showToast(`تمت إضافة لهجة «${dialect.name}» وحفظها في ملفك`);
      setMessages((prev) => {
        if (prev.length === 1 && prev[0].id.startsWith("welcome_")) {
          return [
            makeWelcomeMessage(
              dialect,
              preferences.arabicLevelPercent,
              activeTopic
            ),
          ];
        }
        return prev;
      });
    },
    [
      activeTopic,
      preferences.arabicLevelPercent,
      preferences.customDialects,
      showToast,
      updatePreferences,
    ]
  );

  const handleRemoveCustomDialect = useCallback(
    (dialectId: string) => {
      const nextCustom = (preferences.customDialects || []).filter(
        (d) => d.id !== dialectId
      );
      const nextActive =
        preferences.activeDialectId === dialectId
          ? getDefaultDialect().id
          : preferences.activeDialectId;
      updatePreferences({
        customDialects: nextCustom,
        activeDialectId: nextActive,
      });
    },
    [preferences.activeDialectId, preferences.customDialects, updatePreferences]
  );

  const handleNewConversation = useCallback(() => {
    stopAllAudioPlayback();
    const id = makeId("conv");
    const thread: ConversationThread = {
      id,
      title: "مُحادثة جديدة",
      dialectId: activeDialect.id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setConversations((prev) => {
      const next = [thread, ...prev];
      if (!user) localStorage.setItem(LS_KEYS.threads, JSON.stringify(next));
      return next;
    });
    if (user) {
      upsertConversation(user.uid, thread).catch(() => {});
    }
    setActiveConversationId(id);
    setMessages([
      makeWelcomeMessage(
        activeDialect,
        preferences.arabicLevelPercent,
        activeTopic
      ),
    ]);
    setVocabAttempts({});
    lastAskedWordRef.current = undefined;
  }, [activeDialect, activeTopic, preferences.arabicLevelPercent, user]);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((t) => t.id !== id);
        if (!user) {
          localStorage.setItem(LS_KEYS.threads, JSON.stringify(next));
          localStorage.removeItem(`${LS_KEYS.messagesPrefix}${id}`);
        }
        if (activeConversationId === id && next.length > 0) {
          setActiveConversationId(next[0].id);
        }
        return next;
      });
      if (user) {
        deleteConversation(user.uid, id).catch(() => {});
      }
    },
    [activeConversationId, user]
  );

  const handleCompleteEvaluation = useCallback(
    (newPercent: number) => {
      const clamped = clampPercent(newPercent);
      const freshTopic = pickDailyTopic(clamped);
      const today = getTodayDateKey();
      const meta = getTierMetadata(clamped);
      const shouldShowTutorial = !preferences.hasSeenTutorial;

      updatePreferences({
        arabicLevelPercent: clamped,
        hasCompletedEvaluation: true,
        currentTopic: freshTopic,
        lastTopicDate: today,
      });
      setLevelModalOpen(false);
      showToast(`Level set: ${meta.labelEn} (${meta.labelAr}) · ${clamped}%`);

      if (shouldShowTutorial) {
        setTutorialModalOpen(true);
      }

      // Refresh opening message if conversation hasn't started yet
      setMessages((prev) => {
        if (prev.length === 1 && prev[0].id.startsWith("welcome_")) {
          return [makeWelcomeMessage(activeDialect, clamped, freshTopic)];
        }
        return prev;
      });
    },
    [activeDialect, preferences.hasSeenTutorial, showToast, updatePreferences]
  );

  const handleCloseTutorial = useCallback(() => {
    setTutorialModalOpen(false);
    if (!preferences.hasSeenTutorial) {
      updatePreferences({ hasSeenTutorial: true });
    }
  }, [preferences.hasSeenTutorial, updatePreferences]);

  const handleStartExercise = useCallback((filterType?: ExerciseType) => {
    setExerciseFilterType(filterType);
    setExerciseModalOpen(true);
  }, []);

  const handleCompleteExercise = useCallback(
    (score: number, total: number) => {
      const today = getTodayDateKey();
      const prevPercent = clampPercent(preferences.arabicLevelPercent);
      // Gentle +1% or +2% boost for completing exercises
      const boost = score >= Math.ceil(total * 0.6) ? 2 : score > 0 ? 1 : 0;
      const nextPercent = clampPercent(prevPercent + boost);
      const prevTier = getTierFromPercent(prevPercent);
      const nextTier = getTierFromPercent(nextPercent);

      updatePreferences({
        lastExercisePromptDate: today,
        exercisesCompletedCount: (preferences.exercisesCompletedCount || 0) + 1,
        arabicLevelPercent: nextPercent,
      });
      setExerciseModalOpen(false);
      setExerciseFilterType(undefined);

      if (nextTier !== prevTier) {
        const meta = PROFICIENCY_TIERS[nextTier];
        showToast(`Level Up! ${meta.labelEn} (${meta.labelAr}) · ${nextPercent}%`);
      } else if (boost > 0) {
        showToast(`أحسنت! (${score}/${total}) · +${boost}% progress`);
      } else {
        showToast(`Exercise complete (${score}/${total})`);
      }
    },
    [
      preferences.arabicLevelPercent,
      preferences.exercisesCompletedCount,
      showToast,
      updatePreferences,
    ]
  );

  const handleDismissDailyExercise = useCallback(() => {
    setExerciseModalOpen(false);
    setExerciseFilterType(undefined);
    updatePreferences({ lastExercisePromptDate: getTodayDateKey() });
  }, [updatePreferences]);

  const handleRequestNewTopic = useCallback(() => {
    unlockSafariAudio();
    const nextTopic = pickDailyTopic(preferences.arabicLevelPercent, activeTopic);
    updatePreferences({
      currentTopic: nextTopic,
      lastTopicDate: getTodayDateKey(),
    });

    const hasRealChat = messagesRef.current.some(
      (m) => !m.id.startsWith("welcome_")
    );
    if (!hasRealChat) {
      setMessages([
        makeWelcomeMessage(
          activeDialect,
          preferences.arabicLevelPercent,
          nextTopic
        ),
      ]);
      showToast("Switched to a fresh topic");
      return;
    }

    const promptText =
      preferences.arabicLevelPercent < 50
        ? `Let's switch to a new topic: ${nextTopic}`
        : `لِنَنْتَقِلْ إِلَى مَوْضُوعٍ جَدِيدٍ: ${nextTopic}`;
    sendTurn({
      text: promptText,
      source: "text",
      requestNewTopic: true,
    });
  }, [
    activeDialect,
    activeTopic,
    preferences.arabicLevelPercent,
    sendTurn,
    showToast,
    updatePreferences,
  ]);

  const hasStartedChat = messages.some((m) => !m.id.startsWith("welcome_"));
  const showCompactOrb = hasStartedChat && !orbExpanded;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* ====================================================================
          TOP NAVIGATION BAR (iOS Safe-Area + Tashkeel Toggle + Sync + Drawer)
      ==================================================================== */}
      <header className="z-20 shrink-0 border-b border-sand-200 dark:border-emeraldBrand-800 bg-white/90 dark:bg-[#111B18]/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex items-center justify-between gap-2 px-3 sm:px-5 pb-2.5">
          {/* Brand Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icons/rafeeqi-logo.png"
              alt="شعار رفيقي"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-[12px] shadow-sm ring-1 ring-emeraldBrand-300/45 shrink-0 object-cover"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-display text-2xl leading-none font-bold text-emeraldBrand-800 dark:text-gold-400">
                  رفيقي
                </h1>
                <span className="hidden sm:inline-block rounded-full bg-sand-100 dark:bg-emeraldBrand-900/70 px-2 py-0.5 text-[11px] font-medium text-ink-600 dark:text-sand-300">
                  {activeDialect.name}
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-ink-500 dark:text-sand-400 truncate">
                صديقك للمحادثة العربية الحرة
              </p>
            </div>
          </div>

          {/* Right/End Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Arabic Level & Percentage Pill (opens Evaluation & Progress Modal) */}
            <button
              id="level-pill-btn"
              type="button"
              onClick={() => setLevelModalOpen(true)}
              aria-label="مستوى اللغة العربية وإعادة التقييم"
              className="inline-flex items-center gap-1.5 rounded-full border border-emeraldBrand-300/60 dark:border-emeraldBrand-700 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/60 px-2.5 py-1.5 text-xs font-bold text-emeraldBrand-800 dark:text-emeraldBrand-200 hover:border-emeraldBrand-500 transition-colors"
              title="عرض مستوى التقدم التدريجي أو إعادة اختبار الكلمات"
            >
              <Award className="h-3.5 w-3.5 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
              <span className="hidden sm:inline">{activeTierMeta.labelEn}</span>
              <span dir="ltr" className="font-mono">
                {preferences.arabicLevelPercent}%
              </span>
            </button>

            {/* Prominent Zero-Latency Tashkeel Toggle */}
            <button
              id="tashkeel-toggle-btn"
              type="button"
              onClick={() =>
                updatePreferences({
                  tashkeelEnabled: !preferences.tashkeelEnabled,
                })
              }
              aria-pressed={preferences.tashkeelEnabled}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                preferences.tashkeelEnabled
                  ? "border-emeraldBrand-700 bg-emeraldBrand-700 text-sand-50 shadow-sm"
                  : "border-sand-300 dark:border-emeraldBrand-700 bg-sand-50 dark:bg-[#192823] text-ink-700 dark:text-sand-200"
              }`}
              title="إظهار أو إخفاء حركات التشكيل فوراً لاختبار القراءة"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              <span>
                {preferences.tashkeelEnabled ? "تشكيل: مفعّل" : "تشكيل: مخفي"}
              </span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() =>
                updatePreferences({ darkMode: !preferences.darkMode })
              }
              aria-label="تبديل المظهر الليلي"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#182622] text-ink-700 dark:text-gold-300 hover:border-gold-400 transition-colors"
            >
              {preferences.darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Cloud Sync / Auth Button */}
            <button
              id="auth-sync-btn"
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label="المزامنة السحابية والحساب"
              className={`flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                user
                  ? "border-emeraldBrand-500/40 bg-emeraldBrand-50 dark:bg-emeraldBrand-900/50 text-emeraldBrand-700 dark:text-emeraldBrand-200"
                  : "border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#182622] text-ink-600 dark:text-sand-300 hover:border-gold-400"
              }`}
            >
              {user ? (
                <Cloud className="h-4 w-4 text-emeraldBrand-600 dark:text-emeraldBrand-300" />
              ) : (
                <CloudOff className="h-4 w-4 text-gold-500" />
              )}
              <span className="hidden md:inline">
                {user ? "متزامن" : "مزامنة"}
              </span>
            </button>

            {/* Three-line Hamburger Menu Button (☰) — Always Visible on All Devices */}
            <button
              id="rafeeqi-menu-btn"
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth >= 1024) {
                  setDesktopSidebarOpen((v) => !v);
                } else {
                  setMobileDrawerOpen((v) => !v);
                }
              }}
              aria-label="فتح القائمة (المفردات، التمارين، المحادثات، الإعدادات)"
              title="القائمة · Menu"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#102B31] text-emeraldBrand-800 dark:text-emeraldBrand-200 hover:border-emeraldBrand-500 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          OPTIONAL TOP DIALECT SWITCHER (Controlled by Settings preference)
      ==================================================================== */}
      {preferences.showDialectBarAlways && (
        <DialectSwitcher
          dialects={allDialects}
          activeDialectId={activeDialect.id}
          onSelect={handleSelectDialect}
          onOpenAddModal={() => setAddDialectOpen(true)}
          onRemoveCustomDialect={handleRemoveCustomDialect}
        />
      )}

      {/* Compact Daily Topic Strip + 1-Tap New Topic */}
      <div className="border-b border-sand-200/80 dark:border-emeraldBrand-800/80 bg-white/75 dark:bg-[#0D2227]/85 px-3 sm:px-5 py-1.5">
        <div className="mx-auto flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 rounded-md bg-emeraldBrand-50 dark:bg-emeraldBrand-900/70 px-2 py-0.5 text-[11px] font-bold text-emeraldBrand-700 dark:text-emeraldBrand-200">
              {preferences.arabicLevelPercent < 50 ? "Today's Topic" : "موضوع اليوم"}
            </span>
            <span
              dir="auto"
              className="truncate text-ink-700 dark:text-sand-200 font-medium"
            >
              {activeTopic}
            </span>
          </div>
          <button
            id="new-topic-btn"
            type="button"
            disabled={isSending}
            onClick={handleRequestNewTopic}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sand-200 dark:border-emeraldBrand-800 bg-sand-50 dark:bg-[#12333A] px-2.5 py-1 text-[11px] font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-200 hover:border-emeraldBrand-500 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className="h-3 w-3" />
            <span>
              {preferences.arabicLevelPercent < 50 ? "New Topic" : "موضوع جديد"}
            </span>
          </button>
        </div>
      </div>

      {/* ====================================================================
          MAIN RESPONSIVE WORKSPACE (iPad Split-View / iPhone Single Column)
      ==================================================================== */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Persistent iPad / Desktop Menu Sidebar (toggleable via ☰) */}
        {desktopSidebarOpen && (
          <div className="hidden lg:block lg:w-[360px] xl:w-[390px] shrink-0 h-full">
            <SidebarPanel
              vocabulary={vocabulary}
              conversations={conversations}
              dialects={allDialects}
              activeConversationId={activeConversationId}
              preferences={preferences}
              isSyncedToCloud={Boolean(user)}
              userEmail={user?.email}
              onSelectConversation={setActiveConversationId}
              onNewConversation={handleNewConversation}
              onDeleteConversation={handleDeleteConversation}
              onToggleMastered={handleToggleMastered}
              onDeleteVocabulary={handleDeleteVocabulary}
              onSpeakWord={(w) => speakReply(w)}
              onSelectDialect={handleSelectDialect}
              onOpenAddDialectModal={() => setAddDialectOpen(true)}
              onUpdatePreferences={updatePreferences}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onOpenLevelModal={() => setLevelModalOpen(true)}
              onOpenTutorialModal={() => setTutorialModalOpen(true)}
              onStartExercise={handleStartExercise}
            />
          </div>
        )}

        {/* Conversational Canvas */}
        <main className="relative flex flex-1 flex-col min-w-0 h-full">
          {/* Toast Notification */}
          {toast && (
            <div
              role="status"
              className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-full border border-gold-400/50 bg-emeraldBrand-800/95 px-4 py-2 text-xs font-semibold text-sand-50 shadow-lg backdrop-blur-sm animate-fade-up"
            >
              {toast}
            </div>
          )}

          {/* Live Scrolling Arabic Transcripts */}
          <div className="flex-1 overflow-y-auto thin-scrollbar px-3 sm:px-6 pt-4 pb-6">
            <div className="mx-auto flex max-w-3xl flex-col gap-3.5">
              {/* Optional Skippable Daily Exercise Card (press X to skip anytime) */}
              {showDailyQuizBanner && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-emeraldBrand-300/60 bg-gradient-to-l from-[#EBF8F8] to-white dark:from-emeraldBrand-900/60 dark:to-[#102B31] px-4 py-3 shadow-card animate-fade-up">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emeraldBrand-600 text-white shadow-sm">
                      <Dumbbell className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-ink-900 dark:text-sand-50">
                        التمرين اليومي جاهز · Daily Arabic Quiz Ready
                      </p>
                      <p className="text-[11px] text-ink-500 dark:text-sand-300 truncate">
                        5 quick exercises tailored to {activeTierMeta.labelEn} (
                        {preferences.arabicLevelPercent}%) — skip anytime
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartExercise(undefined)}
                      className="rounded-xl bg-emeraldBrand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emeraldBrand-700 transition-colors"
                    >
                      ابدأ · Start
                    </button>
                    <button
                      type="button"
                      onClick={handleDismissDailyExercise}
                      aria-label="تخطي التمرين اليومي"
                      title="Skip for today"
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-sand-200/70 dark:hover:bg-emeraldBrand-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  dialectName={activeDialect.name}
                  tashkeelEnabled={preferences.tashkeelEnabled}
                  savedWordKeys={savedWordKeys}
                  vocabAttempts={vocabAttempts}
                  isSpeakingThis={speakingMessageId === msg.id}
                  onAskWordMeaning={handleAskWordMeaning}
                  onSaveWord={handleSaveWord}
                  onSpeakText={(text, id) => speakReply(text, id)}
                />
              ))}

              {/* Real-time interim speech transcripts (Gemini Live Mode) */}
              {liveDraftUser && (
                <div className="flex justify-start animate-fade-up">
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-emeraldBrand-700/75 px-4 py-2.5 text-sand-50">
                    <p className="arabic-prose text-base opacity-95">
                      {liveDraftUser}
                    </p>
                  </div>
                </div>
              )}
              {liveDraftAssistant && (
                <div className="flex justify-end animate-fade-up">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-gold-400/40 bg-white/90 dark:bg-[#16221E] px-4 py-3">
                    <p className="arabic-prose text-[18px] text-ink-900 dark:text-sand-50">
                      {liveDraftAssistant}
                    </p>
                  </div>
                </div>
              )}

              {/* Subtle thinking indicator for typed messages */}
              {isSending && !voice.isActive && (
                <div className="flex justify-end animate-fade-up">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-sand-200 dark:border-emeraldBrand-800 bg-white dark:bg-[#16221E] px-4 py-3 text-xs text-ink-500 dark:text-sand-300">
                    <span className="h-2 w-2 rounded-full bg-gold-500 animate-bounce [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 rounded-full bg-gold-500 animate-bounce [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 rounded-full bg-gold-500 animate-bounce" />
                    <span className="mr-1">رفيقي يكتب بالتشكيل الكامل...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Central Hands-Free Voice Orb Dock */}
          <div className="relative shrink-0 border-t border-sand-200/80 dark:border-emeraldBrand-800/80 bg-gradient-to-b from-sand-50/80 to-white/95 dark:from-[#101916]/90 dark:to-[#131E1B]">
            {hasStartedChat && (
              <button
                type="button"
                onClick={() => setOrbExpanded((v) => !v)}
                aria-label={orbExpanded ? "تصغير زر الصوت" : "تكبير زر الصوت"}
                className="absolute top-2 left-3 rounded-lg p-1.5 text-ink-400 hover:bg-sand-200/60 dark:hover:bg-emeraldBrand-900 transition-colors"
              >
                {orbExpanded ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}

            <VoiceOrb
              state={voice.sessionState}
              audioLevel={voice.audioLevel}
              voiceMode={preferences.voiceMode}
              isWakeLocked={isWakeLocked}
              compact={showCompactOrb}
              onToggle={voice.toggleSession}
              onToggleMode={() =>
                updatePreferences({
                  voiceMode: preferences.voiceMode === "vad" ? "live" : "vad",
                })
              }
            />

            {voice.errorMessage && (
              <p className="pb-2 text-center text-xs text-red-600 dark:text-red-400 px-4">
                {voice.errorMessage}
              </p>
            )}
          </div>

          {/* Seamless Typing Fallback Bar (Always Accessible) */}
          <ChatInputBar
            disabled={isSending}
            voiceActive={voice.isActive}
            onSend={(text) => {
              unlockSafariAudio();
              sendTurn({ text, source: "text" });
            }}
            onVoiceQuickToggle={voice.toggleSession}
          />
        </main>
      </div>

      {/* ====================================================================
          MOBILE SLIDE-OVER DRAWER (iPhone Vocabulary, History & Settings)
      ==================================================================== */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-[88vw] max-w-sm shadow-2xl">
            <SidebarPanel
              vocabulary={vocabulary}
              conversations={conversations}
              dialects={allDialects}
              activeConversationId={activeConversationId}
              preferences={preferences}
              isSyncedToCloud={Boolean(user)}
              userEmail={user?.email}
              onSelectConversation={setActiveConversationId}
              onNewConversation={handleNewConversation}
              onDeleteConversation={handleDeleteConversation}
              onToggleMastered={handleToggleMastered}
              onDeleteVocabulary={handleDeleteVocabulary}
              onSpeakWord={(w) => speakReply(w)}
              onSelectDialect={handleSelectDialect}
              onOpenAddDialectModal={() => {
                setMobileDrawerOpen(false);
                setAddDialectOpen(true);
              }}
              onUpdatePreferences={updatePreferences}
              onOpenAuthModal={() => {
                setMobileDrawerOpen(false);
                setAuthModalOpen(true);
              }}
              onOpenLevelModal={() => {
                setMobileDrawerOpen(false);
                setLevelModalOpen(true);
              }}
              onOpenTutorialModal={() => {
                setMobileDrawerOpen(false);
                setTutorialModalOpen(true);
              }}
              onStartExercise={(t) => {
                setMobileDrawerOpen(false);
                handleStartExercise(t);
              }}
              onCloseMobile={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Progressive Arabic Word-Matching Level Evaluation Modal */}
      <LevelEvaluationModal
        open={levelModalOpen}
        currentPercent={preferences.arabicLevelPercent}
        hasCompletedBefore={preferences.hasCompletedEvaluation}
        onComplete={handleCompleteEvaluation}
        onClose={() => setLevelModalOpen(false)}
      />

      {/* First-Time & Replayable Interactive Tutorial Walkthrough */}
      <TutorialModal
        open={tutorialModalOpen}
        onClose={handleCloseTutorial}
      />

      {/* Skippable Daily Arabic Exercises / Quiz Modal */}
      <DailyExerciseModal
        open={exerciseModalOpen}
        tier={activeTierMeta.id}
        tashkeelEnabled={preferences.tashkeelEnabled}
        filterType={exerciseFilterType}
        onComplete={handleCompleteExercise}
        onDismiss={handleDismissDailyExercise}
      />

      {/* Custom Dialect (+) Modal */}
      <AddDialectModal
        open={addDialectOpen}
        onClose={() => setAddDialectOpen(false)}
        onSave={handleAddCustomDialect}
      />

      {/* Firebase Cross-Device Sync Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
