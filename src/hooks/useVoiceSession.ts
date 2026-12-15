"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  blobToBase64,
  enqueueLivePcmChunk,
  float32ToBase64Pcm16,
  getPreferredRecordingMimeType,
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
  onLiveTranscript?: (role: "user" | "assistant", text: string, isFinal: boolean) => void;
  /** Called if Live mode is unavailable and automatically falls back to Smart VAD */
  onNotice?: (message: string) => void;
}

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

  const isActiveRef = useRef(false);
  const stateRef = useRef<VoiceSessionState>("idle");
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const noiseFloorRef = useRef<number>(0.015);
  const speechStartedAtRef = useRef<number>(0);
  const lastVoiceAtRef = useRef<number>(0);
  const isRecordingSpeechRef = useRef<boolean>(false);

  // Gemini Live WebSocket refs
  const wsRef = useRef<WebSocket | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const liveUserBufferRef = useRef<string>("");
  const liveAssistantBufferRef = useRef<string>("");

  const updateState = useCallback((next: VoiceSessionState) => {
    stateRef.current = next;
    setSessionState(next);
  }, []);

  const cleanupHardware = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    recorderRef.current = null;
    chunksRef.current = [];
    isRecordingSpeechRef.current = false;

    if (scriptProcessorRef.current) {
      try {
        scriptProcessorRef.current.disconnect();
      } catch {
        // Ignore
      }
      scriptProcessorRef.current = null;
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
    analyserRef.current = null;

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
   * Starts the Smart VAD hands-free microphone monitoring & utterance loop.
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

    mediaStreamRef.current = stream;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);

    micSourceRef.current = source;
    analyserRef.current = analyser;

    const mimeType = getPreferredRecordingMimeType();
    const timeDomain = new Float32Array(analyser.fftSize);
    noiseFloorRef.current = 0.014;

    updateState("listening");

    const beginSpeechCapture = () => {
      if (!mediaStreamRef.current || isRecordingSpeechRef.current) return;
      try {
        const recorder = mimeType
          ? new MediaRecorder(mediaStreamRef.current, { mimeType })
          : new MediaRecorder(mediaStreamRef.current);

        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          const capturedChunks = chunksRef.current;
          chunksRef.current = [];
          const speechDurationMs = Date.now() - speechStartedAtRef.current;

          // Ignore tiny accidental clicks or background thumps (< 380ms)
          if (
            !isActiveRef.current ||
            capturedChunks.length === 0 ||
            speechDurationMs < 380
          ) {
            if (isActiveRef.current && stateRef.current !== "thinking") {
              updateState("listening");
            }
            return;
          }

          const finalMime = recorder.mimeType || mimeType || "audio/mp4";
          const blob = new Blob(capturedChunks, { type: finalMime });
          if (blob.size < 1200) {
            if (isActiveRef.current) updateState("listening");
            return;
          }

          updateState("thinking");
          try {
            const base64 = await blobToBase64(blob);
            // Strip codec params for Gemini inlineData mimeType compatibility
            const cleanMime = finalMime.split(";")[0] || "audio/mp4";
            await onAudioUtterance(base64, cleanMime);
          } catch (err) {
            console.error("[VAD] Utterance error:", err);
            onNotice?.("تعذر معالجة الصوت، حاول التحدث مجدداً يا صديقي.");
          } finally {
            if (isActiveRef.current) {
              updateState("listening");
            }
          }
        };

        recorder.start(150);
        recorderRef.current = recorder;
        isRecordingSpeechRef.current = true;
        speechStartedAtRef.current = Date.now();
        lastVoiceAtRef.current = Date.now();
        updateState("hearing");
      } catch (err) {
        console.error("[VAD] MediaRecorder start failed:", err);
      }
    };

    const finishSpeechCapture = () => {
      if (!isRecordingSpeechRef.current) return;
      isRecordingSpeechRef.current = false;
      if (recorderRef.current && recorderRef.current.state === "recording") {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
    };

    const tick = () => {
      if (!isActiveRef.current || !analyserRef.current) return;

      analyserRef.current.getFloatTimeDomainData(timeDomain);
      let sumSquares = 0;
      for (let i = 0; i < timeDomain.length; i++) {
        const v = timeDomain[i];
        sumSquares += v * v;
      }
      const rms = Math.sqrt(sumSquares / timeDomain.length);
      const normalized = Math.min(1, rms * 7.5);
      setAudioLevel(normalized);

      const current = stateRef.current;
      const now = Date.now();

      if (current === "listening" || current === "hearing") {
        // Slowly adapt ambient noise floor when user isn't speaking
        if (!isRecordingSpeechRef.current) {
          noiseFloorRef.current =
            noiseFloorRef.current * 0.96 + Math.min(rms, 0.05) * 0.04;
        }

        const startThreshold = Math.max(0.026, noiseFloorRef.current * 2.4);
        const continueThreshold = Math.max(0.018, noiseFloorRef.current * 1.7);

        if (!isRecordingSpeechRef.current) {
          if (rms > startThreshold) {
            beginSpeechCapture();
          }
        } else {
          if (rms > continueThreshold) {
            lastVoiceAtRef.current = now;
          } else if (now - lastVoiceAtRef.current > vadSilenceMs) {
            finishSpeechCapture();
          } else if (now - speechStartedAtRef.current > 24000) {
            // Safety cap at 24 seconds per continuous utterance
            finishSpeechCapture();
          }
        }
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [onAudioUtterance, onNotice, updateState, vadSilenceMs]);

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
      onNotice?.(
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

          // Begin streaming 16kHz PCM mic frames
          const source = ctx.createMediaStreamSource(stream);
          const processor = ctx.createScriptProcessor(4096, 1, 1);
          micSourceRef.current = source;
          scriptProcessorRef.current = processor;

          processor.onaudioprocess = (audioEvent) => {
            if (!isActiveRef.current || ws.readyState !== WebSocket.OPEN) return;
            const input = audioEvent.inputBuffer.getChannelData(0);

            // Compute mic level for central orb
            let sum = 0;
            for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
            const rms = Math.sqrt(sum / input.length);
            setAudioLevel(Math.min(1, rms * 7));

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
          processor.connect(ctx.destination);
          return;
        }

        const serverContent = msg.serverContent;
        if (!serverContent) return;

        // Input transcription (user's live Arabic speech)
        if (serverContent.inputTranscription?.text) {
          liveUserBufferRef.current += serverContent.inputTranscription.text;
          onLiveTranscript?.("user", liveUserBufferRef.current, false);
        }

        // Output transcription (Rafeeqi's live Arabic speech)
        if (serverContent.outputTranscription?.text) {
          liveAssistantBufferRef.current += serverContent.outputTranscription.text;
          onLiveTranscript?.("assistant", liveAssistantBufferRef.current, false);
        }

        // Streaming 24kHz PCM audio reply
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
            onLiveTranscript?.("user", liveUserBufferRef.current.trim(), true);
            liveUserBufferRef.current = "";
          }
          if (liveAssistantBufferRef.current.trim()) {
            onLiveTranscript?.(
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
      onNotice?.(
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
    onLiveTranscript,
    onNotice,
    startVadLoop,
    stopSession,
    updateState,
    voiceName,
  ]);

  /**
   * Called synchronously from the user's tap on the central Voice Orb.
   */
  const toggleSession = useCallback(async () => {
    // 1. Unlock iOS Safari AudioContext synchronously inside user gesture
    unlockSafariAudio();

    // If AI is currently speaking, tapping acts as barge-in (interrupt & listen)
    if (isActiveRef.current && stateRef.current === "speaking") {
      stopAllAudioPlayback();
      updateState("listening");
      return;
    }

    // If active, pause/stop the hands-free loop
    if (isActiveRef.current) {
      stopSession();
      return;
    }

    // Start new hands-free conversation session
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

  /**
   * Allows parent component to reflect AI speaking state cleanly during VAD playback.
   */
  const setSpeakingState = useCallback(
    (speaking: boolean) => {
      if (!isActiveRef.current) return;
      updateState(speaking ? "speaking" : "listening");
    },
    [updateState]
  );

  // Stop hardware cleanly on unmount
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
