export type VoiceEngineMode = "vad" | "live";

export type VoiceSessionState =
  | "idle"
  | "connecting"
  | "listening"
  | "hearing"
  | "thinking"
  | "speaking"
  | "error";

export interface DialectPreset {
  id: string;
  name: string;
  englishName: string;
  description: string;
  systemGuidance: string;
  greetingWithTashkeel: string;
  speechLang: string;
  isCustom?: boolean;
  createdAt?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  /** Full Arabic text with Tashkeel (for assistant) or user transcript/input */
  content: string;
  dialectId: string;
  createdAt: number;
  source?: "voice" | "text" | "word-lookup";
  /** Optional metadata returned by Rafeeqi when defining a word */
  definedWord?: string;
  definitionSummary?: string;
  definitionAttemptUsed?: 1 | 2 | 3;
  /** Optional warm subtle phrasing tip */
  gentleTip?: string;
}

export interface ConversationThread {
  id: string;
  title: string;
  dialectId: string;
  createdAt: number;
  updatedAt: number;
  lastMessagePreview?: string;
}

export interface VocabularyEntry {
  id: string;
  /** Word with full Tashkeel as encountered in conversation */
  word: string;
  /** Normalized unvoweled key for deduplication and search */
  wordPlain: string;
  /** Arabic explanation from Rafeeqi */
  explanation: string;
  /** Example sentence or source bubble context */
  contextSentence: string;
  dialectId: string;
  dialectName: string;
  mastered: boolean;
  createdAt: number;
}

export interface UserPreferences {
  tashkeelEnabled: boolean;
  activeDialectId: string;
  voiceMode: VoiceEngineMode;
  voiceName: string;
  autoSpeak: boolean;
  vadSilenceMs: number;
  darkMode: boolean;
  customDialects: DialectPreset[];
}

export interface ChatApiRequest {
  message?: string;
  audioBase64?: string;
  audioMimeType?: string;
  dialect: DialectPreset;
  history: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
  /** Tracks how many Arabic explanation attempts have already been given per normalized word */
  vocabAttempts: Record<string, number>;
  /** When the user tapped a specific word or followed up on one */
  activeLookupWord?: string;
  activeLookupAttempt?: number;
}

export interface ChatApiResponse {
  userTranscript?: string;
  reply: string;
  definedWord?: string;
  definitionSummary?: string;
  definitionAttemptUsed?: 1 | 2 | 3;
  gentleTip?: string;
}
