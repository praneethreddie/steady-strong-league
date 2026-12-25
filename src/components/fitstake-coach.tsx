import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Globe, Mic, Send, ShieldCheck, Sparkles, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, FieldSelect } from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getAiStatus, sendCoachMessage, speakText, transcribeSpeech } from "@/lib/sarvam.functions";
import { languages } from "@/lib/fitness";
export function CoachPage() {
  const ws = useFitStake();
  const statusFn = useServerFn(getAiStatus);
  const status = useQuery({ queryKey: ["ai-status"], queryFn: () => statusFn() });
  const [text, setText] = useState("");
  const [language, setLanguage] = useState(ws.data?.profile.language ?? "en-IN");
  const [consent, setConsent] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audio, setAudio] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const send = useServerFn(sendCoachMessage);
  const speak = useServerFn(speakText);
  const transcribe = useServerFn(transcribeSpeech);
  const mutation = useMutation({
    mutationFn: () => send({ data: { text, language: language as "en-IN", consent: true } }),
    onSuccess: async (r) => {
      if (r.setupRequired)
        toast.info("Add the Sarvam API key to activate your coach. No AI request was made.");
      else {
        setText("");
        await ws.refresh();
      }
    },
    onError: (e) => toast.error(e.message),
  });
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const record = async () => {
    if (!ws.requireAccount()) return;
    if (!status.data?.configured) {
      toast.info("Voice transcription is waiting for Sarvam setup.");
      return;
    }
    if (!consent) {
      toast.info("Please allow sending your recording to Sarvam first.");
      return;
    }
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const type = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      if (!type) throw new Error("Audio recording is not supported on this browser");
      const r = new MediaRecorder(s, { mimeType: type });
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        setRecording(false);
        s.getTracks().forEach((t) => t.stop());
        if (timer.current) clearTimeout(timer.current);
        const blob = new Blob(chunks, { type });
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const base64 = String(reader.result).split(",")[1] ?? "";
            const result = await transcribe({
              data: {
                audio: base64,
                mime: type as "audio/webm",
                language: language as "en-IN",
                consent: true,
              },
            });
            setText(result.text);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Transcription failed");
          }
        };
        reader.readAsDataURL(blob);
      };
      r.start();
      setRecording(true);
      timer.current = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 28000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Microphone unavailable. Please type instead.");
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SUPPORT THAT SPEAKS YOUR LANGUAGE</div>
          <h1>In your corner. In your language.</h1>
          <p>Personal encouragement, grounded in your actual progress.</p>
        </div>
        <Pill kind={status.data?.configured ? "lime" : "neutral"}>
          {status.data?.configured ? "SARVAM CONNECTED" : "SARVAM SETUP PENDING"}
        </Pill>
      </div>
      <div className="coach-layout">
        <Panel className="chat-panel">
          <div className="chat-header">
            <span className="coach-icon">
              <Sparkles size={23} />
            </span>
            <div>
              <h3>Your FitStake coach</h3>
              <p>Supportive. Personal. Never judgmental.</p>
            </div>
            <FieldSelect
              label="Coach language"
              value={language}
              onChange={setLanguage}
              items={languages.map((l) => ({ value: l.code, label: l.name }))}
            />
          </div>
          <div className="chat-messages">
            {ws.data?.messages.length ? (
              ws.data.messages.map((m) => (
                <div key={m.id} className={`chat-message ${m.role}`}>
                  <span className="avatar">
                    {m.role === "assistant" ? (
                      <Sparkles size={17} />
                    ) : (
                      (ws.data?.profile.display_name.slice(0, 1) ?? "A")
                    )}
                  </span>
                  <div>
                    <small>{m.role === "assistant" ? "FitStake coach" : "You"}</small>
                    <p>{m.content}</p>
                    {m.role === "assistant" && (
                      <button
                        className="text-link"
                        onClick={async () => {
                          if (!consent) {
                            toast.info("Allow Sarvam access first");
                            return;
                          }
                          try {
                            const r = await speak({
                              data: {
                                text: m.content.slice(0, 2000),
                                language: language as "en-IN",
                                consent: true,
                              },
                            });
                            if (r.setupRequired)
                              toast.info("Speech playback requires Sarvam setup.");
                            else setAudio("data:audio/wav;base64," + r.audio);
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : "Playback unavailable");
                          }
                        }}
                      >
                        <Volume2 size={14} />
                        Listen
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="coach-welcome">
                <span className="coach-welcome-icon">
                  <Sparkles size={39} />
                </span>
                <h2>
                  Small questions.
                  <br />
                  Stronger habits.
                </h2>
                <p>
                  Ask about your workouts, league progress or nutrition.
                  <br />
                  Your coach will meet you where you are.
                </p>
                {!status.data?.configured && (
                  <div className="notice">
                    <ShieldCheck size={18} />
                    <span>
                      Sarvam is not connected yet. No generated answers or recordings are sent. Your
                      manual fitness tools remain available.
                    </span>
                  </div>
                )}
                <div className="quick-questions">
                  {[
                    "How many workouts are left this week?",
                    "Am I on track for my league reward?",
                    "How much protein have I logged today?",
                    "What are affordable protein-rich foods?",
                  ].map((q) => (
                    <button key={q} onClick={() => setText(q)}>
                      {q}
                      <ArrowUp size={14} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {audio && <audio controls src={audio} className="w-full" />}
          <div className="chat-composer">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              Allow my messages, recordings and relevant fitness progress to be sent to Sarvam.
              Photos and detailed GPS are excluded.
            </label>
            <div className="composer-input">
              <Textarea
                aria-label="Message your coach"
                placeholder="What’s on your mind?"
                value={text}
                maxLength={2000}
                onChange={(e) => setText(e.target.value)}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={recording ? "Stop recording" : "Record voice message"}
                onClick={() => void record()}
              >
                {recording ? <Square size={18} /> : <Mic size={19} />}
              </Button>
              <Button
                size="icon"
                aria-label="Send message"
                disabled={mutation.isPending || !text.trim()}
                onClick={() => {
                  if (!ws.requireAccount()) return;
                  if (!consent) {
                    toast.info("Please allow Sarvam access first.");
                    return;
                  }
                  mutation.mutate();
                }}
              >
                <ArrowUp size={20} />
              </Button>
            </div>
            <p>Encouragement, not medical advice. Your wellbeing comes first.</p>
          </div>
        </Panel>
        <div className="coach-side">
          <Panel>
            <Globe size={25} />
            <h3>A little closer to home.</h3>
            <p>Speak freely in English, Telugu, Hindi, Tamil, Kannada or Malayalam.</p>
            <div className="language-tags">
              {languages.map((l) => (
                <Pill kind="neutral" key={l.code}>
                  {l.name}
                </Pill>
              ))}
            </div>
          </Panel>
          <Panel>
            <ShieldCheck size={25} />
            <h3>Real progress. Honest answers.</h3>
            <p>
              When connected, your coach uses your recorded workouts, nutrition and league rules. If
              it doesn’t know, it says so.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
