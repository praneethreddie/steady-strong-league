import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  ArrowUp,
  AudioLines,
  ChartNoAxesColumn,
  Globe,
  Lightbulb,
  LoaderCircle,
  Mic,
  ShieldCheck,
  Square,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Panel, FieldSelect, CoachLogo } from "./fitstake-ui";
import { SarvamPermission, useSarvamPermission } from "./fitstake-sarvam-permission";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { getAiStatus, sendCoachMessage, transcribeSpeech } from "@/lib/sarvam.functions";
import { useCoachVoice } from "./fitstake-coach-voice";
import { RingoCallScreen, useRingoCall } from "./fitstake-voice-call";
import { languages, today } from "@/lib/fitness";
import { leagueTiming } from "@/lib/coach-context";
import { correctCoachCalendar } from "@/lib/coach-reply-safety";

const questions = [
  "What exercises are in my plan today, and which are marked complete?",
  "Help me adjust my workout plan for my goals and equipment.",
  "Show me a free tutorial for an exercise in my plan.",
  "How many days are left in my league?",
  "How many workouts are left this week?",
  "What did I eat today and yesterday?",
  "How much protein do I still need today?",
];

function CoachName() {
  return (
    <div className="chat-from">
      <span className="coach-avatar small">
        <CoachLogo size={26} />
      </span>
      Ringo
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
    <Panel className="tone-lavender">
      <h2 className="mb-3 text-base font-extrabold">Your numbers right now</h2>
      <dl className="fact-grid">
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className="small mt-3 break-words">
        {league ? league.name : "Join a league to track days left."}
      </p>
    </Panel>
  );
}

function AboutCoach() {
  return (
    <>
      <Glance />
      <Panel>
        <h2 className="text-base font-extrabold">Your workout planning companion</h2>
        <p className="muted small mt-2">
          Review your saved exercises, today’s checks and recent completion logs. Ask for plan
          ideas, technique tips or free tutorials. Apply changes in Workouts; chat never marks
          exercises complete.
        </p>
        <Link
          to="/workouts"
          className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
        >
          Open workout plan
        </Link>
      </Panel>
      <Panel>
        <Globe size={22} />
        <h2 className="mt-2 text-base font-extrabold">A little closer to home</h2>
        <p className="muted small">Speak in English, Telugu, Hindi, Tamil, Kannada or Malayalam.</p>
      </Panel>
      <Panel>
        <ShieldCheck size={22} />
        <h2 className="mt-2 text-base font-extrabold">Honest answers</h2>
        <p className="muted small">
          Ringo quotes only what you have logged. If it doesn’t know, it says so.
        </p>
      </Panel>
    </>
  );
}

export function CoachPage({
  embedded = false,
  visible = true,
}: {
  embedded?: boolean;
  visible?: boolean;
}) {
  const ws = useFitStake();
  const statusFn = useServerFn(getAiStatus);
  const status = useQuery({ queryKey: ["ai-status"], queryFn: () => statusFn() });
  const [text, setText] = useState("");
  const [picked, setLanguage] = useState<string | null>(null);
  const language = picked ?? ws.data?.profile.language ?? "en-IN";
  const { requestPermission, permissionDialog } = useSarvamPermission();
  const voice = useCoachVoice(requestPermission);
  const call = useRingoCall({ requestPermission, onTurn: () => ws.refresh() });
  const endCall = call.end;
  const userId = ws.user?.id;
  // Closing the chat or changing account hangs up and releases the microphone.
  useEffect(() => {
    if (!visible) endCall();
    return endCall;
  }, [visible, userId, endCall]);
  const [about, setAbout] = useState(false);
  const [ideas, setIdeas] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const send = useServerFn(sendCoachMessage);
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
  const submit = async (value: string) => {
    const question = value.trim();
    if (!question || mutation.isPending || !ws.requireAccount()) return;
    if (!(await requestPermission())) return;
    mutation.mutate(question);
  };
  const record = async () => {
    if (!ws.requireAccount()) return;
    if (!status.data?.configured) {
      toast.info("Voice transcription is waiting for Sarvam setup.");
      return;
    }
    if (recording) {
      recorder.current?.stop();
      return;
    }
    if (!(await requestPermission())) return;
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
  const talk = () => {
    if (!ws.requireAccount()) return;
    if (!status.data?.configured) {
      toast.info("Voice conversation is waiting for Sarvam setup.");
      return;
    }
    voice.stop();
    void call.start(language);
  };
  const messages = ws.data?.messages ?? [];
  const loading = !!ws.user && !ws.data && !ws.loadFailed;
  const hasChat = messages.length > 0 || mutation.isPending;
  const suggestions = (
    <div className="suggestions">
      {questions.map((q) => (
        <button
          type="button"
          key={q}
          onClick={() => {
            setText(q);
            setIdeas(false);
          }}
        >
          {q}
        </button>
      ))}
    </div>
  );
  return (
    <div className={`coach-layout ${embedded ? "coach-embedded" : ""}`}>
      <Panel className="chat-panel">
        {voice.player}
        {call.phase ? (
          <RingoCallScreen call={call} />
        ) : (
          <>
            <div className="chat-header">
              <span className="coach-avatar">
                <CoachLogo size={40} />
              </span>
              <div className="chat-title">
                <h1>Ringo</h1>
                <p>
                  {status.data
                    ? status.data.configured
                      ? "Sarvam connected"
                      : "Sarvam setup pending"
                    : "Your fitness companion"}
                </p>
              </div>
              <div className="chat-language">
                <FieldSelect
                  label="Coach language"
                  value={language}
                  onChange={setLanguage}
                  items={languages.map((l) => ({ value: l.code, label: l.name }))}
                />
              </div>
              <button
                type="button"
                className="icon-button coach-only-mobile"
                aria-label="Your numbers and coach info"
                onClick={() => setAbout(true)}
              >
                <ChartNoAxesColumn size={19} />
              </button>
            </div>
            {loading ? (
              <div className="coach-welcome" role="status">
                <Shimmer>Loading your conversation…</Shimmer>
              </div>
            ) : hasChat ? (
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
                            {correctCoachCalendar(m.content, m.created_at.slice(0, 10))}
                          </MessageResponse>
                        ) : (
                          <p className="user-text">{m.content}</p>
                        )}
                      </MessageContent>
                      {m.role === "assistant" && (
                        <button
                          type="button"
                          className="listen-button"
                          disabled={voice.pending !== null}
                          aria-pressed={voice.active === m.id}
                          onClick={() =>
                            void voice.listen(
                              m.id,
                              correctCoachCalendar(m.content, m.created_at.slice(0, 10)),
                              m.language ?? language,
                            )
                          }
                        >
                          {voice.pending === m.id ? (
                            <LoaderCircle size={16} className="animate-spin" />
                          ) : voice.active === m.id ? (
                            <Square size={16} />
                          ) : (
                            <Volume2 size={16} />
                          )}
                          {voice.pending === m.id
                            ? "Preparing voice…"
                            : voice.active === m.id
                              ? "Stop"
                              : "Listen"}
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
                <h2>Small questions. Stronger habits.</h2>
                <p>
                  Ringo reads your workout plan, completion checks and fitness records. Try one of
                  these.
                </p>
                {status.data && !status.data.configured && (
                  <div className="notice">
                    Sarvam is not connected yet. No generated answers or recordings are sent.
                  </div>
                )}
                {suggestions}
              </div>
            )}
            {hasChat && (
              <>
                {ideas && <div className="suggestion-drawer">{suggestions}</div>}
                <button
                  type="button"
                  className="suggestion-toggle"
                  aria-expanded={ideas}
                  onClick={() => setIdeas((v) => !v)}
                >
                  <Lightbulb size={16} />
                  {ideas ? "Hide suggestions" : "Suggestions"}
                </button>
              </>
            )}
            <div className="chat-composer">
              <PromptInput onSubmit={(message) => void submit(message.text)}>
                <PromptInputTextarea
                  aria-label="Message your coach"
                  placeholder="Ask Ringo…"
                  value={text}
                  maxLength={2000}
                  onChange={(e) => setText(e.target.value)}
                />
                <PromptInputFooter className="justify-between">
                  <div className="composer-tools">
                    <PromptInputButton
                      aria-label={recording ? "Stop recording" : "Record voice message"}
                      onClick={() => void record()}
                    >
                      {recording ? <Square size={18} /> : <Mic size={18} />}
                    </PromptInputButton>
                    <PromptInputButton
                      className="talk-button"
                      disabled={recording || mutation.isPending}
                      onClick={talk}
                    >
                      <AudioLines size={18} />
                      Talk to Ringo
                    </PromptInputButton>
                  </div>
                  <PromptInputSubmit
                    aria-label="Send message"
                    status={mutation.isPending ? "submitted" : "ready"}
                    disabled={mutation.isPending || !text.trim()}
                  >
                    {mutation.isPending ? undefined : <ArrowUp size={18} />}
                  </PromptInputSubmit>
                </PromptInputFooter>
              </PromptInput>
              <SarvamPermission />
              <p>Fitness, nutrition & wellbeing only. Encouragement, not medical advice.</p>
            </div>
          </>
        )}
      </Panel>
      {!embedded && (
        <div className="coach-side">
          <AboutCoach />
        </div>
      )}
      <Sheet open={about} onOpenChange={setAbout}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>About Ringo</SheetTitle>
            <SheetDescription>Your numbers, languages and how answers work.</SheetDescription>
          </SheetHeader>
          <div className="sheet-stack mt-4">
            <AboutCoach />
          </div>
        </SheetContent>
      </Sheet>
      {permissionDialog}
    </div>
  );
}
