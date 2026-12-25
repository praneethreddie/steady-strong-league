import { useState } from "react";
import { Building2, MapPin, Plus, Search, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import {
  Panel,
  Pill,
  SectionTitle,
  Empty,
  PageHeading,
  LoadingCards,
} from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
export function GymsPage() {
  const ws = useFitStake();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    latitude: 17.385,
    longitude: 78.4867,
    radius_m: 150,
  });
  const gyms = (ws.data?.gyms ?? ws.publicData.gyms).filter((g) =>
    g.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="page-stack">
      <PageHeading
        title="Gyms"
        sub="Choose a gym or submit yours for a real-world review."
        action={
          <Button
            onClick={() => {
              if (ws.requireAccount()) setOpen(true);
            }}
          >
            <Plus size={16} />
            Submit a gym
          </Button>
        }
      />
      <div className="search-field flex-none">
        <Search size={18} />
        <Input
          aria-label="Search gyms"
          placeholder="Search your gym…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="card-grid three">
        {gyms.map((g) => (
          <Panel key={g.id} className="gym-card">
            <div className="league-card-head">
              <span className="format-mark format-public">
                <MapPin size={22} />
              </span>
              <div>
                <h3>{g.name}</h3>
                <Pill kind={g.status === "verified" ? "lime" : "apricot"}>
                  {g.status === "demo"
                    ? "Demo, not verified"
                    : g.status === "verified"
                      ? "Verified"
                      : "Pending approval"}
                </Pill>
              </div>
            </div>
            <p className="muted small break-words">{g.address}</p>
            <dl className="fact-grid">
              <div>
                <dt>Hours</dt>
                <dd>{g.operating_hours}</dd>
              </div>
              <div>
                <dt>Geofence</dt>
                <dd>{g.radius_m} metres</dd>
              </div>
            </dl>
            {g.status === "demo" ? (
              <p className="notice">
                Development demonstration only. Not a verified real-world gym; cannot verify
                attendance.
              </p>
            ) : g.status === "pending" ? (
              <p className="notice">
                Waiting for administrator approval. No verification claim is made.
              </p>
            ) : (
              <Button
                variant="outline"
                className="mt-auto"
                disabled={
                  ws.pending ||
                  ws.data?.gymMembers.some((m) => m.gym_id === g.id && m.user_id === ws.user?.id)
                }
                onClick={() => {
                  if (ws.requireAccount())
                    void ws
                      .run({ action: "requestMembership", id: g.id })
                      .then(() => toast.success("Gym membership requested."));
                }}
              >
                Request membership
              </Button>
            )}
          </Panel>
        ))}
      </div>
      {!gyms.length && (
        <Panel>
          <Empty title="No gyms found" body="Try another name, or submit your gym for review." />
        </Panel>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>A place to build your routine</DialogTitle>
            <DialogDescription>
              Submitted gyms remain unverified until an authorized administrator approves them.
            </DialogDescription>
          </DialogHeader>
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              await ws.run({ action: "gym", ...form });
              setOpen(false);
              toast.success("Gym submitted for approval.");
            }}
          >
            <label className="field">
              Gym name
              <Input
                aria-label="Gym name"
                minLength={3}
                maxLength={100}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label className="field">
              Gym address
              <Textarea
                aria-label="Gym address"
                minLength={5}
                maxLength={300}
                required
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </label>
            <div className="form-two">
              <label className="field">
                Latitude
                <Input
                  aria-label="Gym latitude"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  value={form.latitude}
                  onChange={(e) => setForm((f) => ({ ...f, latitude: Number(e.target.value) }))}
                />
              </label>
              <label className="field">
                Longitude
                <Input
                  aria-label="Gym longitude"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  value={form.longitude}
                  onChange={(e) => setForm((f) => ({ ...f, longitude: Number(e.target.value) }))}
                />
              </label>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                navigator.geolocation.getCurrentPosition(
                  (p) =>
                    setForm((f) => ({
                      ...f,
                      latitude: p.coords.latitude,
                      longitude: p.coords.longitude,
                    })),
                  () => toast.error("Location unavailable. Enter the gym coordinates manually."),
                  { enableHighAccuracy: true, maximumAge: 0 },
                );
              }}
            >
              Use current location at gym
            </Button>
            <label className="field">
              Geofence radius (metres)
              <Input
                aria-label="Geofence radius"
                type="number"
                min={30}
                max={1000}
                value={form.radius_m}
                onChange={(e) => setForm((f) => ({ ...f, radius_m: Number(e.target.value) }))}
              />
            </label>
            <Button disabled={ws.pending}>Submit for review</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function AdminPage() {
  const ws = useFitStake();
  const allowed = !!ws.data?.roles.length;
  const admin = ws.data?.roles.some((r) => r.role === "admin");
  const [evidence, setEvidence] = useState<string[]>([]);
  const [review, setReview] = useState("");
  const [editGym, setEditGym] = useState("");
  const [gymForm, setGymForm] = useState({ name: "", address: "", operating_hours: "" });
  const [response, setResponse] = useState("");
  if (!ws.data)
    return ws.loadFailed ? null : <LoadingCards label="Loading your authorized workspace" />;
  if (!allowed)
    return (
      <Panel>
        <Empty
          title="An authorized workspace"
          body="Only approved gym owners and administrators can manage gyms or review attendance. Accounts cannot grant themselves these permissions."
        />
      </Panel>
    );
  const gyms = ws.data?.gyms.filter((g) => admin || g.owner_id === ws.user?.id) ?? [];
  const requests = ws.data.gymMembers.filter((m) => m.status === "requested");
  const flagged = ws.data.sessions.filter((s) =>
    ["pending_review", "incomplete", "rejected"].includes(s.status),
  );
  return (
    <div className="page-stack">
      <PageHeading
        title="Manage gym"
        sub="Membership, approvals and private attendance reviews."
        action={<Pill kind="lavender">{admin ? "Administrator" : "Gym owner"}</Pill>}
      />
      <dl className="grid grid-cols-3 gap-2 m-0">
        {[
          { label: "Your gyms", value: gyms.length, tone: "tone-lime" },
          { label: "Visible members", value: ws.data.gymMembers.length, tone: "tone-lavender" },
          {
            label: "Recent verified visits",
            value: ws.data.sessions.filter((s) => s.status === "verified").length,
            tone: "tone-apricot",
          },
        ].map((item) => (
          <div key={item.label} className={`panel stat-tile ${item.tone}`}>
            <dt className="text-xs font-bold">{item.label}</dt>
            <dd className="big-number m-0 mt-auto">{item.value}</dd>
          </div>
        ))}
      </dl>
      <Panel>
        <SectionTitle title="Gym profiles" />
        <div className="list">
          {gyms.map((g) => (
            <div className="row" key={g.id}>
              <span className="row-icon">
                <Building2 size={19} />
              </span>
              <div className="row-body">
                <h4>{g.name}</h4>
                <p>{g.address}</p>
              </div>
              <Pill kind={g.status === "pending" ? "warning" : "neutral"}>{g.status}</Pill>
              <div className="row-actions">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditGym(g.id);
                    setGymForm({
                      name: g.name,
                      address: g.address,
                      operating_hours: g.operating_hours,
                    });
                  }}
                >
                  Edit profile
                </Button>
                {admin && g.status === "pending" && (
                  <Button
                    disabled={ws.pending}
                    onClick={() =>
                      void ws.run({
                        action: "manageGym",
                        id: g.id,
                        operation: "approve_gym",
                        member: null,
                      })
                    }
                  >
                    Approve real gym
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
        {!gyms.length && <p className="muted small">No gym profiles yet.</p>}
      </Panel>
      <Panel>
        <SectionTitle title="Membership requests" />
        <div className="list">
          {requests.map((m) => (
            <div className="row" key={m.id}>
              <span className="row-icon">
                <Users size={18} />
              </span>
              <div className="row-body">
                <h4>{gyms.find((g) => g.id === m.gym_id)?.name}</h4>
                <p>Member {m.user_id.slice(0, 8)}</p>
              </div>
              <div className="row-actions">
                <Button
                  onClick={() =>
                    void ws.run({
                      action: "manageGym",
                      id: m.gym_id,
                      operation: "approve_member",
                      member: m.user_id,
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    void ws.run({
                      action: "manageGym",
                      id: m.gym_id,
                      operation: "reject_member",
                      member: m.user_id,
                    })
                  }
                >
                  Decline
                </Button>
              </div>
            </div>
          ))}
        </div>
        {!requests.length && <p className="muted small">No requests are waiting.</p>}
      </Panel>
      <Panel>
        <SectionTitle
          title="Flagged attendance & appeals"
          caption="Private evidence is visible only to authorized reviewers."
        />
        <div className="list">
          {flagged.map((s) => (
            <div className="row" key={s.id}>
              <span className="row-icon">
                <ShieldCheck size={18} />
              </span>
              <div className="row-body">
                <h4>{gyms.find((g) => g.id === s.gym_id)?.name}</h4>
                <p>
                  {s.status.replace("_", " ")} · {s.reason}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={async () => {
                  setReview(s.id);
                  const rows = await supabase
                    .from("attendance_evidence")
                    .select("photo_path")
                    .eq("session_id", s.id);
                  const urls = await Promise.all(
                    (rows.data ?? []).map(async (row) => {
                      const result = await supabase.storage
                        .from("attendance-evidence")
                        .createSignedUrl(row.photo_path, 60);
                      return result.data?.signedUrl ?? "";
                    }),
                  );
                  setEvidence(urls.filter(Boolean));
                }}
              >
                Review evidence
              </Button>
            </div>
          ))}
        </div>
        {!flagged.length && <p className="muted small">Nothing needs review.</p>}
      </Panel>
      <Dialog
        open={!!review}
        onOpenChange={(v) => {
          if (!v) setReview("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Private attendance review</DialogTitle>
            <DialogDescription>
              Both photos and minimum duration remain mandatory. Every decision is audited.
            </DialogDescription>
          </DialogHeader>
          <div className="form-two">
            {evidence.map((url) => (
              <img
                key={url}
                src={url}
                alt="Private attendance evidence for authorized review"
                className="camera-preview"
              />
            ))}
          </div>
          <Textarea
            aria-label="Review explanation"
            minLength={3}
            maxLength={1000}
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Explain your decision…"
          />
          <div className="dialog-actions">
            <Button
              variant="outline"
              disabled={response.length < 3 || ws.pending}
              onClick={async () => {
                await ws.run({
                  action: "review",
                  id: review,
                  decision: "rejected",
                  explanation: response,
                });
                setReview("");
              }}
            >
              Reject
            </Button>
            <Button
              disabled={response.length < 3 || ws.pending}
              onClick={async () => {
                await ws.run({
                  action: "review",
                  id: review,
                  decision: "verified",
                  explanation: response,
                });
                setReview("");
              }}
            >
              Verify dual-evidence visit
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!editGym}
        onOpenChange={(v) => {
          if (!v) setEditGym("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gym profile</DialogTitle>
            <DialogDescription>Authorized gym profile management.</DialogDescription>
          </DialogHeader>
          {(["name", "address", "operating_hours"] as const).map((k) => (
            <label className="field" key={k}>
              <span className="capitalize">{k.replace("_", " ")}</span>
              <Input
                aria-label={"Edit gym " + k}
                value={gymForm[k]}
                maxLength={k === "address" ? 300 : 100}
                onChange={(e) => setGymForm((f) => ({ ...f, [k]: e.target.value }))}
              />
            </label>
          ))}
          <Button
            disabled={ws.pending}
            onClick={async () => {
              await ws.run({ action: "editGym", id: editGym, ...gymForm });
              setEditGym("");
            }}
          >
            Save gym profile
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
