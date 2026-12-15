import { NextResponse } from "next/server";
import { getGeminiClient, GEMINI_MODELS, wrapPcmAsWav } from "@/lib/gemini-server";

export const runtime = "nodejs";
export const maxDuration = 25;

interface TtsRequestBody {
  text: string;
  voiceName?: string;
  dialectName?: string;
}

const ALLOWED_VOICES = new Set([
  "Sulafat",
  "Aoede",
  "Puck",
  "Charon",
  "Kore",
  "Fenrir",
  "Orus",
  "Zephyr",
  "Achird",
]);

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as TtsRequestBody;
    const text = body.text?.trim();

    if (!text) {
      return NextResponse.json(
        { error: "Text is required for TTS." },
        { status: 400 }
      );
    }

    const voiceName =
      body.voiceName && ALLOWED_VOICES.has(body.voiceName)
        ? body.voiceName
        : "Sulafat";

    const ai = getGeminiClient();

    const stylePrompt = body.dialectName
      ? `اقرأ النص العربي التالي بصوت صديق دافئ وطبيعي وواضح بلهجة (${body.dialectName}) دون إضافة أي كلمات من عندك:\n\n${text}`
      : `اقرأ النص العربي التالي بصوت صديق دافئ وطبيعي وواضح دون إضافة أي كلمات من عندك:\n\n${text}`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODELS.tts,
      contents: [{ role: "user", parts: [{ text: stylePrompt }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find(
      (part) => part.inlineData && part.inlineData.data
    );

    if (!audioPart?.inlineData?.data) {
      return NextResponse.json(
        { fallbackToWebSpeech: true, reason: "No audio returned by TTS model." },
        { status: 200 }
      );
    }

    const mimeType = audioPart.inlineData.mimeType || "audio/L16;rate=24000";
    const rawBuffer = Buffer.from(audioPart.inlineData.data, "base64");

    // Convert raw PCM to standard WAV for rock-solid iOS Safari AudioContext decoding
    let finalBuffer: Buffer;
    let contentType: string;

    if (mimeType.includes("L16") || mimeType.includes("pcm")) {
      const rateMatch = mimeType.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      finalBuffer = wrapPcmAsWav(rawBuffer, sampleRate, 1, 16);
      contentType = "audio/wav";
    } else {
      finalBuffer = rawBuffer;
      contentType = mimeType;
    }

    return new NextResponse(new Uint8Array(finalBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(finalBuffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[/api/tts] Error:", error);
    // Gracefully signal client to fall back to Web Speech API Arabic voice
    return NextResponse.json(
      {
        fallbackToWebSpeech: true,
        reason: error instanceof Error ? error.message : "TTS unavailable",
      },
      { status: 200 }
    );
  }
}
