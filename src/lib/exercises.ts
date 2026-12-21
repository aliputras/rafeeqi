import type { ProficiencyTier } from "@/types/rafeeqi";

export type ExerciseType =
  | "match-translation"
  | "fill-blank"
  | "synonym-antonym"
  | "match-definition"
  | "definition-to-word";

export interface MatchExerciseItem {
  id: string;
  type: "match-translation" | "match-definition";
  tier: ProficiencyTier;
  titleAr: string;
  titleEn: string;
  pairs: Array<{ id: string; left: string; right: string }>;
}

export interface ChoiceExerciseItem {
  id: string;
  type: "fill-blank" | "synonym-antonym" | "definition-to-word";
  tier: ProficiencyTier;
  titleAr: string;
  titleEn: string;
  promptAr: string;
  promptEn?: string;
  options: string[];
  correctAnswer: string;
  /** Allows typing the Arabic word directly in definition-to-word mode */
  allowTyping?: boolean;
  explanationAr: string;
}

export type ExerciseItem = MatchExerciseItem | ChoiceExerciseItem;

export const EXERCISE_CATEGORIES: Array<{
  type: ExerciseType;
  labelAr: string;
  labelEn: string;
  description: string;
}> = [
  {
    type: "match-translation",
    labelAr: "مطابقة الكلمة بالترجمة",
    labelEn: "Match Word & Translation",
    description: "Pair Arabic vocabulary with its English meaning.",
  },
  {
    type: "fill-blank",
    labelAr: "املأ الفراغ (الصرف والتشكيل)",
    labelEn: "Fill in the Blank (Grammar & Tashkeel)",
    description: "Choose the right grammatical form, sarf, or vowel mark.",
  },
  {
    type: "synonym-antonym",
    labelAr: "المرادفات والأضداد",
    labelEn: "Synonyms & Antonyms",
    description: "Build rich Arabic vocabulary through synonyms and opposites.",
  },
  {
    type: "match-definition",
    labelAr: "مطابقة الكلمة بالتعريف العربي",
    labelEn: "Match Word & Arabic Definition",
    description: "Connect Arabic words directly to their Arabic explanations.",
  },
  {
    type: "definition-to-word",
    labelAr: "اختر أو اكتب الكلمة من التعريف",
    labelEn: "Definition → Choose or Write Word",
    description: "Read a definition and pick or type the exact Arabic word.",
  },
];

const EXERCISE_BANK: ExerciseItem[] = [
  // ================= MATCH TRANSLATION =================
  {
    id: "mt-beg-1",
    type: "match-translation",
    tier: "beginner",
    titleAr: "طابق الكلمة بترجمتها",
    titleEn: "Match Word with Translation",
    pairs: [
      { id: "a", left: "قَهْوَةٌ", right: "Coffee" },
      { id: "b", left: "كِتَابٌ", right: "Book" },
      { id: "c", left: "صَبَاحٌ", right: "Morning" },
      { id: "d", left: "سَعِيدٌ", right: "Happy" },
    ],
  },
  {
    id: "mt-int-1",
    type: "match-translation",
    tier: "intermediate",
    titleAr: "طابق الكلمة بترجمتها",
    titleEn: "Match Word with Translation",
    pairs: [
      { id: "a", left: "فُرْصَةٌ", right: "Opportunity" },
      { id: "b", left: "يُحَاوِلُ", right: "To try" },
      { id: "c", left: "ذِكْرَيَاتٌ", right: "Memories" },
      { id: "d", left: "بِسُهُولَةٍ", right: "Easily" },
    ],
  },
  {
    id: "mt-flu-1",
    type: "match-translation",
    tier: "fluent",
    titleAr: "طابق الكلمة بترجمتها",
    titleEn: "Match Word with Translation",
    pairs: [
      { id: "a", left: "مُثَابَرَةٌ", right: "Perseverance" },
      { id: "b", left: "تَنَاقُضٌ", right: "Contradiction" },
      { id: "c", left: "يَسْتَنْتِجُ", right: "To deduce" },
      { id: "d", left: "بَصِيرَةٌ", right: "Insight" },
    ],
  },
  {
    id: "mt-exp-1",
    type: "match-translation",
    tier: "expert",
    titleAr: "طابق المفردة التراثية بترجمتها",
    titleEn: "Match Classical Word with Translation",
    pairs: [
      { id: "a", left: "اسْتِشْرَافٌ", right: "Foresight" },
      { id: "b", left: "سَجِيَّةٌ", right: "Innate disposition" },
      { id: "c", left: "تَوَاطُؤٌ", right: "Tacit agreement / Collusion" },
      { id: "d", left: "فَصَاحَةٌ", right: "Eloquence" },
    ],
  },

  // ================= FILL IN THE BLANK (GRAMMAR / TASHKEEL / SARF) =================
  {
    id: "fb-beg-1",
    type: "fill-blank",
    tier: "beginner",
    titleAr: "املأ الفراغ بالصيغة الصحيحة",
    titleEn: "Fill in the Blank (Form & Tashkeel)",
    promptAr: "أَنَا _____ القَهْوَةَ كُلَّ صَبَاحٍ.",
    promptEn: "Choose the correct present-tense verb for 'I drink':",
    options: ["أَشْرَبُ", "تَشْرَبُ", "يَشْرَبُونَ", "شَرِبُوا"],
    correctAnswer: "أَشْرَبُ",
    explanationAr: "مَعَ الضَّمِيرِ «أَنَا» نَسْتَخْدِمُ المُضَارِعَ المَبْدُوءَ بِالهَمْزَةِ: «أَشْرَبُ».",
  },
  {
    id: "fb-int-1",
    type: "fill-blank",
    tier: "intermediate",
    titleAr: "املأ الفراغ بالتشكيل الصحيح",
    titleEn: "Fill in the Blank (Case Ending / Tashkeel)",
    promptAr: "قَرَأْتُ _____ مُفِيدًا الْيَوْمَ.",
    promptEn: "Choose the accusative (مفعول به) form for 'a book':",
    options: ["كِتَابًا", "كِتَابٌ", "كِتَابٍ", "كِتَابُ"],
    correctAnswer: "كِتَابًا",
    explanationAr: "«كِتَابًا» مَفْعُولٌ بِهِ مَنْصُوبٌ وَعَلَامَةُ نَصْبِهِ الفَتْحَةُ (تَنْوِينُ الفَتْحِ).",
  },
  {
    id: "fb-flu-1",
    type: "fill-blank",
    tier: "fluent",
    titleAr: "املأ الفراغ بالمشتق الصحيح",
    titleEn: "Fill in the Blank (Morphology / Sarf)",
    promptAr: "لَمْ _____ الطَّالِبُ عَنِ البَحْثِ حَتَّى وَجَدَ الجَوَابَ.",
    promptEn: "Choose the jussive (مجزوم) verb after لَمْ:",
    options: ["يَتَوَقَّفْ", "يَتَوَقَّفُ", "يَتَوَقَّفَ", "تَوَقَّفَ"],
    correctAnswer: "يَتَوَقَّفْ",
    explanationAr: "أَدَاةُ الجَزْمِ «لَمْ» تَجْزِمُ الفِعْلَ المُضَارِعَ بِالسُّكُونِ: «يَتَوَقَّفْ».",
  },
  {
    id: "fb-exp-1",
    type: "fill-blank",
    tier: "expert",
    titleAr: "املأ الفراغ (نحو وبلاغة)",
    titleEn: "Fill in the Blank (Classical Grammar)",
    promptAr: "إِنَّ فِي تَدَبُّرِ كُتُبِ التُّرَاثِ _____ لِلْعَقْلِ وَاللِّسَانِ.",
    promptEn: "Choose the properly inflected noun (اسم إنّ المؤخر):",
    options: ["ثَرَاءً", "ثَرَاءٌ", "ثَرَاءٍ", "ثَرَاءُ"],
    correctAnswer: "ثَرَاءً",
    explanationAr: "«ثَرَاءً» اسْمُ «إِنَّ» مُؤَخَّرٌ مَنْصُوبٌ بِالفَتْحَةِ الظَّاهِرَةِ.",
  },

  // ================= SYNONYMS & ANTONYMS =================
  {
    id: "sa-beg-1",
    type: "synonym-antonym",
    tier: "beginner",
    titleAr: "المرادفات والأضداد",
    titleEn: "Arabic Antonym (Opposite)",
    promptAr: "مَا ضِدُّ (عَكْسُ) كَلِمَةِ «كَبِيرٌ»؟",
    promptEn: "What is the opposite of «كَبِيرٌ» (big)?",
    options: ["صَغِيرٌ", "طَوِيلٌ", "جَمِيلٌ", "سَرِيعٌ"],
    correctAnswer: "صَغِيرٌ",
    explanationAr: "ضِدُّ «كَبِيرٌ» هُوَ «صَغِيرٌ».",
  },
  {
    id: "sa-int-1",
    type: "synonym-antonym",
    tier: "intermediate",
    titleAr: "المرادفات والأضداد",
    titleEn: "Arabic Synonym",
    promptAr: "مَا مُرَادِفُ كَلِمَةِ «سَعَادَةٌ»؟",
    promptEn: "Which word means the same as «سَعَادَةٌ»?",
    options: ["بَهْجَةٌ", "حُزْنٌ", "قَلَقٌ", "تَعَبٌ"],
    correctAnswer: "بَهْجَةٌ",
    explanationAr: "«بَهْجَةٌ» وَ«سُرُورٌ» مِنْ أَجْمَلِ مُرَادِفَاتِ «سَعَادَةٌ».",
  },
  {
    id: "sa-flu-1",
    type: "synonym-antonym",
    tier: "fluent",
    titleAr: "المرادفات والأضداد",
    titleEn: "Arabic Antonym",
    promptAr: "مَا ضِدُّ كَلِمَةِ «تَوَاضُعٌ»؟",
    promptEn: "What is the antonym of «تَوَاضُعٌ»?",
    options: ["تَكَبُّرٌ", "صَبْرٌ", "كَرَمٌ", "وَقَارٌ"],
    correctAnswer: "تَكَبُّرٌ",
    explanationAr: "«التَّكَبُّرُ» وَ«الْغُرُورُ» ضِدُّ «التَّوَاضُعِ».",
  },
  {
    id: "sa-exp-1",
    type: "synonym-antonym",
    tier: "expert",
    titleAr: "المرادفات والأضداد التراثية",
    titleEn: "Classical Arabic Synonym",
    promptAr: "مَا مُرَادِفُ كَلِمَةِ «إِيجَازٌ» فِي البَلَاغَةِ؟",
    promptEn: "What is the rhetorical synonym of «إِيجَازٌ»?",
    options: ["اخْتِصَارٌ", "إِطْنَابٌ", "إِسْهَابٌ", "تَكْرَارٌ"],
    correctAnswer: "اخْتِصَارٌ",
    explanationAr: "«الإِيجَازُ» هُوَ جَمْعُ المَعَانِي الكَثِيرَةِ فِي أَلْفَاظٍ قَلِيلَةٍ (الاخْتِصَارُ)، وَضِدُّهُ «الإِطْنَابُ».",
  },

  // ================= MATCH WORD WITH ARABIC DEFINITION =================
  {
    id: "md-beg-1",
    type: "match-definition",
    tier: "beginner",
    titleAr: "طابق الكلمة بتعريفها العربي",
    titleEn: "Match Word with Arabic Definition",
    pairs: [
      { id: "a", left: "مَكْتَبَةٌ", right: "مَكَانٌ نَقْرَأُ فِيهِ الكُتُبَ" },
      { id: "b", left: "طَبِيبٌ", right: "شَخْصٌ يُعَالِجُ المَرْضَى" },
      { id: "c", left: "مَطْعَمٌ", right: "مَكَانٌ نَأْكُلُ فِيهِ الطَّعَامَ" },
      { id: "d", left: "مُعَلِّمٌ", right: "شَخْصٌ يُدَرِّسُ الطُّلَّابَ" },
    ],
  },
  {
    id: "md-int-1",
    type: "match-definition",
    tier: "intermediate",
    titleAr: "طابق الكلمة بتعريفها العربي",
    titleEn: "Match Word with Arabic Definition",
    pairs: [
      { id: "a", left: "تَجْرِبَةٌ", right: "خِبْرَةٌ يَكْتَسِبُهَا الإِنْسَانُ مِنَ الحَيَاةِ" },
      { id: "b", left: "طُمُوحٌ", right: "رَغْبَةٌ قَوِيَّةٌ فِي النَّجَاحِ وَالتَّقَدُّمِ" },
      { id: "c", left: "هَوَايَةٌ", right: "نَشَاطٌ مُمْتِعٌ نُمَارِسُهُ فِي وَقْتِ الفَرَاغِ" },
      { id: "d", left: "تَعَاوُنٌ", right: "العَمَلُ مَعًا لِتَحْقِيقِ هَدَفٍ مُشْتَرَكٍ" },
    ],
  },
  {
    id: "md-flu-1",
    type: "match-definition",
    tier: "fluent",
    titleAr: "طابق الكلمة بتعريفها العربي",
    titleEn: "Match Word with Arabic Definition",
    pairs: [
      { id: "a", left: "بَدِيهَةٌ", right: "سُرْعَةُ الفَهْمِ وَحُضُورُ الجَوَابِ" },
      { id: "b", left: "تَأَمُّلٌ", right: "تَفْكِيرٌ عَمِيقٌ وَهَادِئٌ فِي الأُمُورِ" },
      { id: "c", left: "إِتْقَانٌ", right: "أَدَاءُ العَمَلِ عَلَى أَكْمَلِ وَجْهٍ" },
      { id: "d", left: "رَصَانَةٌ", right: "وَقَارٌ وَثَبَاتٌ فِي الرَّأْيِ وَالأُسْلُوبِ" },
    ],
  },

  // ================= DEFINITION -> CHOOSE OR WRITE THE WORD =================
  {
    id: "dw-beg-1",
    type: "definition-to-word",
    tier: "beginner",
    titleAr: "اختر أو اكتب الكلمة المناسبة للتعريف",
    titleEn: "Definition → Choose or Write the Word",
    promptAr: "التَّعْرِيفُ: «شَخْصٌ قَرِيبٌ مِنْكَ تُحِبُّهُ وَتَتَحَدَّثُ مَعَهُ دَائِمًا»",
    promptEn: "Choose or type the Arabic word matching this definition:",
    options: ["صَدِيقٌ", "جَارٌ", "مُسَافِرٌ", "بَائِعٌ"],
    correctAnswer: "صَدِيقٌ",
    allowTyping: true,
    explanationAr: "الكَلِمَةُ المَطْلُوبَةُ هِيَ «صَدِيقٌ» (أَوْ رَفِيقٌ).",
  },
  {
    id: "dw-int-1",
    type: "definition-to-word",
    tier: "intermediate",
    titleAr: "اختر أو اكتب الكلمة المناسبة للتعريف",
    titleEn: "Definition → Choose or Write the Word",
    promptAr: "التَّعْرِيفُ: «الاسْتِمْرَارُ فِي المُحَاوَلَةِ دُونَ يَأْسٍ حَتَّى تَصِلَ إِلَى هَدَفِكَ»",
    promptEn: "Choose or type the Arabic word matching this definition:",
    options: ["مُثَابَرَةٌ", "تَرَدُّدٌ", "عَجَلَةٌ", "غَفْلَةٌ"],
    correctAnswer: "مُثَابَرَةٌ",
    allowTyping: true,
    explanationAr: "«المُثَابَرَةُ» هِيَ المُوَاظَبَةُ وَالاسْتِمْرَارُ فِي السَّعْيِ رَغْمَ الصُّعُوبَاتِ.",
  },
  {
    id: "dw-flu-1",
    type: "definition-to-word",
    tier: "fluent",
    titleAr: "اختر أو اكتب الكلمة المناسبة للتعريف",
    titleEn: "Definition → Choose or Write the Word",
    promptAr: "التَّعْرِيفُ: «العَطَاءُ السَّخِيُّ وَحُسْنُ الضِّيَافَةِ بِطِيبِ نَفْسٍ»",
    promptEn: "Choose or type the Arabic word matching this definition:",
    options: ["كَرَمٌ", "بُخْلٌ", "عِنَادٌ", "تَحَفُّظٌ"],
    correctAnswer: "كَرَمٌ",
    allowTyping: true,
    explanationAr: "«الكَرَمُ» مِنْ أَعْظَمِ القِيَمِ العَرَبِيَّةِ وَيَعْنِي الجُودَ وَالسَّخَاءَ.",
  },
  {
    id: "dw-exp-1",
    type: "definition-to-word",
    tier: "expert",
    titleAr: "اختر أو اكتب المصطلح المناسب للتعريف",
    titleEn: "Classical Definition → Choose or Write Word",
    promptAr: "التَّعْرِيفُ: «قُدْرَةُ الإِنْسَانِ عَلَى التَّعْبِيرِ السَّلِيمِ الجَمِيلِ المُؤَثِّرِ بِمَا يُوَافِقُ مُقْتَضَى الحَالِ»",
    promptEn: "Choose or type the classical Arabic term:",
    options: ["بَلَاغَةٌ", "إِبْهَامٌ", "تَكَلُّفٌ", "إِطَالَةٌ"],
    correctAnswer: "بَلَاغَةٌ",
    explanationAr: "«البَلَاغَةُ» عِنْدَ عُلَمَاءِ العَرَبِيَّةِ هِيَ مُطَابَقَةُ الكَلَامِ لِمُقْتَضَى الحَالِ مَعَ فَصَاحَتِهِ.",
    allowTyping: true,
  },
];

const TIER_RANK: Record<ProficiencyTier, number> = {
  beginner: 0,
  intermediate: 1,
  fluent: 2,
  expert: 3,
};

/**
 * Picks a 5-exercise Daily Quiz (one of each requested type) closest to the user's tier.
 * If `filterType` is given, returns exercises of that specific type prioritized by tier.
 */
export function buildDailyExercises(
  tier: ProficiencyTier,
  filterType?: ExerciseType
): ExerciseItem[] {
  const targetRank = TIER_RANK[tier];

  const pickClosestForType = (type: ExerciseType): ExerciseItem | undefined => {
    const candidates = EXERCISE_BANK.filter((e) => e.type === type);
    if (candidates.length === 0) return undefined;
    candidates.sort(
      (a, b) =>
        Math.abs(TIER_RANK[a.tier] - targetRank) -
        Math.abs(TIER_RANK[b.tier] - targetRank)
    );
    return candidates[0];
  };

  if (filterType) {
    const list = EXERCISE_BANK.filter((e) => e.type === filterType).sort(
      (a, b) =>
        Math.abs(TIER_RANK[a.tier] - targetRank) -
        Math.abs(TIER_RANK[b.tier] - targetRank)
    );
    return list;
  }

  const orderedTypes: ExerciseType[] = [
    "match-translation",
    "fill-blank",
    "synonym-antonym",
    "match-definition",
    "definition-to-word",
  ];

  return orderedTypes
    .map(pickClosestForType)
    .filter((item): item is ExerciseItem => Boolean(item));
}
