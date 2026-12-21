export type VoiceEngineMode = "vad" | "live";

export type VoiceSessionState =
  | "idle"
  | "connecting"
  | "listening"
  | "hearing"
  | "thinking"
  | "speaking"
  | "error";

export type ProficiencyTier = "beginner" | "intermediate" | "fluent" | "expert";

export type ConversationFocus =
  | "daily"
  | "classical"
  | "academic"
  | "travel";

export interface ShamelaBookPlugin {
  id: string;
  titleAr: string;
  authorAr: string;
  titleEn: string;
  category: string;
  isCustom?: boolean;
}

export interface TierMetadata {
  id: ProficiencyTier;
  labelEn: string;
  labelAr: string;
  minPercent: number;
  maxPercent: number;
  summary: string;
}

export interface InlineWordDefinition {
  word: string;
  englishTranslation: string;
  arabicMeaning: string;
  partOfSpeech?: string;
  root?: string;
  usageNote?: string;
}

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
  /** Optional tier upgrade notice attached to this turn */
  tierUpgradedTo?: ProficiencyTier;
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
  /** Arabic explanation or dictionary translation */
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
  /** Whether to show the dialect switcher strip above chat at all times (otherwise managed in Settings) */
  showDialectBarAlways: boolean;
  /** User's chosen learning focus */
  conversationFocus: ConversationFocus;
  /** Optional destination country when focus is "travel" */
  travelCountry: string;
  /** Maktabah Shamela classical books plugin toggle & selected book IDs + custom books */
  shamelaEnabled: boolean;
  selectedShamelaBookIds: string[];
  customShamelaBooks: ShamelaBookPlugin[];
  voiceMode: VoiceEngineMode;
  voiceName: string;
  autoSpeak: boolean;
  vadSilenceMs: number;
  darkMode: boolean;
  customDialects: DialectPreset[];
  /** Gradual Arabic proficiency percentage (0-100%) */
  arabicLevelPercent: number;
  /** Whether the user has completed (or dismissed) the initial matching evaluation */
  hasCompletedEvaluation: boolean;
  /** Whether the user has seen the first-time tutorial walkthrough */
  hasSeenTutorial: boolean;
  /** Active conversation topic (rotates daily or on user request) */
  currentTopic: string;
  /** Whether Rafeeqi should stick closely to Today's Topic (true) or stay flexible (false) */
  stickToTopic: boolean;
  /** YYYY-MM-DD of the last daily topic rotation */
  lastTopicDate: string;
  /** YYYY-MM-DD of the last daily exercise completed or dismissed */
  lastExercisePromptDate: string;
  /** Total daily exercises completed */
  exercisesCompletedCount: number;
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
  /** Current user Arabic mastery percentage (0-100) */
  arabicLevelPercent: number;
  /** Active conversation focus track */
  conversationFocus?: ConversationFocus;
  travelCountry?: string;
  /** Active Maktabah Shamela books influencing classical reading practice */
  shamelaBooks?: ShamelaBookPlugin[];
  /** Current daily or user-requested topic */
  currentTopic?: string;
  /** True = stick closely to Today's Topic (without restricting user); False = flexible */
  stickToTopic?: boolean;
  /** If the user explicitly clicked "New Topic" */
  requestNewTopic?: boolean;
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
  /** Small gradual percentage increase judged by Rafeeqi (0-3 max per turn) */
  progressDelta?: number;
  /** Active or newly introduced conversation topic */
  activeTopic?: string;
}
