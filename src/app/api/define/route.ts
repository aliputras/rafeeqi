import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { getGeminiClient, GEMINI_MODELS } from "@/lib/gemini-server";
import type { InlineWordDefinition } from "@/types/rafeeqi";

export const runtime = "nodejs";
export const maxDuration = 15;

interface DefineRequestBody {
  word: string;
  contextSentence?: string;
  dialectName?: string;
}

/**
 * Fast inline dictionary lookup endpoint.
 * Returns direct English translation, Arabic meaning (with Tashkeel), part of speech,
 * root, and concise usage note so tapping any word extends below the current bubble
 * without creating a new chat message.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as DefineRequestBody;
    const word = body.word?.trim();

    if (!word) {
      return NextResponse.json(
        { error: "Word is required for dictionary lookup." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();

    const prompt = `Provide an accurate, concise dictionary entry for the Arabic word «${word}»${
      body.dialectName ? ` (dialect context: ${body.dialectName})` : ""
    }${
      body.contextSentence
        ? ` as used in this sentence: "${body.contextSentence}"`
        : ""
    }.
Return full Tashkeel on the Arabic word and Arabic meaning. Keep the English translation crisp and direct (like a learner's dictionary).`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.chat,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            word: {
              type: Type.STRING,
              description: "The Arabic word with full accurate Tashkeel.",
            },
            englishTranslation: {
              type: Type.STRING,
              description:
                "Direct, concise English dictionary translation (1–5 words, e.g. 'perseverance; persistence').",
            },
            arabicMeaning: {
              type: Type.STRING,
              description:
                "Very brief 1-phrase Arabic synonym/meaning with full Tashkeel.",
            },
            partOfSpeech: {
              type: Type.STRING,
              description:
                "Short grammatical label (e.g. 'Noun · اسم', 'Verb · فعل', 'Adjective · صفة', 'Particle · حرف').",
            },
            root: {
              type: Type.STRING,
              description:
                "3-letter Arabic root if applicable (e.g. 'ث-ب-ر'), otherwise empty string.",
            },
            usageNote: {
              type: Type.STRING,
              description:
                "Optional 1 short sentence explaining nuance or literal meaning in context.",
            },
          },
          required: ["word", "englishTranslation", "arabicMeaning"],
        },
      },
    });

    const raw = response.text?.trim() || "";
    const parsed = JSON.parse(raw) as InlineWordDefinition;

    return NextResponse.json({
      word: parsed.word || word,
      englishTranslation: parsed.englishTranslation || "",
      arabicMeaning: parsed.arabicMeaning || "",
      partOfSpeech: parsed.partOfSpeech || "",
      root: parsed.root || "",
      usageNote: parsed.usageNote || "",
    });
  } catch (error) {
    console.error("[/api/define] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to look up dictionary definition.",
      },
      { status: 500 }
    );
  }
}
