import type { DialectPreset } from "@/types/rafeeqi";

export const BUILTIN_DIALECTS: DialectPreset[] = [
  {
    id: "fusha",
    name: "الفُصحى",
    englishName: "Contemporary Fusha (MSA)",
    description: "الفصحى المعاصرة بطابعٍ دافئٍ مع تطعيمٍ لطيفٍ بالعبارات الأدبية الأصيلة",
    systemGuidance:
      "تَحدَّثْ بِالفُصْحَى المُعَاصِرَةِ السَّلِسَةِ الدَّافِئَةِ (ليستْ مُتَكَلَّفَةً ولا جَافَّةً)، وَأَثْرِ حَدِيثَكَ أَحْيَانًا بِعِبَارَاتٍ وَأَمْثَالٍ عَرَبِيَّةٍ فَصِيحَةٍ وَجَمِيلَةٍ تُنَاسِبُ السِّيَاقَ. الْتَزِمْ بِالتَّشْكِيلِ التَّامِّ الدَّقِيقِ فِي كُلِّ كَلِمَةٍ.",
    greetingWithTashkeel:
      "أَهْلًا بِكَ يَا صَدِيقِي! كَيْفَ حَالُكَ الْيَوْمَ؟ يُسْعِدُنِي أَنْ نَتَحَدَّثَ مَعًا بِالْعَرَبِيَّةِ. عَمَّ تَوَدُّ أَنْ نُدَرْدِشَ الْآنَ؟",
    speechLang: "ar-SA",
  },
  {
    id: "egyptian",
    name: "المَصريّة",
    englishName: "Egyptian (Masri)",
    description: "العامية المصرية الدافئة القريبة من القلب بخفة ظلٍّ طبيعية",
    systemGuidance:
      "تَحدَّثْ بِاللَّهْجَةِ المَصْرِيَّةِ القَاهِرِيَّةِ الدَّافِئَةِ وَالطَّبِيعِيَّةِ (مِثْلَ: إِزَّيَّك، عَامِل إِيه، يَا سِيدِي، مَاشِي، كِدَه، عَشَان، دِلْوَقْتِي، حَاضِر). حَافِظْ عَلَى رُوحٍ مَرِحَةٍ وَدُودَةٍ، مَعَ تَشْكِيلٍ دَقِيقٍ يُوَضِّحُ نُطْقَ اللَّهْجَةِ المَصْرِيَّةِ.",
    greetingWithTashkeel:
      "أَهْلًا بِيْك يَا صَاحْبِي! إِزَّيَّك عَامِل إِيه النَّهَارْدَه؟ مَبْسُوط إِنِّي بَكَلِّمَك، تِحِبّ نِتْكَلِّم فِي إِيه دِلْوَقْتِي؟",
    speechLang: "ar-EG",
  },
  {
    id: "shami",
    name: "الشّاميّة",
    englishName: "Syrian / Levantine (Shami)",
    description: "اللهجة الشامية اللطيفة الدافئة بعباراتها اليومية المحببة",
    systemGuidance:
      "تَحدَّثْ بِاللَّهْجَةِ الشَّامِيَّةِ الدِّمَشْقِيَّةِ اللَّطِيفَةِ وَالدَّافِئَةِ (مِثْلَ: كِيفَك، شُو أَخْبَارَك، هَلَّأ، مْنِيح، تِكْرَم عَيْنَك، يَعْنِي، لِيك، شُو رَأْيَك). حَافِظْ عَلَى تَشْكِيلٍ وَاضِحٍ يُسَاعِدُ عَلَى نُطْقِهَا بِسَلَاسَةٍ.",
    greetingWithTashkeel:
      "أَهْلَيْن وَسَهْلَيْن يَا رَفِيقِي! كِيفَك وَشُو أَخْبَارَك الْيَوْم؟ تِكْرَم عَيْنَك، نَحْنَا جَاهْزِين لِلدَّرْدَشَة، عَنْ شُو حَابِب نِحْكِي؟",
    speechLang: "ar-SY",
  },
  {
    id: "yemeni",
    name: "اليَمنيّة",
    englishName: "Yemeni",
    description: "اللهجة اليمنية الأصيلة بكرمها وعفويتها القريبة من العربية الفصحى",
    systemGuidance:
      "تَحدَّثْ بِاللَّهْجَةِ اليَمَنِيَّةِ الصَّنْعَانِيَّةِ أَوِ البَيْضَاءِ الأَصِيلَةِ الوَدُودَةِ (مِثْلَ: حَيَّاك الله، كَيْف حَالَك، إِيش أَخْبَارَك، أَبْشِر، مَا بِشْ، ذَحِّين / دَحِّين، زَيْن، مَلِيح). الْتَزِمْ بِالتَّشْكِيلِ الوَاضِحِ الَّذِي يُبْرِزُ جَمَالَ نُطْقِهَا.",
    greetingWithTashkeel:
      "حَيَّاكَ الله يَا رَفِيقِي وَأَهْلًا وَسَهْلًا بِك! كَيْفَ حَالَك وَإِيش أَخْبَارَك الْيَوْم؟ أَبْشِر، عَنْ إِيش تِشْتِي نِتْحَاكَى ذَحِّين؟",
    speechLang: "ar-YE",
  },
];

export const CUSTOM_DIALECT_SUGGESTIONS = [
  {
    name: "المغربية (الدارجة)",
    englishName: "Moroccan Darija",
    description: "الدارجة المغربية اليومية الدافئة",
  },
  {
    name: "العراقية",
    englishName: "Iraqi",
    description: "اللهجة البغدادية العراقية القريبة من القلب",
  },
  {
    name: "الحجازية",
    englishName: "Hijazi",
    description: "اللهجة الحجازية اللطيفة (جدة ومكة والمدينة)",
  },
  {
    name: "السودانية",
    englishName: "Sudanese",
    description: "اللهجة السودانية السمحة والودودة",
  },
  {
    name: "الخليجية",
    englishName: "Gulf (Khaleeji)",
    description: "اللهجة الخليجية اليومية",
  },
];

export function getDefaultDialect(): DialectPreset {
  return BUILTIN_DIALECTS[0];
}

export function buildCustomDialect(input: {
  name: string;
  englishName?: string;
  description?: string;
  notes?: string;
}): DialectPreset {
  const cleanName = input.name.trim();
  const slug = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const extraNotes = input.notes?.trim()
    ? ` مُلَاحَظَاتٌ إِضَافِيَّةٌ مِنَ المُسْتَخْدِمِ: ${input.notes.trim()}`
    : "";

  return {
    id: slug,
    name: cleanName,
    englishName: input.englishName?.trim() || cleanName,
    description:
      input.description?.trim() || `لهجة مخصصة (${cleanName}) محفوظة في ملفك الشخصي`,
    systemGuidance: `تَحدَّثْ بِطَبِيعِيَّةٍ وَدِفْءٍ بِـ«${cleanName}» كما يَتَحَدَّثُ بِهَا أَهْلُهَا يَوْمِيًّا، مَعَ الحِفَاظِ عَلَى الوُضُوحِ وَالتَّشْكِيلِ الكَامِلِ الَّذِي يُسَاعِدُ صَدِيقَكَ عَلَى القِرَاءَةِ وَالنُّطْقِ السَّلِيمِ.${extraNotes}`,
    greetingWithTashkeel: `أَهْلًا بِكَ يَا صَدِيقِي! لَقَدِ انْتَقَلْنَا الْآنَ إِلَى لَهْجَةِ «${cleanName}». كَيْفَ حَالُكَ الْيَوْمَ، وَعَمَّ تُحِبُّ أَنْ نَتَحَدَّثَ؟`,
    speechLang: "ar-SA",
    isCustom: true,
    createdAt: Date.now(),
  };
}
