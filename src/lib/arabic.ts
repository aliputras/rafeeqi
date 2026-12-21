/**
 * Arabic text processing utilities for رفيقي (Rafeeqi).
 * Handles instant zero-latency Tashkeel toggling, word tokenization for
 * Tap-to-Inspect, normalization for Vocabulary Notebook keys, and
 * 3-step vocabulary escalation question detection.
 */

const TASHKEEL_REGEX = /[\u064B-\u065F\u0670]/g;
const ARABIC_WORD_TEST = /[\u0621-\u064A\u0671-\u06D3]/;
const TOKEN_SPLIT_REGEX = /([\u0621-\u064A\u064B-\u065F\u0670\u0671-\u06D3\u0640]+)/g;

export interface ArabicToken {
  text: string;
  isArabicWord: boolean;
  plain: string;
}

/**
 * Dynamically strips Arabic diacritics (Harakat / Tashkeel) with zero latency.
 */
export function stripTashkeel(text: string): string {
  return text.replace(TASHKEEL_REGEX, "");
}

/**
 * Formats Arabic text according to the user's Tashkeel toggle state.
 */
export function formatArabicDisplay(text: string, tashkeelEnabled: boolean): string {
  return tashkeelEnabled ? text : stripTashkeel(text);
}

/**
 * Normalizes an Arabic word for consistent vocabulary keys and 3-step attempt tracking.
 */
export function normalizeArabicWord(raw: string): string {
  return stripTashkeel(raw)
    .replace(/\u0640/g, "") // tatweel
    .replace(/[«»"'،؟?!.,؛:()[\]{}]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();
}

/**
 * Splits a message into tappable Arabic word tokens and non-word punctuation/whitespace.
 * Preserves exact original Tashkeel on every token.
 */
export function tokenizeArabicMessage(text: string): ArabicToken[] {
  if (!text) return [];
  const parts = text.split(TOKEN_SPLIT_REGEX);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const isArabicWord = ARABIC_WORD_TEST.test(part);
      return {
        text: part,
        isArabicWord,
        plain: isArabicWord ? normalizeArabicWord(part) : part,
      };
    });
}

/**
 * Detects whether a user's Arabic message is explicitly asking for the meaning of a word,
 * or following up ("still don't understand") on the most recently explained word.
 */
export function detectVocabularyIntent(
  input: string,
  lastAskedWord?: string
): { isLookup: boolean; targetWord?: string; isFollowUp?: boolean } {
  const plain = stripTashkeel(input).trim();
  if (!plain) return { isLookup: false };

  // Explicit word meaning queries across Fusha, Egyptian, Shami, Yemeni, Gulf
  const explicitPatterns: RegExp[] = [
    /(?:ما|وش|ايش|إيش|شو|ايه|إيه)\s+(?:معنى|معني|المقصود\s+بـ?|تقصد\s+بـ?)\s*(?:كلمة|كلمه)?\s*[«"']?([\u0621-\u064A\u0640]{2,30})[»"']?/,
    /(?:ماذا|شو|ايش|إيش)\s+(?:يعني|تعني|تقصد\s+بـ?)\s*(?:كلمة|كلمه)?\s*[«"']?([\u0621-\u064A\u0640]{2,30})[»"']?/,
    /(?:يعني\s+(?:ايه|إيه|شو|ايش|إيش))\s*(?:كلمة|كلمه)?\s*[«"']?([\u0621-\u064A\u0640]{2,30})[»"']?/,
    /(?:لم\s+افهم|لم\s+أفهم|ما\s+فهمت|مش\s+فاهم|مو\s+فاهم)\s+(?:كلمة|كلمه|معنى|معني)\s*[«"']?([\u0621-\u064A\u0640]{2,30})[»"']?/,
    /(?:اشرح\s+لي|وضح\s+لي)\s+(?:كلمة|كلمه|معنى|معني)?\s*[«"']?([\u0621-\u064A\u0640]{2,30})[»"']?/,
  ];

  for (const pattern of explicitPatterns) {
    const match = plain.match(pattern);
    if (match && match[1]) {
      return {
        isLookup: true,
        targetWord: match[1].trim(),
        isFollowUp: false,
      };
    }
  }

  // Follow-up confusion patterns ("I still don't get it" / "simpler please")
  if (lastAskedWord) {
    const followUpPattern =
      /(لم\s+افهم|لم\s+أفهم|ما\s+فهمت|ما\s+زلت\s+لا\s+افهم|لا\s+زلت|مش\s+فاهم|مو\s+فاهم|لسه\s+ما\s+فهمت|بسطها|أبسط|ابسط|وضح\s+أكثر|وضح\s+اكثر|شرح\s+أبسط|بالانجليزي|بالإنجليزية|انجليزي|إنجليزي|english|still don't understand|don't get it)/i;
    if (followUpPattern.test(plain)) {
      return {
        isLookup: true,
        targetWord: lastAskedWord,
        isFollowUp: true,
      };
    }
  }

  return { isLookup: false };
}

/**
 * Creates a clean short Arabic conversation title from the first user message.
 */
export function createConversationTitle(firstMessage: string): string {
  const clean = stripTashkeel(firstMessage).replace(/\s+/g, " ").trim();
  if (!clean) return "مُحادثة جديدة";
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean;
}

export interface BilingualBlock {
  text: string;
  dir: "rtl" | "ltr";
}

const ARABIC_CHAR_COUNT = /[\u0621-\u064A\u0671-\u06D3]/g;
const LATIN_CHAR_COUNT = /[A-Za-z]/g;

/**
 * Splits mixed Arabic + English messages into compact, properly aligned RTL/LTR
 * visual blocks so neither language looks chaotic or has inverted punctuation.
 * Short 1-2 word Arabic examples inside an English sentence stay inline (rendered in <bdi>).
 */
export function splitBilingualBlocks(text: string): BilingualBlock[] {
  if (!text) return [];

  const rawLines = text
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const blocks: BilingualBlock[] = [];

  for (const line of rawLines) {
    const arMatches = line.match(ARABIC_CHAR_COUNT) || [];
    const latMatches = line.match(LATIN_CHAR_COUNT) || [];

    // If a single line has BOTH substantial Arabic AND substantial English sentences,
    // break cleanly at sentence boundaries (. ! ? ؟ —) so each language gets its own alignment.
    if (arMatches.length >= 16 && latMatches.length >= 16) {
      const sentenceParts = line
        .split(/(?<=[.!?؟])\s+|\s+—\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      for (const part of sentenceParts) {
        const partAr = (part.match(ARABIC_CHAR_COUNT) || []).length;
        const partLat = (part.match(LATIN_CHAR_COUNT) || []).length;
        const dir: "rtl" | "ltr" = partAr >= partLat ? "rtl" : "ltr";

        // Merge consecutive sentences of the same language to keep paragraphs compact
        const prev = blocks[blocks.length - 1];
        if (prev && prev.dir === dir) {
          prev.text = `${prev.text} ${part}`;
        } else {
          blocks.push({ text: part, dir });
        }
      }
    } else {
      const dir: "rtl" | "ltr" = arMatches.length >= latMatches.length ? "rtl" : "ltr";
      blocks.push({ text: line, dir });
    }
  }

  return blocks;
}

