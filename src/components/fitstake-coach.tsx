import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Dumbbell, Globe, Mic, ShieldCheck, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, FieldSelect } from "./fitstake-ui";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputButton,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { getAiStatus, sendCoachMessage, speakText, transcribeSpeech } from "@/lib/sarvam.functions";
import { languages, today } from "@/lib/fitness";
import { leagueTiming } from "@/lib/coach-context";

const questions = [
  "How many days are left in my league?",
  "How many workouts are left this week?",
  "What did I eat today and yesterday?",
  "How much protein do I still need today?",
  "What are affordable protein-rich foods?",
];

function CoachName() {
  return (
    <div className="chat-from">
      <span className="coach-avatar small">
        <Dumbbell size={15} />
      </span>
      FitStake coach
    </div>
  );
}

function Glance() {
  const ws = useFitStake();
  if (!ws.data) return null;
  const stats = (ws.data.stats ?? {}) as Record<string, number>;
  const progress = (ws.data.progress ?? {}) as Record<string, number | string>;
  const league = ws.data.leagues.find((l) => l.id === progress["league_id"]);
  const items = [
    {
      label: "Days left",
      value: league ? leagueTiming(today(), league).days_left_including_today : "—",
    },
    {
      label: "League visits",
      value: league ? `${progress["visits"] ?? 0}/${progress["required"] ?? 0}` : "—",
    },
    { label: "Protein today", value: `${Math.round(stats["protein"] ?? 0)} g` },
    { label: "Calories today", value: Math.round(stats["calories"] ?? 0) },
  ];
  return (
    <Panel className="glance-panel">
      <h3>Your numbers right now</h3>
      <dl className="glance-grid">
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <p>{league ? league.name : "Join a league to track days left."}</p>
    </Panel>
  );
}

export function CoachPage() {
  const ws = useFitStake();
  const statusFn = useServerFn(getAiStatus);
  const status = useQuery({ queryKey: ["ai-status"], queryFn: () => statusFn() });
  const [text, setText] = useState("");
  const [picked, setLanguage] = useState<string | null>(null);
  const language = picked ?? ws.data?.profile.language ?? "en-IN";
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
    mutationFn: (question: string) =>
      send({ data: { text: question, language: language as "en-IN", consent: true } }),
    onMutate: () => setText(""),
    onSuccess: async (r, question) => {
      if (r.setupRequired) {
        setText(question);
        toast.info("Add the Sarvam API key to activate your coach. No AI request was made.");
      } else await ws.refresh();
    },
    onError: (e, question) => {
      setText(question);
      toast.error(e.message);
    },
  });
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const submit = (value: string) => {
    const question = value.trim();
    if (!question || mutation.isPending || !ws.requireAccount()) return;
    if (!consent) {
      toast.info("Please tick the Sarvam permission box first.");
      return;
    }
    mutation.mutate(question);
  };
  const listen = async (content: string) => {
    if (!consent) {
      toast.info("Allow Sarvam access first");
      return;
    }
    try {
      const r = await speak({
        data: { text: content.slice(0, 2000), language: language as "en-IN", consent: true },
      });
      if (r.setupRequired) toast.info("Speech playback requires Sarvam setup.");
      else setAudio("data:audio/wav;base64," + r.audio);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Playback unavailable");
    }
  };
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
  const messages = ws.data?.messages ?? [];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SUPPORT THAT SPEAKS YOUR LANGUAGE</div>
          <h1>In your corner. In your language.</h1>
          <p>Answers built from your own workouts, meals and league.</p>
        </div>
        {status.data && (
          <Pill kind={status.data.configured ? "lime" : "neutral"}>
            {status.data.configured ? "SARVAM CONNECTED" : "SARVAM SETUP PENDING"}
          </Pill>
        )}
      </div>
      <div className="coach-layout">
        <Panel className="chat-panel">
          <div className="chat-header">
            <span className="coach-avatar">
              <Dumbbell size={21} />
            </span>
            <div className="chat-title">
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
          {messages.length || mutation.isPending ? (
            <Conversation className="chat-messages">
              <ConversationContent className="chat-content">
                {messages.map((m) => (
                  <Message
                    key={m.id}
                    from={m.role === "assistant" ? "assistant" : "user"}
                    className="chat-message"
                  >
                    {m.role === "assistant" && <CoachName />}
                    <MessageContent>
                      {m.role === "assistant" ? (
                        <MessageResponse
                          className="coach-answer"
                          controls={false}
                          components={{ img: () => null }}
                        >
                          {m.content}
                        </MessageResponse>
                      ) : (
                        <p className="user-text">{m.content}</p>
                      )}
                    </MessageContent>
                    {m.role === "assistant" && (
                      <button
                        type="button"
                        className="listen-button"
                        onClick={() => void listen(m.content)}
                      >
                        <Volume2 size={14} />
                        Listen
                      </button>
                    )}
                  </Message>
                ))}
                {mutation.isPending && (
                  <>
                    <Message from="user" className="chat-message">
                      <MessageContent>
                        <p className="user-text">{mutation.variables}</p>
                      </MessageContent>
                    </Message>
                    <Message from="assistant" className="chat-message">
                      <CoachName />
                      <Shimmer>Checking your progress…</Shimmer>
                    </Message>
                  </>
                )}
              </ConversationContent>
              <ConversationScrollButton aria-label="Jump to latest message" />
            </Conversation>
          ) : (
            <div className="coach-welcome">
              <span className="coach-avatar large">
                <Dumbbell size={34} />
              </span>
              <h2>Small questions. Stronger habits.</h2>
              <p>
                Ask about days left, workouts remaining or what you have eaten. Your coach reads
                your own records.
              </p>
              {status.data && !status.data.configured && (
                <div className="notice">
                  Sarvam is not connected yet. No generated answers or recordings are sent.
                </div>
              )}
            </div>
          )}
          {audio && <audio controls autoPlay src={audio} className="chat-audio" />}
          <div className="quick-questions">
            {questions.map((q) => (
              <button type="button" key={q} onClick={() => setText(q)}>
                {q}
              </button>
            ))}
          </div>
          <div className="chat-composer">
            <PromptInput onSubmit={(message) => submit(message.text)}>
              <PromptInputTextarea
                aria-label="Message your coach"
                placeholder="Ask about your week, meals or league…"
                value={text}
                maxLength={2000}
                onChange={(e) => setText(e.target.value)}
              />
              <PromptInputFooter className="justify-between">
                <PromptInputButton
                  aria-label={recording ? "Stop recording" : "Record voice message"}
                  onClick={() => void record()}
                >
                  {recording ? <Square size={17} /> : <Mic size={17} />}
                </PromptInputButton>
                <PromptInputSubmit
                  aria-label="Send message"
                  status={mutation.isPending ? "submitted" : "ready"}
                  disabled={mutation.isPending || !text.trim()}
                >
                  {mutation.isPending ? undefined : <ArrowUp size={17} />}
                </PromptInputSubmit>
              </PromptInputFooter>
            </PromptInput>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              Allow my messages, recordings, meals and fitness progress to be sent to Sarvam. Photos
              and detailed GPS are excluded.
            </label>
            <p>Encouragement, not medical advice.</p>
          </div>
        </Panel>
        <div className="coach-side">
          <Glance />
          <Panel>
            <Globe size={24} />
            <h3>A little closer to home.</h3>
            <p>Speak in English, Telugu, Hindi, Tamil, Kannada or Malayalam.</p>
          </Panel>
          <Panel>
            <ShieldCheck size={24} />
            <h3>Honest answers.</h3>
            <p>Your coach quotes only what you have logged. If it doesn’t know, it says so.</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
