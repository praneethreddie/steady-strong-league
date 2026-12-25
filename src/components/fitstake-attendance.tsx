import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Clock,
  LogOut,
  MapPin,
  ScanLine,
  ShieldCheck,
  FileCheck2,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import {
  Panel,
  Pill,
  SectionTitle,
  FieldSelect,
  Empty,
  PageHeading,
  LoadingCards,
  WeekRings,
  Gauge,
} from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { today } from "@/lib/fitness";

const statusNames: Record<string, string> = {
  active: "In progress",
  verified: "Verified",
  pending_review: "Waiting for review",
  incomplete: "Incomplete",
  rejected: "Rejected",
};
const statusKinds: Record<string, string> = {
  active: "lavender",
  verified: "green",
  pending_review: "warning",
  incomplete: "warning",
  rejected: "danger",
};

export function AttendancePage() {
  const ws = useFitStake();
  const active = ws.data?.sessions.find((s) => s.user_id === ws.user?.id && s.status === "active");
  const [gym, setGym] = useState("");
  const [camera, setCamera] = useState(false);
  const [capture, setCapture] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [appeal, setAppeal] = useState("");
  const [appealId, setAppealId] = useState("");
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(id);
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    if (active) setGym(active.gym_id);
    else if (ws.data?.profile.gym_id) setGym(ws.data.profile.gym_id);
  }, [active, ws.data?.profile.gym_id]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const elapsed = active
    ? Math.max(0, Math.floor((now - new Date(active.started_at).getTime()) / 1000))
    : 0;
  const gyms = ws.data?.gyms ?? ws.publicData.gyms;
  const openCamera = async () => {
    if (!ws.requireAccount()) return;
    setError("");
    if (!gym) {
      setError("Choose an approved gym first.");
      return;
    }
    if (gyms.find((g) => g.id === gym)?.status !== "verified") {
      setError(
        "Demo gyms are for demonstrations only. Submit your real gym for approval before checking in.",
      );
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 } },
        audio: false,
      });
      stream.current = s;
      setCapture(null);
      setPreview("");
      setCamera(true);
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play();
        }
      });
    } catch (e) {
      setError(
        "Camera unavailable or permission denied. Allow camera access in your browser and retry.",
      );
    }
  };
  const takePhoto = () => {
    const v = video.current;
    if (!v || !v.videoWidth) {
      setError("Camera is still starting. Try capture again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapture(blob);
          setPreview(URL.createObjectURL(blob));
          stream.current?.getTracks().forEach((t) => t.stop());
        }
      },
      "image/jpeg",
      0.8,
    );
  };
  const submit = async () => {
    if (!capture || !ws.user) return;
    setBusy(true);
    setError("");
    try {
      if (!navigator.geolocation) throw new Error("Location is unavailable on this browser");
      const location = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 15000,
        }),
      );
      if (location.coords.accuracy > 100)
        throw new Error("GPS accuracy is too low. Move outdoors and retry.");
      const path = ws.user.id + "/" + crypto.randomUUID() + ".jpg";
      const upload = await supabase.storage
        .from("attendance-evidence")
        .upload(path, capture, { contentType: "image/jpeg" });
      if (upload.error)
        throw new Error("Photo upload failed. Your session has not changed. Please retry.");
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", await capture.arrayBuffer())),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      await ws.run({
        action: "attendance",
        phase: active ? "exit" : "entry",
        gym_id: gym,
        session_id: active?.id ?? null,
        lat: location.coords.latitude,
        lon: location.coords.longitude,
        accuracy: location.coords.accuracy,
        path,
        hash,
      });
      setCamera(false);
      setCapture(null);
      toast.success(
        active
          ? "Checkout recorded. See your verification result below."
          : "Check-in recorded. Your session timer is running.",
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Location permission denied. Allow precise location and retry.",
      );
    } finally {
      setBusy(false);
    }
  };
  if (!ws.data)
    return ws.loadFailed ? null : <LoadingCards label="Loading your attendance records" />;
  const mine = ws.data.sessions.filter((s) => s.user_id === ws.user?.id);
  const last = mine.find((s) => s.status !== "active");
  const minimumReached = !!active && elapsed >= active.min_minutes * 60;
  const minutesLeft = active ? Math.max(0, Math.ceil((active.min_minutes * 60 - elapsed) / 60)) : 0;
  const steps = [
    {
      icon: Camera,
      title: "Live entry photo",
      text: "Taken now, inside the app.",
      state: active ? "done" : "todo",
      note: active ? "Recorded" : "",
    },
    {
      icon: MapPin,
      title: "GPS validation",
      text: "Accurate location inside the gym’s area, checked on the server.",
      state: active ? "done" : "todo",
      note: active ? "Accepted at entry" : "",
    },
    {
      icon: Clock,
      title: "Minimum duration",
      text: active ? `${active.min_minutes} minutes required.` : "Your session timer must finish.",
      state: active ? (minimumReached ? "done" : "current") : "todo",
      note: active ? (minimumReached ? "Reached" : `${minutesLeft} min to go`) : "",
    },
    {
      icon: LogOut,
      title: "Live exit photo",
      text: "A fresh photo and location when you leave.",
      state: minimumReached ? "current" : "todo",
      note: minimumReached ? "Ready to capture" : "",
    },
    {
      icon: FileCheck2,
      title: "Evidence result",
      text: "The visit counts only after verification.",
      state: "todo",
      note: active ? "Pending your exit" : "",
    },
  ];
  const todayDate = today();
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayDate + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + i);
    const iso = d.toISOString().slice(0, 10);
    const onDay = mine.filter(
      (s) =>
        new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
          new Date(s.started_at),
        ) === iso,
    );
    const done = onDay.some((s) => s.status === "verified");
    const waiting = onDay.some((s) => s.status === "active" || s.status === "pending_review");
    const name = d.toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
    return {
      key: iso,
      weekday: name,
      day: d.getUTCDate(),
      ratio: done ? 1 : waiting ? 0.5 : 0,
      selected: iso === todayDate,
      label: `${name} ${d.getUTCDate()}${done ? ", verified visit" : waiting ? ", visit not yet verified" : ", no verified visit"}`,
    };
  });
  return (
    <div className="page-stack">
      <PageHeading
        title={active ? "Keep going, you’re in" : "Ready when you are"}
        sub="Two photos · one gym"
      />
      <WeekRings days={week} label="Visits this week" />
      <div className="detail-layout">
        <div className="detail-column">
          <Panel className={`status-card ${active ? "" : "tone-lavender"}`}>
            <div className="pill-row justify-center">
              <Pill kind={active ? "green" : "white"}>
                {active ? "Session in progress" : "No active session"}
              </Pill>
            </div>
            {active ? (
              <>
                <h2 className="break-words text-center">
                  {gyms.find((g) => g.id === active.gym_id)?.name ?? "Your gym"}
                </h2>
                <Gauge
                  value={elapsed / 60}
                  total={active.min_minutes}
                  label="Minimum session time"
                  center={
                    <span role="timer" aria-label="Elapsed session time">
                      {String(Math.floor(elapsed / 3600)).padStart(2, "0")}:
                      {String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0")}:
                      {String(elapsed % 60).padStart(2, "0")}
                    </span>
                  }
                  caption="elapsed"
                />
                <p className="text-center font-bold">
                  {minimumReached
                    ? "Minimum time reached. Capture your exit photo."
                    : `${minutesLeft} of ${active.min_minutes} minutes to go.`}
                </p>
                <p className="muted small text-center">
                  Started {new Date(active.started_at).toLocaleTimeString("en-IN")} · calculated
                  from your saved start time.
                </p>
              </>
            ) : (
              <p className="text-center font-semibold">
                {last
                  ? `Last visit: ${statusNames[last.status] ?? last.status} on ${new Date(last.started_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`
                  : "You have no recorded visits yet."}
              </p>
            )}
          </Panel>

          <Panel className="form-stack">
            <FieldSelect
              label="Check-in gym"
              value={gym}
              onChange={(v) => {
                if (!active) setGym(v);
              }}
              items={gyms.map((g) => ({
                value: g.id,
                label:
                  g.name +
                  (g.status === "demo"
                    ? " · DEMO, not verified"
                    : g.status === "pending"
                      ? " · awaiting approval"
                      : ""),
              }))}
            />
            {error && !camera && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <Button size="lg" onClick={() => void openCamera()}>
              <Camera size={18} />
              {active ? "Capture exit photo" : "Capture entry photo"}
            </Button>
            <p className="fine-print">
              An entry photo alone never counts as verified. A valid exit, location and required
              duration are mandatory. Closing the app does not reset your active session.
            </p>
          </Panel>

          <Panel>
            <SectionTitle title="How verification works" />
            <ol className="steps">
              {steps.map((step) => (
                <li key={step.title} className={`step ${step.state}`}>
                  <span className="step-dot" aria-hidden="true">
                    {step.state === "done" ? <Check size={20} /> : <step.icon size={20} />}
                  </span>
                  <div className="step-body">
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                    {step.note && <span className="step-state">{step.note}</span>}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="detail-column">
          <Panel>
            <SectionTitle title="Attendance history" caption="Recent sessions and appeal status." />
            {mine.length ? (
              <div className="list">
                {mine.map((s) => (
                  <div className="row" key={s.id}>
                    <span className="row-icon">
                      <ScanLine size={19} />
                    </span>
                    <div className="row-body">
                      <h4>{gyms.find((g) => g.id === s.gym_id)?.name ?? "Gym visit"}</h4>
                      <p>{new Date(s.started_at).toLocaleString("en-IN")}</p>
                      {s.reason && <p>{s.reason}</p>}
                    </div>
                    <Pill kind={statusKinds[s.status] ?? "neutral"}>
                      {statusNames[s.status] ?? s.status.replace("_", " ")}
                    </Pill>
                    {["rejected", "incomplete", "pending_review"].includes(s.status) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAppealId(s.id);
                          setAppeal("");
                        }}
                      >
                        Appeal
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="Every habit starts with one visit"
                body="Your privately recorded sessions will appear here."
              />
            )}
            {ws.data.appeals.map((a) => (
              <div className="notice mt-2" key={a.id}>
                Appeal: {a.status} · {a.response || "Waiting for an authorized reviewer"}
              </div>
            ))}
          </Panel>

          <Panel className="form-stack">
            <SectionTitle
              title="Honest effort, practical safeguards"
              action={<ShieldCheck className="text-primary shrink-0" size={24} />}
            />
            <p className="muted small">
              We validate your gym location, GPS accuracy, entry and exit evidence and minimum
              duration on the server. Photos and precise GPS stay private.
            </p>
            <p className="muted small">
              This shows attendance—not workout intensity. It cannot eliminate all cheating. No
              facial recognition or background tracking.
            </p>
            <p className="notice">
              Real-world gym approval is required. The development demo gym cannot create verified
              real attendance.
            </p>
          </Panel>
        </div>
      </div>
      <Dialog
        open={camera}
        onOpenChange={(v) => {
          setCamera(v);
          if (!v) stream.current?.getTracks().forEach((t) => t.stop());
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{active ? "Fresh exit photo" : "Fresh entry photo"}</DialogTitle>
            <DialogDescription>
              Capture now. Precise location is requested only when you submit.
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <img
              src={preview}
              alt="Your freshly captured private attendance photo"
              className="camera-preview"
            />
          ) : (
            <video ref={video} autoPlay playsInline muted className="camera-preview" />
          )}
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          {capture ? (
            <Button size="lg" disabled={busy} onClick={() => void submit()}>
              {busy
                ? "Validating location and evidence…"
                : active
                  ? "Submit checkout"
                  : "Submit check-in"}
            </Button>
          ) : (
            <Button size="lg" onClick={takePhoto}>
              <Camera size={18} />
              Capture photo
            </Button>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!appealId}
        onOpenChange={(v) => {
          if (!v) setAppealId("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tell us what happened</DialogTitle>
            <DialogDescription>
              Your appeal goes to an authorized reviewer. Evidence stays private.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="Appeal explanation"
            placeholder="Explain why this session should be reviewed…"
            minLength={10}
            maxLength={1000}
            value={appeal}
            onChange={(e) => setAppeal(e.target.value)}
          />
          <Button
            disabled={appeal.trim().length < 10 || ws.pending}
            onClick={async () => {
              await ws.run({ action: "appeal", id: appealId, message: appeal });
              setAppealId("");
              toast.success("Appeal submitted.");
            }}
          >
            Submit appeal
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
