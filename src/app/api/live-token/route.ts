import { NextResponse } from "next/server";
import { getGeminiClient, GEMINI_MODELS } from "@/lib/gemini-server";
import { buildRafeeqiSystemInstruction } from "@/lib/prompts";
import type { DialectPreset } from "@/types/rafeeqi";

export const runtime = "nodejs";

interface LiveTokenRequest {
  dialect: DialectPreset;
  voiceName?: string;
}

/**
 * Mints a short-lived ephemeral token for Gemini Multimodal Live API (WebSockets)
 * so GEMINI_API_KEY never leaves the server while enabling direct ultra-low-latency
 * voice-to-voice streaming from Safari/iPad/iPhone.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as LiveTokenRequest;
    if (!body.dialect) {
      return NextResponse.json(
        { error: "Dialect preset is required." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient("v1alpha");
    const systemInstruction = buildRafeeqiSystemInstruction({
      dialect: body.dialect,
      forLiveAudio: true,
    });

    const expireTime = new Date(Date.now() + 20 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const authTokens = (
      ai as unknown as {
        authTokens?: {
          create: (params: Record<string, unknown>) => Promise<{ name?: string }>;
        };
      }
    ).authTokens;

    if (!authTokens?.create) {
      return NextResponse.json(
        {
          supported: false,
          reason: "Ephemeral authTokens API unavailable in current SDK build.",
        },
        { status: 200 }
      );
    }

    const token = await authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: `models/${GEMINI_MODELS.live}`,
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: body.voiceName || "Sulafat",
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
          },
        },
      },
    });

    if (!token?.name) {
      return NextResponse.json(
        { supported: false, reason: "Failed to mint ephemeral Live token." },
        { status: 200 }
      );
    }

    return NextResponse.json({
      supported: true,
      token: token.name,
      model: `models/${GEMINI_MODELS.live}`,
      voiceName: body.voiceName || "Sulafat",
    });
  } catch (error) {
    console.error("[/api/live-token] Error:", error);
    return NextResponse.json(
      {
        supported: false,
        reason:
          error instanceof Error ? error.message : "Live token generation failed",
      },
      { status: 200 }
    );
  }
}
