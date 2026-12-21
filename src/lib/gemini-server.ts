import { GoogleGenAI } from "@google/genai";

export function getGeminiClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add it to .env.local."
    );
  }
  return apiVersion
    ? new GoogleGenAI({ apiKey, httpOptions: { apiVersion } })
    : new GoogleGenAI({ apiKey });
}

export const GEMINI_MODELS = {
  chat: process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite",
  tts: process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts",
  live:
    process.env.GEMINI_LIVE_MODEL ||
    "gemini-2.5-flash-native-audio-preview-09-2025",
};

/**
 * Wraps raw 16-bit signed little-endian PCM (24kHz mono from Gemini TTS)
 * in a standard 44-byte RIFF/WAVE header so iOS Safari AudioContext decodes it natively.
 */
export function wrapPcmAsWav(
  pcmData: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmData.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmData]);
}
