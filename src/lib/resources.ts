import type { ConversationFocus, ShamelaBookPlugin } from "@/types/rafeeqi";

export interface FocusModeOption {
  id: ConversationFocus;
  labelAr: string;
  labelEn: string;
  description: string;
  promptGuidance: string;
}

export const CONVERSATION_FOCUS_MODES: FocusModeOption[] = [
  {
    id: "daily",
    labelAr: "المحادثة اليومية",
    labelEn: "Daily Conversation",
    description: "Natural everyday speaking, listening, and real-life topics.",
    promptGuidance:
      "Focus on natural, warm, practical everyday conversation (daily life, hobbies, food, friendships, opinions).",
  },
  {
    id: "classical",
    labelAr: "النصوص التراثية والكتب",
    labelEn: "Classical Texts & Turath",
    description:
      "Practice reading & understanding classical Arabic scholarship and heritage books.",
    promptGuidance:
      "Focus on classical Arabic comprehension (لغة التراث والعلماء). Occasionally share a short 1–2 sentence classical-style passage or scholarly expression with full Tashkeel, unpack its nuanced terms when asked, and help the user build comfort reading classical books.",
  },
  {
    id: "academic",
    labelAr: "الكتابة الأكاديمية والبلاغة",
    labelEn: "Academic Writing & Rhetoric",
    description:
      "Structured modern standard Arabic, argumentation, essays, and precise vocabulary.",
    promptGuidance:
      "Focus on clear, eloquent academic and analytical Arabic (الكتابة الأكاديمية والبيان). Encourage structured reasoning, precise connectors (عَلَى الرَّغْمِ مِنْ، فَضْلًا عَنْ، بِالتَّالِي), and refined vocabulary.",
  },
  {
    id: "travel",
    labelAr: "السفر والتنقل",
    labelEn: "Travel & Immersion",
    description:
      "Practical travel scenarios: airports, cafes, markets, hotels, and local etiquette.",
    promptGuidance:
      "Focus on practical, roleplay-friendly travel Arabic (ordering food, asking directions, hotels, markets, meeting locals) tailored to the user's destination country if specified.",
  },
];

/**
 * Curated classical works from Maktabah Shamela (المكتبة الشاملة) that users
 * can toggle ON as a plugin to subtly enrich classical reading & vocabulary practice.
 */
export const MAKTABAH_SHAMELA_BOOKS: ShamelaBookPlugin[] = [
  {
    id: "muqaddimah-ibn-khaldun",
    titleAr: "مُقَدِّمَةُ ابْنِ خَلْدُون",
    authorAr: "ابن خلدون",
    titleEn: "Al-Muqaddimah (Ibn Khaldun)",
    category: "History & Sociology · التاريخ والعمران",
  },
  {
    id: "ihya-ulum-al-din",
    titleAr: "إِحْيَاءُ عُلُومِ الدِّين",
    authorAr: "أبو حامد الغزالي",
    titleEn: "Ihya' Ulum al-Din (Al-Ghazali)",
    category: "Spirituality & Ethics · التزكية والأخلاق",
  },
  {
    id: "al-bayan-wa-al-tabyin",
    titleAr: "الْبَيَانُ وَالتَّبْيِين",
    authorAr: "الجاحظ",
    titleEn: "Al-Bayan wa al-Tabyin (Al-Jahiz)",
    category: "Literature & Rhetoric · الأدب والبلاغة",
  },
  {
    id: "riyad-al-salihin",
    titleAr: "رِيَاضُ الصَّالِحِين",
    authorAr: "الإمام النووي",
    titleEn: "Riyad al-Salihin (Imam al-Nawawi)",
    category: "Hadith & Character · الحديث والأدب",
  },
  {
    id: "al-risalah-shafii",
    titleAr: "الرِّسَالَة",
    authorAr: "الإمام الشافعي",
    titleEn: "Al-Risalah (Imam al-Shafi'i)",
    category: "Usul & Classical Jurisprudence · أصول الفقه",
  },
  {
    id: "al-adab-al-mufrad",
    titleAr: "الْأَدَبُ الْمُفْرَد",
    authorAr: "الإمام البخاري",
    titleEn: "Al-Adab al-Mufrad (Imam al-Bukhari)",
    category: "Manners & Social Ethics · الآداب الإسلامية",
  },
  {
    id: "tafsir-ibn-kathir",
    titleAr: "تَفْسِيرُ الْقُرْآنِ الْعَظِيم",
    authorAr: "ابن كثير",
    titleEn: "Tafsir Ibn Kathir",
    category: "Tafsir & Exegesis · التفسير",
  },
  {
    id: "al-kamil-mubarrad",
    titleAr: "الْكَامِلُ فِي اللُّغَةِ وَالْأَدَب",
    authorAr: "المبرد",
    titleEn: "Al-Kamil fi al-Lughah wa al-Adab",
    category: "Classical Philology · اللغة والأدب",
  },
];

export function getFocusModeMeta(id: ConversationFocus): FocusModeOption {
  return (
    CONVERSATION_FOCUS_MODES.find((m) => m.id === id) ||
    CONVERSATION_FOCUS_MODES[0]
  );
}
