import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PhoneOff, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import companion from "@/assets/gorilla-companion.asset.json";
import { sendCoachMessage, speakText, transcribeSpeech } from "@/lib/sarvam.functions";
import { languages } from "@/lib/fitness";
import { SarvamPermission } from "./fitstake-sarvam-permission";
import { Button } from "./ui/button";

const greetings: Record<string, string> = {
  "en-IN": "Hi, Ringo here. How can I help?",
  "te-IN": "హాయ్, నేను రింగో. మీకు ఎలా సహాయం చేయగలను?",
  "hi-IN": "नमस्ते, मैं रिंगो हूँ। मैं आपकी कैसे मदद करूँ?",
  "ta-IN": "வணக்கம், நான் ரிங்கோ. உங்களுக்கு எப்படி உதவலாம்?",
  "kn-IN": "ನಮಸ್ಕಾರ, ನಾನು ರಿಂಗೋ. ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
  "ml-IN": "ഹായ്, ഞാൻ റിംഗോ. എങ്ങനെ സഹായിക്കണം?",
};

const TICK_MS = 100;
/** A pause this long after speaking hands the turn to Ringo. */
const PAUSE_MS = 1200;
/** Sarvam's short-recording limit is 30 seconds. */
const CLIP_MS = 28000;
/** A silent recording is thrown away and restarted, so clips stay short. */
const RESTART_MS = 6000;
/** The microphone is released after this long with nothing said. */
const IDLE_MS = 60000;

export type CallPhase = "connecting" | "listening" | "thinking" | "speaking" | "error";
type Mime = "audio/webm" | "audio/mp4" | "audio/ogg";
type Call = {
  ctx: AudioContext;
  language: "en-IN";
  over: boolean;
  stream: MediaStream | null;
  analyser: AnalyserNode | null;
  type: Mime;
  timer: ReturnType<typeof setInterval> | null;
  recorder: MediaRecorder | null;
  sendNow: (() => void) | null;
  interrupt: (() => void) | null;
};

const spokenText = (text: string) =>
  text
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/[*_`#>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("The recording could not be read."));
    reader.readAsDataURL(blob);
  });

/** Records until the member pauses. Resolves null when nothing was said. */
function recordTurn(c: Call, level: (value: number) => void) {
  return new Promise<Blob | null>((resolve) => {
    if (!c.stream || !c.analyser) return resolve(null);
    const analyser = c.analyser;
    const recorder = new MediaRecorder(c.stream, { mimeType: c.type });
    const chunks: Blob[] = [];
    const samples = new Uint8Array(analyser.fftSize);
    const started = Date.now();
    let spokeAt = 0;
    let loudTicks = 0;
    let floor = 0.01;
    let keep = false;
    const stop = (send: boolean) => {
      keep = send;
      if (c.timer) clearInterval(c.timer);
      if (recorder.state === "recording") recorder.stop();
    };
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      level(0);
      resolve(keep ? new Blob(chunks, { type: c.type }) : null);
    };
    c.recorder = recorder;
    c.sendNow = () => stop(true);
    recorder.start();
    c.timer = setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const v of samples) sum += ((v - 128) / 128) ** 2;
      const volume = Math.sqrt(sum / samples.length);
      floor = Math.min(volume, floor * 1.02 + 0.0001);
      // Louder than the room, sustained for two ticks, counts as speech.
      const loud = volume > Math.min(0.08, Math.max(0.015, floor * 3));
      loudTicks = loud ? loudTicks + 1 : 0;
      const now = Date.now();
      if (loudTicks >= 2) spokeAt = now;
      level(Math.min(1, volume * 8));
      if (spokeAt && now - spokeAt >= PAUSE_MS) stop(true);
      else if (now - started >= CLIP_MS) stop(spokeAt > 0);
      else if (!spokeAt && now - started >= RESTART_MS) stop(false);
    }, TICK_MS);
  });
}

export function useRingoCall({
  requestPermission,
  onTurn,
}: {
  requestPermission: () => Promise<boolean>;
  onTurn: () => unknown;
}) {
  const send = useServerFn(sendCoachMessage);
  const transcribe = useServerFn(transcribeSpeech);
  const speak = useServerFn(speakText);
  const call = useRef<Call | null>(null);
  const orb = useRef<HTMLButtonElement | null>(null);
  const [phase, setPhase] = useState<CallPhase | null>(null);
  const [language, setLanguage] = useState("en-IN");
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");
  const [problem, setProblem] = useState("");

  const end = useCallback(() => {
    const c = call.current;
    if (!c) return;
    call.current = null;
    c.over = true;
    if (c.timer) clearInterval(c.timer);
    if (c.recorder?.state === "recording") c.recorder.stop();
    c.interrupt?.();
    c.stream?.getTracks().forEach((t) => t.stop());
    void c.ctx.close().catch(() => {});
    setPhase(null);
  }, []);

  useEffect(() => {
    // Never keep the microphone open in the background.
    const hidden = () => {
      if (document.hidden) end();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      end();
    };
  }, [end]);

  const say = async (c: Call, text: string) => {
    const result = await speak({
      data: { text: text.slice(0, 2000), language: c.language, consent: true },
    });
    if (c.over) return;
    if (result.setupRequired || !result.audio)
      throw new Error("Sarvam returned no audio. Please try again.");
    const bytes = Uint8Array.from(atob(result.audio), (ch) => ch.charCodeAt(0));
    const buffer = await c.ctx.decodeAudioData(bytes.buffer);
    if (c.over) return;
    await c.ctx.resume();
    setPhase("speaking");
    await new Promise<void>((done) => {
      const source = c.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(c.ctx.destination);
      source.onended = () => done();
      c.interrupt = () => source.stop();
      source.start();
    });
    c.interrupt = null;
  };

  const converse = async (c: Call, greet: boolean) => {
    try {
      if (greet) {
        const hello = greetings[c.language] ?? greetings["en-IN"] ?? "";
        setReply(hello);
        await say(c, hello);
      }
      let lastTurn = Date.now();
      while (!c.over) {
        if (Date.now() - lastTurn >= IDLE_MS) {
          end();
          toast.info("Conversation ended after a minute of quiet.");
          return;
        }
        setPhase("listening");
        const clip = await recordTurn(c, (value) =>
          orb.current?.style.setProperty("--level", value.toFixed(2)),
        );
        if (c.over) return;
        if (!clip) continue;
        setPhase("thinking");
        const audio = await toBase64(clip);
        const words = await transcribe({
          data: { audio, mime: c.type, language: c.language, consent: true },
        });
        if (c.over) return;
        if (words.setupRequired) throw new Error("Voice conversation requires Sarvam setup.");
        const question = words.text.trim().slice(0, 2000);
        if (!question) continue;
        setHeard(question);
        setReply("");
        const answer = await send({
          data: { text: question, language: c.language, consent: true, spoken: true },
        });
        if (answer.setupRequired) throw new Error("Voice conversation requires Sarvam setup.");
        void onTurn();
        if (c.over) return;
        const text = spokenText(answer.response);
        setReply(text);
        if (text) await say(c, text);
        lastTurn = Date.now();
      }
    } catch (error) {
      if (c.over) return;
      setProblem(
        error instanceof Error ? error.message : "Something went wrong. Please try again.",
      );
      setPhase("error");
    }
  };

  const start = async (chosen: string) => {
    if (call.current) return;
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined" ||
      typeof AudioContext === "undefined"
    ) {
      toast.error("Voice conversation is not supported on this browser. Please type instead.");
      return;
    }
    const type = (["audio/webm", "audio/mp4", "audio/ogg"] as const).find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    if (!type) {
      toast.error("Audio recording is not supported on this browser.");
      return;
    }
    // Created during the tap, so phones allow Ringo's replies to play later.
    const ctx = new AudioContext();
    void ctx.resume();
    const c: Call = {
      ctx,
      language: chosen as "en-IN",
      over: false,
      stream: null,
      analyser: null,
      type,
      timer: null,
      recorder: null,
      sendNow: null,
      interrupt: null,
    };
    call.current = c;
    if (!(await requestPermission())) return end();
    if (c.over) return;
    setLanguage(chosen);
    setHeard("");
    setReply("");
    setProblem("");
    setPhase("connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (c.over) return stream.getTracks().forEach((t) => t.stop());
      c.stream = stream;
      c.analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(c.analyser);
    } catch {
      if (c.over) return;
      end();
      toast.error("Microphone unavailable. Allow microphone access, or type instead.");
      return;
    }
    await converse(c, true);
  };

  return {
    phase,
    language,
    heard,
    reply,
    problem,
    orb,
    start,
    end,
    tap: () => {
      if (phase === "speaking") call.current?.interrupt?.();
      else if (phase === "listening") call.current?.sendNow?.();
    },
    retry: () => {
      const c = call.current;
      if (!c) return;
      setProblem("");
      setPhase("connecting");
      void converse(c, false);
    },
  };
}

const titles: Record<CallPhase, string> = {
  connecting: "Connecting…",
  listening: "Listening…",
  thinking: "Ringo is thinking…",
  speaking: "Ringo is speaking",
  error: "That didn’t work",
};

export function RingoCallScreen({ call }: { call: ReturnType<typeof useRingoCall> }) {
  const { phase } = call;
  if (!phase) return null;
  const hint = {
    connecting: "Allow the microphone if your browser asks.",
    listening: "Just talk. Ringo replies when you pause.",
    thinking: "Checking your records.",
    speaking: "Tap Ringo to interrupt.",
    error: call.problem,
  }[phase];
  const name = languages.find((l) => l.code === call.language)?.name ?? "English";
  return (
    <section className="ringo-call" aria-label="Voice conversation with Ringo">
      <p className="ringo-call-language">Talking with Ringo · {name}</p>
      <button
        type="button"
        ref={call.orb}
        className="ringo-orb"
        data-phase={phase}
        disabled={phase !== "speaking" && phase !== "listening"}
        aria-label={
          phase === "speaking"
            ? "Interrupt Ringo"
            : phase === "listening"
              ? "Send what I said"
              : "Ringo"
        }
        onClick={call.tap}
      >
        <img src={companion.url} width={78} height={97} alt="" />
      </button>
      <div role="status">
        <h2>{titles[phase]}</h2>
        <p className="muted small">{hint}</p>
      </div>
      <div className="ringo-captions" aria-live="polite">
        {call.heard && <p className="ringo-you">{call.heard}</p>}
        {call.reply && <p>{call.reply}</p>}
      </div>
      <div className="ringo-call-actions">
        {phase === "error" && (
          <Button variant="outline" onClick={call.retry}>
            <RotateCcw size={18} />
            Try again
          </Button>
        )}
        <Button variant="destructive" onClick={call.end}>
          <PhoneOff size={18} />
          End conversation
        </Button>
      </div>
      <SarvamPermission />
    </section>
  );
}
