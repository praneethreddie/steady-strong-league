import { useEffect, useRef, useState } from "react";
import { Camera, Check, Clock, MapPin, ShieldCheck, Timer, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, SectionTitle, FieldSelect, Empty } from "./fitstake-ui";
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
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">PROOF OF SHOWING UP</div>
          <h1>{active ? "You showed up. Make it count." : "Your next visit starts here."}</h1>
          <p>Two photos. One gym. A commitment kept.</p>
        </div>
        <Pill>
          <ShieldCheck size={14} />
          DUAL VERIFICATION
        </Pill>
      </div>
      <div className="detail-grid">
        <Panel className="attendance-card">
          <SectionTitle
            title={active ? "Your active session" : "Ready when you are"}
            caption="Photos and precise GPS stay private."
          />
          {active ? (
            <>
              <div className="session-timer">
                <Timer size={25} />
                <strong>
                  {String(Math.floor(elapsed / 3600)).padStart(2, "0")}:
                  {String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0")}:
                  {String(elapsed % 60).padStart(2, "0")}
                </strong>
                <span>elapsed · calculated from your saved start time</span>
              </div>
              <p className="text-center muted">
                {active.min_minutes} minutes required · Started{" "}
                {new Date(active.started_at).toLocaleTimeString("en-IN")}
              </p>
              <div className="thin-progress">
                <span
                  style={{
                    width: `${Math.min(100, (elapsed / (active.min_minutes * 60)) * 100)}%`,
                  }}
                />
              </div>
            </>
          ) : (
            <div className="attendance-steps">
              <div>
                <Camera />
                <strong>1</strong>
                <h4>Fresh entry photo</h4>
              </div>
              <div>
                <MapPin />
                <strong>2</strong>
                <h4>Precise gym location</h4>
              </div>
              <div>
                <Clock />
                <strong>3</strong>
                <h4>Minimum session</h4>
              </div>
              <div>
                <ShieldCheck />
                <strong>4</strong>
                <h4>Exit photo + location</h4>
              </div>
            </div>
          )}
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
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <Button className="w-full mt-5" onClick={() => void openCamera()}>
            <Camera size={17} />
            {active ? "Capture exit photo" : "Capture entry photo"}
          </Button>
          <p className="fine-print mt-4">
            An entry photo alone never counts as verified. A valid exit, location and required
            duration are mandatory. Closing the app does not reset your active session.
          </p>
        </Panel>
        <Panel>
          <ShieldCheck className="text-primary" size={30} />
          <h3>Honest effort. Practical safeguards.</h3>
          <p className="muted mt-4">
            We validate your gym location, GPS accuracy, entry and exit evidence and minimum
            duration on the server.
          </p>
          <p className="muted mt-4">
            This shows attendance—not workout intensity. It cannot eliminate all cheating. No facial
            recognition or background tracking.
          </p>
          <p className="notice mt-4">
            Real-world gym approval is required. The development demo gym cannot create verified
            real attendance.
          </p>
        </Panel>
      </div>
      <Panel className="mt-5">
        <SectionTitle
          title="Your attendance history"
          caption="Recent sessions and appeal status."
        />
        {ws.data?.sessions.filter((s) => s.user_id === ws.user?.id).length ? (
          ws.data.sessions
            .filter((s) => s.user_id === ws.user?.id)
            .map((s) => (
              <div className="attendance-history" key={s.id}>
                <ShieldCheck size={19} />
                <div>
                  <h4>{gyms.find((g) => g.id === s.gym_id)?.name ?? "Gym visit"}</h4>
                  <p>
                    {new Date(s.started_at).toLocaleString("en-IN")} · {s.reason}
                  </p>
                </div>
                <Pill kind={s.status === "verified" ? "lime" : "neutral"}>
                  {s.status.replace("_", " ")}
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
            ))
        ) : (
          <Empty
            title="Every habit starts with one visit"
            body="Your privately recorded sessions will appear here."
          />
        )}
        {ws.data?.appeals.map((a) => (
          <div className="notice" key={a.id}>
            Appeal: {a.status} · {a.response || "Waiting for an authorized reviewer"}
          </div>
        ))}
      </Panel>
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
          {error && <p className="error-message">{error}</p>}
          {capture ? (
            <Button disabled={busy} onClick={() => void submit()}>
              {busy
                ? "Validating location and evidence…"
                : active
                  ? "Submit checkout"
                  : "Submit check-in"}
            </Button>
          ) : (
            <Button onClick={takePhoto}>
              <Camera size={16} />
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
    </>
  );
}
