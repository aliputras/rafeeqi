import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  limit,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import type {
  ChatMessage,
  ConversationThread,
  UserPreferences,
  VocabularyEntry,
} from "@/types/rafeeqi";

export const DEFAULT_PREFERENCES: UserPreferences = {
  tashkeelEnabled: true,
  activeDialectId: "fusha",
  showDialectBarAlways: false,
  conversationFocus: "daily",
  travelCountry: "",
  shamelaEnabled: false,
  selectedShamelaBookIds: ["riyad-al-salihin", "muqaddimah-ibn-khaldun"],
  customShamelaBooks: [],
  voiceMode: "vad",
  voiceName: "Aoede",
  autoSpeak: true,
  vadSilenceMs: 1250,
  darkMode: false,
  customDialects: [],
  arabicLevelPercent: 0,
  hasCompletedEvaluation: false,
  hasSeenTutorial: false,
  currentTopic: "",
  stickToTopic: true,
  lastTopicDate: "",
  lastExercisePromptDate: "",
  exercisesCompletedCount: 0,
};

// ============================================================================
// User Preferences & Custom Dialects Sync
// ============================================================================

export function subscribeUserPreferences(
  uid: string,
  onUpdate: (prefs: UserPreferences) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const ref = doc(db, "users", uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(DEFAULT_PREFERENCES);
        return;
      }
      const data = snap.data() as Partial<UserPreferences>;
      onUpdate({
        ...DEFAULT_PREFERENCES,
        ...data,
        customDialects: Array.isArray(data.customDialects) ? data.customDialects : [],
      });
    },
    (error) => {
      console.error("[Firestore] Preferences subscription error:", error);
    }
  );
}

export async function saveUserPreferences(
  uid: string,
  partial: Partial<UserPreferences>
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const ref = doc(db, "users", uid);
  await setDoc(ref, { ...partial, updatedAt: Date.now() }, { merge: true });
}

// ============================================================================
// Conversations & Messages Sync
// ============================================================================

export function subscribeConversations(
  uid: string,
  onUpdate: (threads: ConversationThread[]) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, "users", uid, "conversations"),
    orderBy("updatedAt", "desc"),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const threads: ConversationThread[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ConversationThread, "id">),
      }));
      onUpdate(threads);
    },
    (error) => {
      console.error("[Firestore] Conversations subscription error:", error);
    }
  );
}

export async function upsertConversation(
  uid: string,
  thread: ConversationThread
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const ref = doc(db, "users", uid, "conversations", thread.id);
  await setDoc(
    ref,
    {
      title: thread.title,
      dialectId: thread.dialectId,
      createdAt: thread.createdAt,
      updatedAt: thread.updatedAt,
      lastMessagePreview: thread.lastMessagePreview || "",
    },
    { merge: true }
  );
}

export async function deleteConversation(
  uid: string,
  conversationId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, "users", uid, "conversations", conversationId));
}

export function subscribeMessages(
  uid: string,
  conversationId: string,
  onUpdate: (messages: ChatMessage[]) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, "users", uid, "conversations", conversationId, "messages"),
    orderBy("createdAt", "asc"),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ChatMessage[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatMessage, "id">),
      }));
      onUpdate(items);
    },
    (error) => {
      console.error("[Firestore] Messages subscription error:", error);
    }
  );
}

export async function saveMessage(
  uid: string,
  conversationId: string,
  message: ChatMessage
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const ref = doc(
    db,
    "users",
    uid,
    "conversations",
    conversationId,
    "messages",
    message.id
  );
  // Strip undefined properties before Firestore write
  const payload: Record<string, unknown> = {
    role: message.role,
    content: message.content,
    dialectId: message.dialectId,
    createdAt: message.createdAt,
  };
  if (message.source) payload.source = message.source;
  if (message.definedWord) payload.definedWord = message.definedWord;
  if (message.definitionSummary) payload.definitionSummary = message.definitionSummary;
  if (message.definitionAttemptUsed) {
    payload.definitionAttemptUsed = message.definitionAttemptUsed;
  }
  if (message.gentleTip) payload.gentleTip = message.gentleTip;
  if (message.tierUpgradedTo) payload.tierUpgradedTo = message.tierUpgradedTo;

  await setDoc(ref, payload, { merge: true });
}

// ============================================================================
// Vocabulary Notebook Sync
// ============================================================================

export function subscribeVocabulary(
  uid: string,
  onUpdate: (entries: VocabularyEntry[]) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, "users", uid, "vocabulary"),
    orderBy("createdAt", "desc"),
    limit(300)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: VocabularyEntry[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VocabularyEntry, "id">),
      }));
      onUpdate(entries);
    },
    (error) => {
      console.error("[Firestore] Vocabulary subscription error:", error);
    }
  );
}

export async function saveVocabularyEntry(
  uid: string,
  entry: VocabularyEntry
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const ref = doc(db, "users", uid, "vocabulary", entry.id);
  await setDoc(
    ref,
    {
      word: entry.word,
      wordPlain: entry.wordPlain,
      explanation: entry.explanation,
      contextSentence: entry.contextSentence,
      dialectId: entry.dialectId,
      dialectName: entry.dialectName,
      mastered: entry.mastered,
      createdAt: entry.createdAt,
    },
    { merge: true }
  );
}

export async function toggleVocabularyMastered(
  uid: string,
  wordId: string,
  mastered: boolean
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await updateDoc(doc(db, "users", uid, "vocabulary", wordId), { mastered });
}

export async function deleteVocabularyEntry(
  uid: string,
  wordId: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, "users", uid, "vocabulary", wordId));
}
