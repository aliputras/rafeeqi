/**
 * iOS Safari AudioContext manager, WAV/PCM playback, Web Speech API Arabic fallback,
 * and MediaRecorder MIME negotiation for رفيقي (Rafeeqi).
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
    // Play a 1-sample silent buffer synchronously to permanently unlock iOS audio
    const silentBuffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore if already unlocked
  }

  // Prime Web Speech API silently on iOS Safari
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
 * Speaks Arabic text using Gemini Neural TTS (/api/tts), falling back automatically
 * to the browser's built-in Arabic Web Speech API if TTS is unavailable.
 */
export async function speakArabicText(options: {
  text: string;
  voiceName: string;
  dialectName: string;
  speechLang?: string;
}): Promise<void> {
  const { text, voiceName, dialectName, speechLang = "ar-SA" } = options;
  if (!text.trim()) return;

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
    console.warn("[Audio] Gemini TTS failed, falling back to Web Speech API:", err);
  }

  await speakWithWebSpeech(text, speechLang);
}

/**
 * Fallback Arabic synthesizer using Web Speech API (works offline on iOS/iPadOS).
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
    utterance.lang = lang;
    utterance.rate = 0.96;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const arabicVoice =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arabicVoice) {
      utterance.voice = arabicVoice;
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Picks the best MediaRecorder MIME type supported by iOS Safari or desktop browsers.
 */
export function getPreferredRecordingMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/mp4";

  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4;codecs=mp4a.40.2",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];

  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

/**
 * Converts a Blob into a base64 string without the data-URL prefix.
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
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
