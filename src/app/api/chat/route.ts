import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { getGeminiClient, GEMINI_MODELS } from "@/lib/gemini-server";
import { buildRafeeqiSystemInstruction } from "@/lib/prompts";
import { clampPercent, clampProgressDelta } from "@/lib/proficiency";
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

    const currentPercent = clampPercent(body.arabicLevelPercent ?? 0);
    const ai = getGeminiClient();

    const systemInstruction = buildRafeeqiSystemInstruction({
      dialect: body.dialect,
      arabicLevelPercent: currentPercent,
      conversationFocus: body.conversationFocus,
      travelCountry: body.travelCountry,
      shamelaBooks: body.shamelaBooks,
      currentTopic: body.currentTopic,
      stickToTopic: body.stickToTopic,
      requestNewTopic: body.requestNewTopic,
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

    // Build current user turn (either audio blob for hands-free VAD or typed text)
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
        text: "CRITICAL AUDIO INSTRUCTION: Transcribe ONLY the fresh human speech actually heard inside the attached audio clip into userTranscript (including the very first word). NEVER copy, repeat, or echo any previous message from the conversation history. If the audio clip contains only silence, breathing, speaker echo, or unintelligible background noise with no clear new speech, return an empty string \"\" for BOTH userTranscript and reply.",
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
                "Exact transcription of ONLY the new speech in the attached audio clip (or the user's message if text). Return empty string \"\" if audio has no clear new speech.",
            },
            reply: {
              type: Type.STRING,
              description:
                "Rafeeqi's warm, natural response matching the user's percentage tier ratio, with FULL accurate Tashkeel on EVERY Arabic word. Return empty string \"\" if audio had no clear new speech.",
            },
            progressDelta: {
              type: Type.INTEGER,
              description:
                "Conservative proficiency percentage gain for this turn: 0, 1, 2, or 3 max based on the user's demonstrated Arabic usage and vocabulary.",
            },
            activeTopic: {
              type: Type.STRING,
              description:
                "Short title of the active or newly introduced conversation topic, if changed or started; otherwise empty string.",
            },
            definedWord: {
              type: Type.STRING,
              description:
                "If a specific Arabic word was explicitly explained in this turn, return that Arabic word with full Tashkeel; otherwise empty string.",
            },
            definitionSummary: {
              type: Type.STRING,
              description:
                "If a word was explained, a concise 1-sentence meaning suitable for saving in the Vocabulary Notebook; otherwise empty string.",
            },
            definitionAttemptUsed: {
              type: Type.INTEGER,
              description:
                "1, 2, or 3 indicating which step of the 3-step vocabulary rule was used, or 0 if no word was defined.",
            },
            gentleTip: {
              type: Type.STRING,
              description:
                "Optional brief, warm phrasing/sarf tip ONLY when the user made a notable mistake and a tiny hint helps; otherwise empty string.",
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
        progressDelta?: number;
        activeTopic?: string;
        definedWord?: string;
        definitionSummary?: string;
        definitionAttemptUsed?: number;
        gentleTip?: string;
      };

      const isAudioTurn = Boolean(body.audioBase64);
      const transcript = json.userTranscript?.trim() || (isAudioTurn ? "" : body.message || "");
      const replyText = json.reply?.trim() || "";

      // If an audio clip contained no clear speech, return empty strings so client ignores it cleanly
      if (isAudioTurn && !transcript) {
        return NextResponse.json({
          userTranscript: "",
          reply: "",
          progressDelta: 0,
        } satisfies ChatApiResponse);
      }

      const attempt =
        json.definitionAttemptUsed === 1 ||
        json.definitionAttemptUsed === 2 ||
        json.definitionAttemptUsed === 3
          ? json.definitionAttemptUsed
          : undefined;

      parsed = {
        userTranscript: transcript,
        reply:
          replyText ||
          "عَفْوًا، لَمْ أَسْمَعْكَ جَيِّدًا — could you try saying that again?",
        progressDelta: clampProgressDelta(currentPercent, json.progressDelta),
        activeTopic: json.activeTopic?.trim() || undefined,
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
          "Sorry, I missed that for a second — let's try again!",
        progressDelta: 0,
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
