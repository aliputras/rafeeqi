import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { getGeminiClient, GEMINI_MODELS } from "@/lib/gemini-server";
import { buildRafeeqiSystemInstruction } from "@/lib/prompts";
import type { ChatApiRequest, ChatApiResponse } from "@/types/rafeeqi";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ChatApiRequest;

    if (!body.dialect || (!body.message && !body.audioBase64)) {
      return NextResponse.json(
        { error: "يجب إرسال رسالة نصية أو تسجيل صوتي مع تحديد اللهجة." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();

    const systemInstruction = buildRafeeqiSystemInstruction({
      dialect: body.dialect,
      vocabAttempts: body.vocabAttempts,
      activeLookupWord: body.activeLookupWord,
      activeLookupAttempt: body.activeLookupAttempt,
      forLiveAudio: false,
    });

    // Build recent multi-turn conversation history (last 18 turns for rich context + low latency)
    const historyContents = (body.history || []).slice(-18).map((turn) => ({
      role: turn.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: turn.content }],
    }));

    // Build current user turn (either audio blob for hands-free VAD or typed Arabic text)
    const userParts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (body.audioBase64 && body.audioMimeType) {
      userParts.push({
        inlineData: {
          mimeType: body.audioMimeType,
          data: body.audioBase64,
        },
      });
      userParts.push({
        text: "اسْتَمِعْ إِلَى التَّسْجِيلِ الصَّوْتِيِّ لِصَدِيقِكَ. اكْتُبْ تَفْرِيغَ كَلَامِهِ بِدِقَّةٍ فِي حَقْلِ userTranscript، ثُمَّ رُدَّ عَلَيْهِ بِصِفَتِكَ «رَفِيقِي» بِتَشْكِيلٍ كَامِلٍ فِي حَقْلِ reply.",
      });
    } else if (body.message) {
      userParts.push({ text: body.message });
    }

    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.chat,
      contents: [
        ...historyContents,
        {
          role: "user",
          parts: userParts,
        },
      ],
      config: {
        systemInstruction,
        temperature: 0.72,
        topP: 0.92,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            userTranscript: {
              type: Type.STRING,
              description:
                "Accurate transcription of the user's spoken audio (or the user's message if text). If audio is completely silent or unintelligible noise, return an empty string.",
            },
            reply: {
              type: Type.STRING,
              description:
                "Rafeeqi's warm Arabic response with FULL accurate Tashkeel (حركات التشكيل الكاملة), strictly following the persona, active dialect, and 3-step vocabulary definition rule.",
            },
            definedWord: {
              type: Type.STRING,
              description:
                "If a specific Arabic word was explained in this turn, return that Arabic word with full Tashkeel; otherwise empty string.",
            },
            definitionSummary: {
              type: Type.STRING,
              description:
                "If a word was explained, a concise 1-sentence Arabic meaning with Tashkeel suitable for saving in the Vocabulary Notebook; otherwise empty string.",
            },
            definitionAttemptUsed: {
              type: Type.INTEGER,
              description:
                "1, 2, or 3 indicating which step of the 3-step vocabulary rule was used, or 0 if no word was defined.",
            },
            gentleTip: {
              type: Type.STRING,
              description:
                "Optional brief, warm Arabic phrasing/sarf tip with Tashkeel ONLY when the user made a notable mistake and a tiny hint helps; otherwise empty string.",
            },
          },
          required: ["reply"],
        },
      },
    });

    const rawText = response.text?.trim() || "";
    let parsed: ChatApiResponse;

    try {
      const json = JSON.parse(rawText) as {
        userTranscript?: string;
        reply?: string;
        definedWord?: string;
        definitionSummary?: string;
        definitionAttemptUsed?: number;
        gentleTip?: string;
      };

      const attempt =
        json.definitionAttemptUsed === 1 ||
        json.definitionAttemptUsed === 2 ||
        json.definitionAttemptUsed === 3
          ? json.definitionAttemptUsed
          : undefined;

      parsed = {
        userTranscript: json.userTranscript?.trim() || body.message || "",
        reply:
          json.reply?.trim() ||
          "عَفْوًا يَا صَدِيقِي، لَمْ أَسْمَعْكَ جَيِّدًا، هَلْ يُمْكِنُكَ أَنْ تُعِيدَ ذَلِكَ بِالْعَرَبِيَّةِ؟",
        definedWord: json.definedWord?.trim() || undefined,
        definitionSummary: json.definitionSummary?.trim() || undefined,
        definitionAttemptUsed: attempt,
        gentleTip: json.gentleTip?.trim() || undefined,
      };
    } catch {
      parsed = {
        userTranscript: body.message || "",
        reply:
          rawText ||
          "عَفْوًا يَا صَدِيقِي، حَدَثَ خَلَلٌ بَسِيطٌ. تَفَضَّلْ بِالمُحَاوَلَةِ مَرَّةً أُخْرَى.",
      };
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("[/api/chat] Error:", error);
    const message =
      error instanceof Error ? error.message : "حدث خطأ غير متوقع في الخادم.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
