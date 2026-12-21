"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  encodeFloat32ChunksToWavBase64,
  enqueueLivePcmChunk,
  float32ToBase64Pcm16,
  getSharedAudioContext,
  stopAllAudioPlayback,
  unlockSafariAudio,
} from "@/lib/audio";
import type {
  DialectPreset,
  VoiceEngineMode,
  VoiceSessionState,
} from "@/types/rafeeqi";

interface UseVoiceSessionOptions {
  mode: VoiceEngineMode;
  dialect: DialectPreset;
  voiceName: string;
  vadSilenceMs: number;
  /** Called in VAD mode whenever a completed spoken utterance is captured */
  onAudioUtterance: (audioBase64: string, mimeType: string) => Promise<void>;
  /** Called in Gemini Live mode as real-time transcripts arrive */
  onLiveTranscript?: (
    role: "user" | "assistant",
    text: string,
    isFinal: boolean
  ) => void;
  /** Called if Live mode is unavailable and automatically falls back to Smart VAD */
  onNotice?: (message: string) => void;
}

const PRE_ROLL_MS = 850;
const POST_SPEECH_COOLDOWN_MS = 650;

export function useVoiceSession({
  mode,
  dialect,
  voiceName,
  vadSilenceMs,
  onAudioUtterance,
  onLiveTranscript,
  onNotice,
}: UseVoiceSessionOptions) {
  const [sessionState, setSessionState] = useState<VoiceSessionState>("idle");
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Always read latest callbacks/settings via refs (prevents stale closures)
  const onAudioUtteranceRef = useRef(onAudioUtterance);
  onAudioUtteranceRef.current = onAudioUtterance;
  const onLiveTranscriptRef = useRef(onLiveTranscript);
  onLiveTranscriptRef.current = onLiveTranscript;
  const onNoticeRef = useRef(onNotice);
  onNoticeRef.current = onNotice;
  const vadSilenceMsRef = useRef(vadSilenceMs);
  vadSilenceMsRef.current = vadSilenceMs;

  const isActiveRef = useRef(false);
  const stateRef = useRef<VoiceSessionState>("idle");
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);

  // Pre-roll ring buffer & active speech capture buffers
  const preRollChunksRef = useRef<Float32Array[]>([]);
  const speechChunksRef = useRef<Float32Array[]>([]);
  const noiseFloorRef = useRef<number>(0.008);
  const speechStartedAtRef = useRef<number>(0);
  const lastVoiceAtRef = useRef<number>(0);
  const isRecordingSpeechRef = useRef<boolean>(false);
  const cooldownUntilRef = useRef<number>(0);

  // Gemini Live WebSocket refs
  const wsRef = useRef<WebSocket | null>(null);
  const liveUserBufferRef = useRef<string>("");
  const liveAssistantBufferRef = useRef<string>("");

  const updateState = useCallback((next: VoiceSessionState) => {
    stateRef.current = next;
    setSessionState(next);
  }, []);

  const cleanupHardware = useCallback(() => {
    isRecordingSpeechRef.current = false;
    preRollChunksRef.current = [];
    speechChunksRef.current = [];

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (scriptProcessorRef.current) {
      try {
        scriptProcessorRef.current.onaudioprocess = null;
        scriptProcessorRef.current.disconnect();
      } catch {
        // Ignore
      }
      scriptProcessorRef.current = null;
    }

    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch {
        // Ignore
      }
      silentGainRef.current = null;
    }

    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // Ignore
      }
      analyserRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {
        // Ignore
      }
      micSourceRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }

    setAudioLevel(0);
  }, []);

  const stopSession = useCallback(() => {
    isActiveRef.current = false;
    stopAllAudioPlayback();
    cleanupHardware();
    updateState("idle");
  }, [cleanupHardware, updateState]);

  /**
   * Starts the Smart VAD hands-free microphone loop with:
   * - Non-zero (-100dB) gain sink so Safari/Chrome NEVER prune ScriptProcessorNode
   * - Continuous 850ms pre-roll PCM ring buffer -> 16kHz WAV (captures 100% of first word)
   * - Sensitive adaptive onset threshold + 650ms post-speech echo cooldown
   */
  const startVadLoop = useCallback(async () => {
    const ctx = getSharedAudioContext();
    if (!ctx) {
      throw new Error("المتصفح لا يدعم الصوت التفاعلي.");
    }
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });

    if (!isActiveRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    // Re-ensure AudioContext is running after permission dialog on iOS/Chrome
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    mediaStreamRef.current = stream;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.7;

    const bufferSize = 2048;
    const processor = ctx.createScriptProcessor(bufferSize, 1, 1);

    // CRITICAL: Use tiny non-zero gain (0.00001 ≈ -100dB, completely inaudible)
    // because exact gain=0 causes Safari/Chromium to prune ScriptProcessorNode callbacks!
    const silentGain = ctx.createGain();
    silentGain.gain.setValueAtTime(0.00001, ctx.currentTime);

    micSourceRef.current = source;
    analyserRef.current = analyser;
    scriptProcessorRef.current = processor;
    silentGainRef.current = silentGain;

    const sampleRate = ctx.sampleRate || 48000;
    const maxPreRollFrames = Math.max(
      6,
      Math.ceil(((PRE_ROLL_MS / 1000) * sampleRate) / bufferSize)
    );

    noiseFloorRef.current = 0.007;
    preRollChunksRef.current = [];
    speechChunksRef.current = [];
    isRecordingSpeechRef.current = false;
    cooldownUntilRef.current = Date.now() + 200;

    updateState("listening");

    const flushCapturedSpeech = async (chunksToSend: Float32Array[]) => {
      if (!isActiveRef.current || chunksToSend.length === 0) {
        if (isActiveRef.current) updateState("listening");
        return;
      }

      updateState("thinking");
      try {
        const wavBase64 = encodeFloat32ChunksToWavBase64(
          chunksToSend,
          sampleRate,
          16000
        );
        await onAudioUtteranceRef.current(wavBase64, "audio/wav");
      } catch (err) {
        console.error("[VAD] Utterance error:", err);
        onNoticeRef.current?.("تعذر معالجة الصوت، حاول التحدث مجدداً.");
      } finally {
        if (isActiveRef.current) {
          preRollChunksRef.current = [];
          cooldownUntilRef.current = Date.now() + POST_SPEECH_COOLDOWN_MS;
          updateState("listening");
        }
      }
    };

    const handleAudioFrame = (frame: Float32Array) => {
      if (!isActiveRef.current) return;

      let sumSquares = 0;
      for (let i = 0; i < frame.length; i++) {
        const v = frame[i];
        sumSquares += v * v;
      }
      const rms = Math.sqrt(sumSquares / frame.length);
      setAudioLevel(Math.min(1, rms * 10));

      const current = stateRef.current;
      const now = Date.now();

      if (current !== "listening" && current !== "hearing") {
        preRollChunksRef.current = [];
        return;
      }

      if (now < cooldownUntilRef.current) {
        preRollChunksRef.current = [];
        return;
      }

      if (!isRecordingSpeechRef.current) {
        preRollChunksRef.current.push(frame);
        if (preRollChunksRef.current.length > maxPreRollFrames) {
          preRollChunksRef.current.shift();
        }

        // Adapt ambient noise floor slowly and cap it low so quiet mics always trigger
        noiseFloorRef.current =
          noiseFloorRef.current * 0.96 + Math.min(rms, 0.025) * 0.04;

        const startThreshold = Math.max(0.009, noiseFloorRef.current * 1.9);

        if (rms > startThreshold) {
          isRecordingSpeechRef.current = true;
          speechChunksRef.current = [...preRollChunksRef.current];
          preRollChunksRef.current = [];
          speechStartedAtRef.current = now;
          lastVoiceAtRef.current = now;
          updateState("hearing");
        }
      } else {
        speechChunksRef.current.push(frame);

        const continueThreshold = Math.max(0.007, noiseFloorRef.current * 1.45);
        if (rms > continueThreshold) {
          lastVoiceAtRef.current = now;
        } else if (
          now - lastVoiceAtRef.current > vadSilenceMsRef.current ||
          now - speechStartedAtRef.current > 24000
        ) {
          const speechDurationMs = now - speechStartedAtRef.current;
          const captured = speechChunksRef.current;
          speechChunksRef.current = [];
          isRecordingSpeechRef.current = false;

          if (speechDurationMs < 240) {
            updateState("listening");
            return;
          }

          void flushCapturedSpeech(captured);
        }
      }
    };

    processor.onaudioprocess = (audioEvent) => {
      const input = audioEvent.inputBuffer.getChannelData(0);
      const frame = new Float32Array(input.length);
      frame.set(input);
      // Zero the output buffer explicitly so nothing leaks to speakers
      const out = audioEvent.outputBuffer.getChannelData(0);
      out.fill(0);
      handleAudioFrame(frame);
    };

    source.connect(analyser);
    analyser.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(ctx.destination);
  }, [updateState]);

  /**
   * Starts Gemini Multimodal Live API WebSocket voice-to-voice session using
   * an ephemeral token minted server-side (/api/live-token).
   * Automatically falls back to Smart VAD if unavailable.
   */
  const startGeminiLiveSession = useCallback(async () => {
    updateState("connecting");

    const tokenRes = await fetch("/api/live-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dialect, voiceName }),
    });
    const tokenData = (await tokenRes.json()) as {
      supported?: boolean;
      token?: string;
      model?: string;
      reason?: string;
    };

    if (!tokenData.supported || !tokenData.token) {
      onNoticeRef.current?.(
        "الوضع الصوتي الفوري غير مفعّل حالياً، تم التحويل تلقائياً إلى الاستماع الذكي (VAD)."
      );
      await startVadLoop();
      return;
    }

    const ctx = getSharedAudioContext();
    if (!ctx) throw new Error("AudioContext unavailable");
    if (ctx.state === "suspended") await ctx.resume();

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });

    if (!isActiveRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    mediaStreamRef.current = stream;
    const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(
      tokenData.token
    )}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          setup: {
            model: tokenData.model,
          },
        })
      );
    };

    ws.onmessage = async (event) => {
      try {
        const raw =
          typeof event.data === "string"
            ? event.data
            : await (event.data as Blob).text();
        const msg = JSON.parse(raw);

        if (msg.setupComplete) {
          updateState("listening");

          const source = ctx.createMediaStreamSource(stream);
          const processor = ctx.createScriptProcessor(4096, 1, 1);
          const silentGain = ctx.createGain();
          silentGain.gain.setValueAtTime(0.00001, ctx.currentTime);
          micSourceRef.current = source;
          scriptProcessorRef.current = processor;
          silentGainRef.current = silentGain;

          processor.onaudioprocess = (audioEvent) => {
            if (!isActiveRef.current || ws.readyState !== WebSocket.OPEN) return;
            const input = audioEvent.inputBuffer.getChannelData(0);
            audioEvent.outputBuffer.getChannelData(0).fill(0);

            let sum = 0;
            for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
            const rms = Math.sqrt(sum / input.length);
            setAudioLevel(Math.min(1, rms * 10));

            const pcmBase64 = float32ToBase64Pcm16(input, ctx.sampleRate, 16000);
            ws.send(
              JSON.stringify({
                realtimeInput: {
                  mediaChunks: [
                    {
                      mimeType: "audio/pcm;rate=16000",
                      data: pcmBase64,
                    },
                  ],
                },
              })
            );
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(ctx.destination);
          return;
        }

        const serverContent = msg.serverContent;
        if (!serverContent) return;

        if (serverContent.inputTranscription?.text) {
          liveUserBufferRef.current += serverContent.inputTranscription.text;
          onLiveTranscriptRef.current?.(
            "user",
            liveUserBufferRef.current,
            false
          );
        }

        if (serverContent.outputTranscription?.text) {
          liveAssistantBufferRef.current +=
            serverContent.outputTranscription.text;
          onLiveTranscriptRef.current?.(
            "assistant",
            liveAssistantBufferRef.current,
            false
          );
        }

        const parts = serverContent.modelTurn?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            updateState("speaking");
            enqueueLivePcmChunk(part.inlineData.data, 24000, () => {
              if (isActiveRef.current) updateState("listening");
            });
          }
        }

        if (serverContent.interrupted) {
          stopAllAudioPlayback();
          updateState("listening");
        }

        if (serverContent.turnComplete) {
          if (liveUserBufferRef.current.trim()) {
            onLiveTranscriptRef.current?.(
              "user",
              liveUserBufferRef.current.trim(),
              true
            );
            liveUserBufferRef.current = "";
          }
          if (liveAssistantBufferRef.current.trim()) {
            onLiveTranscriptRef.current?.(
              "assistant",
              liveAssistantBufferRef.current.trim(),
              true
            );
            liveAssistantBufferRef.current = "";
          }
        }
      } catch (err) {
        console.error("[Gemini Live] Frame parse error:", err);
      }
    };

    ws.onerror = async () => {
      if (!isActiveRef.current) return;
      cleanupHardware();
      onNoticeRef.current?.(
        "تعذر الاتصال بالصوت الفوري، جرى التبديل إلى الاستماع الذكي تلقائياً."
      );
      await startVadLoop();
    };

    ws.onclose = () => {
      if (isActiveRef.current && stateRef.current === "connecting") {
        cleanupHardware();
        startVadLoop().catch(() => stopSession());
      }
    };
  }, [
    cleanupHardware,
    dialect,
    startVadLoop,
    stopSession,
    updateState,
    voiceName,
  ]);

  const toggleSession = useCallback(async () => {
    unlockSafariAudio();

    if (isActiveRef.current && stateRef.current === "speaking") {
      stopAllAudioPlayback();
      preRollChunksRef.current = [];
      cooldownUntilRef.current = Date.now() + 180;
      updateState("listening");
      return;
    }

    if (isActiveRef.current) {
      stopSession();
      return;
    }

    setErrorMessage(null);
    isActiveRef.current = true;
    updateState("connecting");

    try {
      if (mode === "live") {
        await startGeminiLiveSession();
      } else {
        await startVadLoop();
      }
    } catch (err) {
      console.error("[VoiceSession] Failed to start:", err);
      isActiveRef.current = false;
      cleanupHardware();
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "يرجى السماح بالوصول إلى الميكروفون من إعدادات Safari للتحدث مع رفيقي."
          : "تعذر تشغيل الميكروفون. يمكنك المتابعة بالكتابة في الأسفل.";
      setErrorMessage(msg);
      updateState("error");
    }
  }, [
    cleanupHardware,
    mode,
    startGeminiLiveSession,
    startVadLoop,
    stopSession,
    updateState,
  ]);

  const setSpeakingState = useCallback(
    (speaking: boolean) => {
      if (!isActiveRef.current) return;
      if (speaking) {
        preRollChunksRef.current = [];
        updateState("speaking");
      } else {
        preRollChunksRef.current = [];
        cooldownUntilRef.current = Date.now() + POST_SPEECH_COOLDOWN_MS;
        updateState("listening");
      }
    },
    [updateState]
  );

  useEffect(() => {
    return () => {
      isActiveRef.current = false;
      cleanupHardware();
    };
  }, [cleanupHardware]);

  return {
    sessionState,
    isActive: sessionState !== "idle" && sessionState !== "error",
    audioLevel,
    errorMessage,
    toggleSession,
    stopSession,
    setSpeakingState,
  };
}
