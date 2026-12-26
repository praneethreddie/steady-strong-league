import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Camera,
  ChevronLeft,
  Minus,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  SwitchCamera,
} from "lucide-react";
import { Button } from "./ui/button";
import { Sticker, StickerCredit } from "./fitstake-ui";
import { stickers } from "@/lib/stickers";
import { exerciseConfigs, exerciseList, type ExerciseKey } from "@/lib/training/exercises";
import { createPoseSmoother, type PoseFrame } from "@/lib/training/geometry";
import { startPoseTracker, type PoseTracker } from "@/lib/training/pose-client";
import { createRepEngine, type Counts, type RepEngine } from "@/lib/training/rep-engine";
import { createSetupCheck, type SetupStatus } from "@/lib/training/setup-check";

type Stage = "pick" | "loading" | "setup" | "countdown" | "counting" | "paused" | "done" | "error";
type Facing = "user" | "environment";
type Tone = "good" | "warn" | "neutral";

const COUNTDOWN_MS = 3000;
const noCounts: Counts = { total: 0, left: 0, right: 0 };
const bones = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
] as const;

function cameraProblem(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Camera access is blocked. Allow the camera for this site in your browser settings, then try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "No camera was found on this device.";
  if (name === "NotReadableError")
    return "Another app is using the camera. Close it and try again.";
  return "Camera tracking could not start on this device. Check your connection and try again.";
}

function brightnessOf(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  canvas.width = 32;
  canvas.height = 24;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return 255;
  context.drawImage(video, 0, 0, 32, 24);
  const { data } = context.getImageData(0, 0, 32, 24);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4)
    sum += 0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0);
  return sum / (data.length / 4);
}

function drawSkeleton(canvas: HTMLCanvasElement, frame: PoseFrame) {
  if (canvas.width !== frame.width) canvas.width = frame.width;
  if (canvas.height !== frame.height) canvas.height = frame.height;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, frame.width, frame.height);
  const color = getComputedStyle(canvas).color;
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineCap = "round";
  context.lineWidth = Math.max(3, frame.width / 160);
  const shown = (i: number) => {
    const p = frame.image[i];
    return p && (p.visibility ?? 0) >= 0.5 ? p : null;
  };
  for (const [from, to] of bones) {
    const a = shown(from);
    const b = shown(to);
    if (!a || !b) continue;
    context.beginPath();
    context.moveTo(a.x * frame.width, a.y * frame.height);
    context.lineTo(b.x * frame.width, b.y * frame.height);
    context.stroke();
  }
  for (const i of new Set(bones.flat())) {
    const p = shown(i);
    if (!p) continue;
    context.beginPath();
    context.arc(p.x * frame.width, p.y * frame.height, context.lineWidth, 0, Math.PI * 2);
    context.fill();
  }
}

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export function TrainingPage() {
  const [exercise, setExercise] = useState<ExerciseKey>("squat");
  const [facing, setFacing] = useState<Facing>("user");
  const [stage, setStageState] = useState<Stage>("pick");
  const [problem, setProblem] = useState("");
  const [progress, setProgress] = useState(0);
  const [setup, setSetup] = useState<SetupStatus | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [counts, setCounts] = useState<Counts>(noCounts);
  const [adjust, setAdjust] = useState(0);
  const [lost, setLost] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; tone: Tone } | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage>("pick");
  const session = useRef({
    token: 0,
    stream: null as MediaStream | null,
    tracker: null as PoseTracker | null,
    engine: null as RepEngine | null,
    check: null as ReturnType<typeof createSetupCheck> | null,
    frame: 0,
    countdownEnds: 0,
    noteTimer: 0,
    wakeLock: null as WakeLockSentinel | null,
  });

  const setStage = useCallback((next: Stage) => {
    stageRef.current = next;
    setStageState(next);
  }, []);

  const flash = (text: string, tone: Tone) => {
    clearTimeout(session.current.noteTimer);
    setNote({ text, tone });
    session.current.noteTimer = window.setTimeout(() => setNote(null), 2500);
  };

  const stopCamera = useCallback(() => {
    const s = session.current;
    s.stream?.getTracks().forEach((track) => track.stop());
    s.stream = null;
    if (video.current) video.current.srcObject = null;
    void s.wakeLock?.release().catch(() => {});
    s.wakeLock = null;
    canvas.current?.getContext("2d")?.clearRect(0, 0, canvas.current.width, canvas.current.height);
  }, []);

  /** Releases the camera, the tracker and the screen lock. */
  const shutDown = useCallback(() => {
    const s = session.current;
    s.token += 1;
    cancelAnimationFrame(s.frame);
    clearTimeout(s.noteTimer);
    s.tracker?.close();
    s.tracker = null;
    stopCamera();
  }, [stopCamera]);

  useEffect(() => shutDown, [shutDown]);

  useEffect(() => {
    // The camera never stays on in the background.
    const hidden = () => {
      if (!document.hidden || !session.current.stream) return;
      stopCamera();
      if (["setup", "countdown", "counting"].includes(stageRef.current)) setStage("paused");
    };
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
  }, [setStage, stopCamera]);

  useEffect(() => {
    if (stage !== "counting") return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const passed = now - last;
      last = now;
      setElapsed((value) => value + passed);
    }, 250);
    return () => clearInterval(timer);
  }, [stage]);

  const openCamera = async (side: Facing, token: number) => {
    if (!navigator.mediaDevices?.getUserMedia)
      throw new DOMException("No camera API", "NotFoundError");
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: side, width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    const element = video.current;
    if (token !== session.current.token || !element) {
      stream.getTracks().forEach((track) => track.stop());
      return false;
    }
    session.current.stream = stream;
    element.srcObject = stream;
    await element.play();
    session.current.wakeLock = await navigator.wakeLock?.request("screen").catch(() => null);
    return token === session.current.token;
  };

  /** Back to the placement checks; the count so far is kept. */
  const prepare = () => {
    session.current.check = createSetupCheck(exercise);
    session.current.engine?.restart();
    setSetup(null);
    setLost(null);
    setNote(null);
    setStage("setup");
  };

  const handle = (frame: PoseFrame, brightness: number) => {
    const s = session.current;
    const current = stageRef.current;
    if (current === "setup" || current === "countdown") {
      const status = s.check?.(frame, brightness);
      if (!status) return;
      setSetup(status);
      if (current === "setup" && status.restAngle !== null) {
        s.engine?.calibrate(status.restAngle);
        s.countdownEnds = frame.time + COUNTDOWN_MS;
        setCountdown(3);
        setStage("countdown");
      } else if (current === "countdown") {
        if (!status.inPosition || !status.lit) setStage("setup");
        else if (frame.time >= s.countdownEnds) {
          s.engine?.restart();
          setStage("counting");
          flash("Go!", "good");
        } else setCountdown(Math.ceil((s.countdownEnds - frame.time) / 1000));
      }
    } else if (current === "counting" && s.engine) {
      const output = s.engine.update(frame);
      setCounts(output.counts);
      setLost(output.tracking ? null : output.advice);
      for (const event of output.events) {
        if (event.type === "rep") flash("Nice rep!", "good");
        else if (event.type === "incomplete") flash(event.hint, "warn");
        else flash("Too quick to count. Slow down a little.", "warn");
      }
    }
  };

  const run = (token: number) => {
    const s = session.current;
    const smooth = createPoseSmoother();
    const sample = document.createElement("canvas");
    let busy = false;
    let seen = -1;
    let sentAt = 0;
    let gap = 33;
    let brightness = 255;
    let measuredAt = 0;
    const tick = () => {
      if (token !== s.token) return;
      s.frame = requestAnimationFrame(tick);
      const element = video.current;
      const now = performance.now();
      if (
        busy ||
        !s.tracker ||
        !s.stream ||
        !element ||
        element.readyState < 2 ||
        element.currentTime === seen ||
        now - sentAt < gap ||
        !["setup", "countdown", "counting"].includes(stageRef.current)
      )
        return;
      busy = true;
      seen = element.currentTime;
      sentAt = now;
      if (now - measuredAt > 1000) {
        brightness = brightnessOf(element, sample);
        measuredAt = now;
      }
      const stream = s.stream;
      s.tracker
        .detect(element, now)
        .then((pose) => {
          // Ignore a picture from a camera that has since been stopped or switched.
          if (token !== s.token || s.stream !== stream) return;
          // Slower phones get fewer frames rather than a frozen screen.
          gap = Math.min(200, Math.max(33, (performance.now() - now) * 1.2));
          const frame = smooth({
            time: now,
            image: pose.image,
            width: element.videoWidth,
            height: element.videoHeight,
          });
          if (canvas.current) drawSkeleton(canvas.current, frame);
          handle(frame, brightness);
        })
        .catch(() => {
          if (token !== s.token) return;
          shutDown();
          setProblem("Tracking stopped unexpectedly. Your count is still here.");
          setStage("error");
        })
        .finally(() => {
          busy = false;
        });
    };
    tick();
  };

  const start = async (keep = false) => {
    shutDown();
    const s = session.current;
    const token = s.token;
    if (!keep) {
      s.engine = createRepEngine(exercise);
      setCounts(noCounts);
      setAdjust(0);
      setElapsed(0);
    }
    setProblem("");
    setProgress(0);
    setStage("loading");
    try {
      if (!(await openCamera(facing, token))) return;
      const tracker = await startPoseTracker(setProgress);
      if (token !== s.token) return tracker.close();
      s.tracker = tracker;
      prepare();
      run(token);
    } catch (error) {
      console.error("Camera training could not start", error);
      if (token !== s.token) return;
      shutDown();
      setProblem(cameraProblem(error));
      setStage("error");
    }
  };

  const reopen = async (side: Facing) => {
    const token = session.current.token;
    stopCamera();
    try {
      if (await openCamera(side, token)) prepare();
    } catch (error) {
      if (token !== session.current.token) return;
      shutDown();
      setProblem(cameraProblem(error));
      setStage("error");
    }
  };

  const switchCamera = () => {
    const next: Facing = facing === "user" ? "environment" : "user";
    setFacing(next);
    void reopen(next);
  };

  const finish = () => {
    shutDown();
    setStage("done");
  };

  const config = exerciseConfigs[exercise];
  const total = Math.max(0, counts.total + adjust);
  const live = ["loading", "setup", "countdown", "counting", "paused"].includes(stage);
  const tone: Tone =
    stage === "counting"
      ? lost
        ? "neutral"
        : (note?.tone ?? "good")
      : stage === "countdown"
        ? "good"
        : stage === "setup"
          ? "warn"
          : "neutral";
  const status =
    stage === "counting"
      ? lost
        ? "Unable to track"
        : "Tracking"
      : stage === "setup"
        ? "Positioning"
        : stage === "countdown"
          ? "Get ready"
          : stage === "paused"
            ? "Paused"
            : stage === "loading"
              ? "Loading"
              : null;
  const message =
    stage === "loading"
      ? progress > 0
        ? `Loading tracking files… ${Math.round(progress * 100)}%`
        : "Allow the camera when your browser asks."
      : stage === "setup"
        ? (setup?.advice ?? config.placement)
        : stage === "countdown"
          ? "Stay in your start position."
          : stage === "paused"
            ? "Paused. Your count is saved on this screen."
            : lost
              ? `Counting paused. ${lost}`
              : (note?.text ?? "Keep going. Return fully to your start position after each rep.");

  return (
    <div className="training-screen">
      <header className="flex items-center gap-3">
        <Link to="/workouts" className="icon-button shrink-0" aria-label="Back to workout plan">
          <ChevronLeft size={22} />
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-semibold">
          {stage === "pick" ? "Train with AI" : config.name}
        </h1>
        {stage !== "pick" && (
          <span className="shrink-0 tabular-nums text-sm font-semibold" aria-label="Exercise time">
            {clock(elapsed)}
          </span>
        )}
        {status && (
          <span className="training-status shrink-0" data-tone={tone} role="status">
            {status}
          </span>
        )}
      </header>

      {stage === "pick" && (
        <div className="mx-auto w-full max-w-xl space-y-4">
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="mb-3 text-sm text-muted-foreground">Choose an exercise</legend>
            {exerciseList.map((item) => (
              <label key={item.key} className="training-choice">
                <input
                  type="radio"
                  name="exercise"
                  className="sr-only"
                  checked={exercise === item.key}
                  onChange={() => setExercise(item.key)}
                />
                <Sticker src={stickers[item.key]} className="size-24" />
                <strong>{item.name}</strong>
                <span>{item.view}</span>
              </label>
            ))}
          </fieldset>
          <p className="panel p-4 text-sm">{config.placement}</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Camera">
            {(["user", "environment"] as const).map((side) => (
              <Button
                key={side}
                variant={facing === side ? "secondary" : "outline"}
                aria-pressed={facing === side}
                onClick={() => setFacing(side)}
              >
                {side === "user" ? "Front camera" : "Rear camera"}
              </Button>
            ))}
          </div>
          <Button className="w-full" onClick={() => void start()}>
            <Camera size={18} /> Start camera
          </Button>
          <p className="flex gap-2 text-sm text-muted-foreground">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" />
            Video stays on your phone. Nothing is recorded or uploaded.
          </p>
          <p className="text-sm text-muted-foreground">
            This early version counts repetitions only and does not save them yet. Counts are
            estimates and never count as gym attendance. Stop if you feel pain or unwell.
          </p>
        </div>
      )}

      <div className={live ? "flex min-h-0 flex-1 flex-col gap-3" : "hidden"}>
        <div className="training-stage" data-tone={tone} data-mirror={facing === "user"}>
          <video ref={video} playsInline muted aria-label="Live camera preview" />
          <canvas ref={canvas} aria-hidden="true" />
          {stage === "countdown" && (
            <span className="training-countdown" aria-live="assertive">
              {countdown}
            </span>
          )}
          {stage !== "loading" && stage !== "paused" && (
            <button
              type="button"
              className="icon-button absolute right-3 top-3"
              aria-label="Switch camera"
              onClick={switchCamera}
            >
              <SwitchCamera size={20} />
            </button>
          )}
        </div>

        <p className="training-message" data-tone={tone} aria-live="polite">
          {message}
        </p>

        {(stage === "setup" || stage === "countdown") && (
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Setup checks">
            {[
              { label: "Body in view", done: !!setup?.inView },
              { label: "Enough light", done: !!setup?.lit },
              { label: "Start position", done: !!setup?.inPosition },
            ].map((item) => (
              <li
                key={item.label}
                className="training-status"
                data-tone={item.done ? "good" : "neutral"}
              >
                {item.done ? "✓ " : "○ "}
                {item.label}
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="icon"
            aria-label="Remove one rep"
            disabled={total === 0}
            onClick={() => setAdjust((value) => value - 1)}
          >
            <Minus size={18} />
          </Button>
          <div className="min-w-36 text-center">
            <p className="font-heading text-7xl font-bold leading-none tabular-nums">
              <span data-testid="rep-count">{total}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              reps
              {(exercise === "lunge" || exercise === "curl") &&
                ` · left ${counts.left} · right ${counts.right}`}
              {adjust !== 0 && " · corrected"}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Add one rep"
            onClick={() => setAdjust((value) => value + 1)}
          >
            <Plus size={18} />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {stage === "paused" ? (
            <Button onClick={() => (session.current.stream ? prepare() : void reopen(facing))}>
              <Play size={18} /> Resume
            </Button>
          ) : (
            <Button
              variant="secondary"
              disabled={stage === "loading"}
              onClick={() => setStage("paused")}
            >
              <Pause size={18} /> Pause
            </Button>
          )}
          <Button variant="outline" onClick={finish}>
            End workout
          </Button>
        </div>
      </div>

      {stage === "error" && (
        <div className="mx-auto w-full max-w-xl space-y-3">
          <p className="error-message" role="alert">
            {problem}
          </p>
          {total > 0 && <p className="text-sm">Reps counted: {total}</p>}
          <Button className="w-full" onClick={() => void start(total > 0)}>
            Try again
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link to="/workouts">Use manual training</Link>
          </Button>
        </div>
      )}

      {stage === "done" && (
        <div className="mx-auto w-full max-w-xl space-y-3 text-center">
          <div className="panel p-6">
            <Sticker src={stickers.skipping} className="mx-auto size-40" />
            <p className="font-heading text-7xl font-bold tabular-nums">{total}</p>
            <p className="font-semibold">
              {config.name} reps in {clock(elapsed)}
            </p>
            {(exercise === "lunge" || exercise === "curl") && (
              <p className="text-sm text-muted-foreground">
                Camera count: left {counts.left} · right {counts.right}
              </p>
            )}
            {adjust !== 0 && (
              <p className="text-sm text-muted-foreground">Includes your manual correction.</p>
            )}
            <p className="mt-3 text-sm text-muted-foreground">
              Not saved to your history yet, and not counted as gym attendance.
            </p>
          </div>
          <Button className="w-full" onClick={() => setStage("pick")}>
            Train again
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link to="/workouts">Back to workout plan</Link>
          </Button>
        </div>
      )}
      {(stage === "pick" || stage === "done") && <StickerCredit />}
    </div>
  );
}
