/**
 * iOS Safari AudioContext manager, WAV/PCM playback, female Web Speech API fallback,
 * and zero-latency Float32 PCM -> 16kHz WAV encoder for pre-roll voice capture.
 */

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let sharedAudioContext: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeScheduledNodes: AudioBufferSourceNode[] = [];
let nextLivePlayTime = 0;

/**
 * Returns or creates the singleton AudioContext.
 */
export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioContext) {
    const AudioCtx =
      window.AudioContext || (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

/**
 * MUST be called synchronously inside a user tap/click handler on iOS Safari.
 * Unlocks Web Audio playback and primes SpeechSynthesis so subsequent async AI
 * replies can speak freely without autoplay restrictions.
 */
export function unlockSafariAudio(): AudioContext | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  try {
    const silentBuffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore if already unlocked
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore
    }
  }

  return ctx;
}

/**
 * Immediately stops any active Neural TTS, Live PCM queue, or Web Speech playback.
 */
export function stopAllAudioPlayback(): void {
  if (activeSourceNode) {
    try {
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch {
      // Already stopped
    }
    activeSourceNode = null;
  }

  for (const node of activeScheduledNodes) {
    try {
      node.stop();
      node.disconnect();
    } catch {
      // Already stopped
    }
  }
  activeScheduledNodes = [];
  nextLivePlayTime = 0;

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

/**
 * Decodes and plays a WAV/MP3 ArrayBuffer through the unlocked AudioContext.
 */
export async function playEncodedAudio(arrayBuffer: ArrayBuffer): Promise<void> {
  const ctx = getSharedAudioContext();
  if (!ctx) throw new Error("AudioContext not supported");

  if (ctx.state === "suspended") {
    await ctx.resume();
  }

  stopAllAudioPlayback();

  const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
  await new Promise<void>((resolve) => {
    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(ctx.destination);
    activeSourceNode = source;
    source.onended = () => {
      if (activeSourceNode === source) {
        activeSourceNode = null;
      }
      resolve();
    };
    source.start(0);
  });
}

/**
 * Plays a streaming 24kHz 16-bit PCM chunk from Gemini Live API gaplessly.
 */
export function enqueueLivePcmChunk(
  base64Pcm: string,
  sampleRate = 24000,
  onAllEnded?: () => void
): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const binary = atob(base64Pcm);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const view = new DataView(bytes.buffer);
  const frameCount = Math.floor(bytes.byteLength / 2);
  if (frameCount <= 0) return;

  const audioBuffer = ctx.createBuffer(1, frameCount, sampleRate);
  const channel = audioBuffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    channel[i] = view.getInt16(i * 2, true) / 32768;
  }

  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(ctx.destination);

  const now = ctx.currentTime;
  const startAt = Math.max(now + 0.02, nextLivePlayTime);
  nextLivePlayTime = startAt + audioBuffer.duration;

  activeScheduledNodes.push(source);
  source.onended = () => {
    activeScheduledNodes = activeScheduledNodes.filter((n) => n !== source);
    if (activeScheduledNodes.length === 0) {
      nextLivePlayTime = 0;
      onAllEnded?.();
    }
  };
  source.start(startAt);
}

/**
 * Speaks Arabic/bilingual text using Gemini Neural TTS (/api/tts) with 1 automatic
 * retry so the consistent female voice never flips unexpectedly, falling back to a
 * female Web Speech API voice only if TTS is completely unreachable.
 */
export async function speakArabicText(options: {
  text: string;
  voiceName: string;
  dialectName: string;
  speechLang?: string;
}): Promise<void> {
  const { text, voiceName, dialectName, speechLang = "ar-SA" } = options;
  if (!text.trim()) return;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceName, dialectName }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.startsWith("audio/")) {
        const arrayBuffer = await res.arrayBuffer();
        await playEncodedAudio(arrayBuffer);
        return;
      }
    } catch (err) {
      console.warn(`[Audio] Gemini TTS attempt ${attempt + 1} failed:`, err);
    }
  }

  await speakWithWebSpeech(text, speechLang);
}

const FEMALE_VOICE_HINTS = [
  "laila",
  "mariam",
  "salma",
  "zariyah",
  "hoda",
  "fatima",
  "amina",
  "noura",
  "rana",
  "samantha",
  "victoria",
  "karen",
  "aria",
  "jenny",
  "female",
];

const MALE_VOICE_HINTS = [
  "maged",
  "majed",
  "tarik",
  "tariq",
  "naayf",
  "hamed",
  "shakir",
  "bassel",
  "male",
];

/**
 * Fallback synthesizer using Web Speech API — strictly prefers female voices so
 * the speaker never unexpectedly switches to a male voice.
 */
export function speakWithWebSpeech(
  text: string,
  lang = "ar-SA"
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }

    stopAllAudioPlayback();

    const utterance = new SpeechSynthesisUtterance(text);
    const hasArabic = /[\u0621-\u064A]/.test(text);
    const targetLang = hasArabic ? lang : "en-US";
    utterance.lang = targetLang;
    utterance.rate = 0.96;
    utterance.pitch = 1.04;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = hasArabic ? "ar" : "en";
    const matchingLangVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(langPrefix)
    );

    const isFemale = (v: SpeechSynthesisVoice) =>
      FEMALE_VOICE_HINTS.some((hint) => v.name.toLowerCase().includes(hint));
    const isNotMale = (v: SpeechSynthesisVoice) =>
      !MALE_VOICE_HINTS.some((hint) => v.name.toLowerCase().includes(hint));

    const chosenVoice =
      matchingLangVoices.find(isFemale) ||
      matchingLangVoices.find(isNotMale) ||
      matchingLangVoices[0];

    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Downsamples an array of Float32 PCM chunks (including 800ms pre-roll) into a
 * standard 16kHz 16-bit mono WAV file encoded as base64.
 * Zero MediaRecorder startup delay — captures 100% of the first word on iOS & desktop.
 */
export function encodeFloat32ChunksToWavBase64(
  chunks: Float32Array[],
  sourceSampleRate: number,
  targetSampleRate = 16000
): string {
  let totalInputSamples = 0;
  for (const c of chunks) totalInputSamples += c.length;

  const merged = new Float32Array(totalInputSamples);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const ratio = sourceSampleRate / targetSampleRate;
  const outLength = Math.max(1, Math.floor(merged.length / ratio));
  const dataSize = outLength * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(pos + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, targetSampleRate, true);
  view.setUint32(28, targetSampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let writeOffset = 44;
  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(merged.length - 1, Math.floor(i * ratio));
    const s = Math.max(-1, Math.min(1, merged[srcIdx]));
    view.setInt16(writeOffset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    writeOffset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Downsamples Float32 PCM from the browser AudioContext sampleRate to 16kHz Int16 base64
 * for Gemini Multimodal Live API WebSocket streaming.
 */
export function float32ToBase64Pcm16(
  input: Float32Array,
  sourceSampleRate: number,
  targetSampleRate = 16000
): string {
  const ratio = sourceSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const pcm16 = new Int16Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIndex = Math.min(input.length - 1, Math.floor(i * ratio));
    const s = Math.max(-1, Math.min(1, input[srcIndex]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const bytes = new Uint8Array(pcm16.buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
