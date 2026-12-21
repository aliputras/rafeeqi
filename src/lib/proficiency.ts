import type { DialectPreset, ProficiencyTier, TierMetadata } from "@/types/rafeeqi";

/**
 * Four-tier gradual percentage model:
 * - Beginner:     0% – 49%
 * - Intermediate: 50% – 69%
 * - Fluent:       70% – 98%
 * - Expert:       99% – 100% (keeps 1% room for English word equivalents / clarification)
 */
export const PROFICIENCY_TIERS: Record<ProficiencyTier, TierMetadata> = {
  beginner: {
    id: "beginner",
    labelEn: "Beginner",
    labelAr: "مبتدئ",
    minPercent: 0,
    maxPercent: 49,
    summary:
      "Starts in English while gently inviting you to speak Arabic word by word, with fresh daily topics.",
  },
  intermediate: {
    id: "intermediate",
    labelEn: "Intermediate",
    labelAr: "متوسط",
    minPercent: 50,
    maxPercent: 69,
    summary:
      "Balanced Arabic & English (~50–69% Arabic) with gradually richer topics and natural phrasing.",
  },
  fluent: {
    id: "fluent",
    labelEn: "Fluent",
    labelAr: "طليق",
    minPercent: 70,
    maxPercent: 98,
    summary:
      "Mostly Arabic immersion (70–98% Arabic) to build effortless spoken rhythm and nuanced vocabulary.",
  },
  expert: {
    id: "expert",
    labelEn: "Expert",
    labelAr: "خبير",
    minPercent: 99,
    maxPercent: 100,
    summary:
      "Full Arabic fluency (99–100%) with 1% space to ask for an English equivalent or clarification anytime.",
  },
};

export const TIER_ORDER: ProficiencyTier[] = [
  "beginner",
  "intermediate",
  "fluent",
  "expert",
];

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getTierFromPercent(percent: number): ProficiencyTier {
  const p = clampPercent(percent);
  if (p <= 49) return "beginner";
  if (p <= 69) return "intermediate";
  if (p <= 98) return "fluent";
  return "expert";
}

export function getTierMetadata(percent: number): TierMetadata {
  return PROFICIENCY_TIERS[getTierFromPercent(percent)];
}

/**
 * Prevents sudden huge leaps — caps per-turn progression to at most +3% (or +2% in Fluent/Expert).
 */
export function clampProgressDelta(
  currentPercent: number,
  rawDelta: number | undefined
): number {
  if (!rawDelta || !Number.isFinite(rawDelta) || rawDelta <= 0) return 0;
  const maxStep = currentPercent >= 70 ? 2 : 3;
  const step = Math.min(maxStep, Math.max(0, Math.round(rawDelta)));
  return Math.min(step, 100 - clampPercent(currentPercent));
}

export interface EvaluationPair {
  id: string;
  arabic: string;
  english: string;
}

export interface EvaluationRound {
  round: number;
  title: string;
  difficultyLabel: string;
  weight: number;
  pairs: EvaluationPair[];
}

/**
 * 4-round progressive Arabic-to-English word matching assessment.
 * Kicks up difficulty smoothly from Beginner basics -> Intermediate -> Fluent -> Expert literary.
 */
export const EVALUATION_ROUNDS: EvaluationRound[] = [
  {
    round: 1,
    title: "Round 1 · Everyday Essentials",
    difficultyLabel: "Beginner",
    weight: 1,
    pairs: [
      { id: "r1-1", arabic: "مَاءٌ", english: "Water" },
      { id: "r1-2", arabic: "بَيْتٌ", english: "House" },
      { id: "r1-3", arabic: "شُكْرًا", english: "Thank you" },
      { id: "r1-4", arabic: "صَدِيقٌ", english: "Friend" },
    ],
  },
  {
    round: 2,
    title: "Round 2 · Daily Conversation",
    difficultyLabel: "Elementary → Intermediate",
    weight: 1.5,
    pairs: [
      { id: "r2-1", arabic: "يَسْتَيْقِظُ", english: "To wake up" },
      { id: "r2-2", arabic: "مَكْتَبَةٌ", english: "Library" },
      { id: "r2-3", arabic: "مُمْتِعٌ", english: "Enjoyable" },
      { id: "r2-4", arabic: "أَحْيَانًا", english: "Sometimes" },
    ],
  },
  {
    round: 3,
    title: "Round 3 · Expressive & Abstract",
    difficultyLabel: "Intermediate → Fluent",
    weight: 2,
    pairs: [
      { id: "r3-1", arabic: "يَتَأَمَّلُ", english: "To contemplate" },
      { id: "r3-2", arabic: "مُثَابَرَةٌ", english: "Perseverance" },
      { id: "r3-3", arabic: "تَجْرِبَةٌ", english: "Experience" },
      { id: "r3-4", arabic: "رَغْمَ ذَلِكَ", english: "Despite that" },
    ],
  },
  {
    round: 4,
    title: "Round 4 · Nuanced & Literary",
    difficultyLabel: "Fluent → Expert",
    weight: 2.5,
    pairs: [
      { id: "r4-1", arabic: "اسْتِشْرَافٌ", english: "Foresight" },
      { id: "r4-2", arabic: "بَدِيهَةٌ", english: "Quick wit / Intuition" },
      { id: "r4-3", arabic: "مُفَارَقَةٌ", english: "Paradox / Irony" },
      { id: "r4-4", arabic: "يَتَبَلْوَرُ", english: "To crystallize / Take shape" },
    ],
  },
];

/**
 * Converts weighted matching accuracy into a realistic starting percentage (0-99%).
 * Leaves 100% to be earned through live conversation, and maps cleanly into all 4 tiers.
 */
export function calculateEvaluationPercent(
  firstTryMatchesByRound: number[]
): number {
  let earned = 0;
  let total = 0;

  EVALUATION_ROUNDS.forEach((round, idx) => {
    const correct = Math.max(
      0,
      Math.min(round.pairs.length, firstTryMatchesByRound[idx] || 0)
    );
    earned += correct * round.weight;
    total += round.pairs.length * round.weight;
  });

  if (total === 0) return 0;
  const ratio = earned / total;

  // Map 0 -> 0%, and perfect score -> 99% (Expert tier entry, leaving 1% room)
  return clampPercent(Math.round(ratio * 99));
}

export const DAILY_TOPICS_BY_TIER: Record<ProficiencyTier, string[]> = {
  beginner: [
    "Morning coffee & daily routine (الروتين الصباحي)",
    "Favorite foods & ordering at a cafe (الطعام والمقهى)",
    "Introducing yourself & hobbies (الهوايات)",
    "Weather & weekend plans (الطقس وعطلة نهاية الأسبوع)",
    "Family & close friends (العائلة والأصدقاء)",
    "Shopping & colors (التسوق)",
  ],
  intermediate: [
    "Memorable travel stories (قصص السفر)",
    "Work-life balance & productivity (التوازن في الحياة)",
    "Books, movies & podcasts you enjoyed (الكتب والأفلام)",
    "Cooking a traditional meal (الطبخ والأكلات الشعبية)",
    "Learning new habits & goals (العادات والأهداف)",
  ],
  fluent: [
    "How technology reshapes human connection (التقنية والعلاقات الإنسانية)",
    "Cultural idioms & regional humor (الأمثال الشعبية والثقافة)",
    "City life vs. quiet nature retreats (المدينة والطبيعة)",
    "Decision-making under uncertainty (اتخاذ القرارات)",
  ],
  expert: [
    "تأثير الذكاء الاصطناعي على الإبداع الأدبي واللغوي",
    "جماليات البلاغة العربية في الحياة المعاصرة",
    "الفلسفة اليومية: كيف نصنع المعنى في تفاصيل الروتين؟",
    "تطور اللهجات العربية وعلاقتها بالفصحى عبر العصور",
  ],
};

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function pickDailyTopic(
  percent: number,
  excludeTopic?: string
): string {
  const tier = getTierFromPercent(percent);
  const pool = DAILY_TOPICS_BY_TIER[tier];
  const filtered = excludeTopic ? pool.filter((t) => t !== excludeTopic) : pool;
  const list = filtered.length > 0 ? filtered : pool;
  // Deterministic daily seed unless rotating manually
  if (!excludeTopic) {
    const daySeed = Number(getTodayDateKey().replace(/-/g, ""));
    return list[daySeed % list.length];
  }
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Generates an opening message adapted to the user's percentage tier without repetitive formal addresses.
 */
export function buildOpeningMessage(
  percent: number,
  dialect: DialectPreset,
  topic: string
): string {
  const tier = getTierFromPercent(percent);

  if (tier === "beginner") {
    if (percent === 0) {
      return `Hey! Today's topic is **${topic}**. We'll start completely in English so you're comfortable, and I'll gently invite you to try a few Arabic words along the way. What's the first thing you usually do after waking up? (Or tell me any other topic you'd rather chat about!)`;
    }
    return `Let's jump right in! Today's topic is **${topic}**. Feel free to answer in English and mix in any Arabic words you know — for example, you can try «قَهْوَةٌ» or «يَوْمِي». How is your day going so far, or would you like to pick a different topic?`;
  }

  if (tier === "intermediate") {
    return `مَوْضُوعُنَا الْيَوْمَ: **${topic}**. Let's aim for about half Arabic and half English — تَقْدِرُ تَبْدَأَ بِالْعَرَبِيَّةِ وَتُكْمِلَ بِالإِنْجِلِيزِيَّةِ مَتَى احْتَجْتَ. What's your take on this topic?`;
  }

  if (tier === "fluent") {
    return `مَوْضُوعُ الْيَوْمِ هُوَ: **${topic}**. مَا رَأْيُكَ فِيهِ؟ أَخْبِرْنِي بِتَجْرِبَتِكَ بِالْعَرَبِيَّةِ، وَإِنْ أَحْبَبْتَ تَغْيِيرَ الْمَوْضُوعِ فَقُلْ لِي فَوْرًا.`;
  }

  return `${dialect.greetingWithTashkeel}\n\nمَوْضُوعُ الْيَوْمِ: **${topic}** — أَوِ اخْتَرْ أَيَّ مَوْضُوعٍ يُثِيرُ فُضُولَكَ الْآنَ.`;
}
