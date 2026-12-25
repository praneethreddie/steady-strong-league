import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Camera,
  ChevronRight,
  Gift,
  Lock,
  LogOut,
  Plus,
  ScanLine,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import {
  Panel,
  SectionTitle,
  FieldSelect,
  Pill,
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
import { languages, rupees } from "@/lib/fitness";
export function ProfilePage() {
  const ws = useFitStake();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    display_name: "",
    language: "en-IN" as "en-IN",
    experience: "beginner",
    frequency: 3,
    goals: [] as string[],
    dietary_preferences: "",
    gym_id: null as string | null,
    height: null as number | null,
    weight: null as number | null,
    onboarded: true,
    notification_enabled: true,
  });
  const [avatar, setAvatar] = useState("");
  useEffect(() => {
    if (ws.data) {
      const p = ws.data.profile;
      setForm({
        display_name: p.display_name,
        language: p.language as "en-IN",
        experience: p.experience,
        frequency: p.frequency,
        goals: p.goals,
        dietary_preferences: p.dietary_preferences,
        gym_id: p.gym_id,
        height: p.height,
        weight: p.weight,
        onboarded: true,
        notification_enabled: p.notification_enabled,
      });
      if (p.avatar_path)
        void supabase.storage
          .from("avatars")
          .createSignedUrl(p.avatar_path, 300)
          .then((r) => setAvatar(r.data?.signedUrl ?? ""));
    }
  }, [ws.data]);
  if (!ws.user)
    return (
      <div className="page-stack">
        <PageHeading title="Make this space yours" sub="Your preferences and progress together." />
        <Panel>
          <Empty
            title="Your next chapter is personal"
            body="Create an account to save your language, fitness goals and preferred gym. Sensitive information is optional."
            action={<Button onClick={() => ws.setAuthOpen(true)}>Create your account</Button>}
          />
        </Panel>
      </div>
    );
  if (!ws.data) return ws.loadFailed ? null : <LoadingCards label="Loading your profile" />;
  const balance = Number((ws.data.stats as Record<string, number> | undefined)?.["balance"] ?? 0);
  const links = [
    { to: "/wallet" as const, label: "Simulated wallet", hint: rupees(balance), icon: Wallet },
    { to: "/gyms" as const, label: "Gyms", hint: "Find or submit your gym", icon: Building2 },
    {
      to: "/attendance" as const,
      label: "Attendance history",
      hint: "Visits and appeals",
      icon: ScanLine,
    },
    ...(ws.data.roles.length
      ? [
          {
            to: "/admin" as const,
            label: "Manage gym",
            hint: "Authorized tools",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];
  return (
    <div className="page-stack">
      <PageHeading
        title={ws.data.profile.onboarded ? "Your profile" : "Let’s get to know your goals"}
        sub="Keep what matters. Skip what doesn’t."
      />
      <div className="detail-layout">
        <form
          className="detail-column"
          onSubmit={async (e) => {
            e.preventDefault();
            await ws.run({ action: "profile", value: form });
            toast.success("Your preferences are saved. Let’s show up.");
          }}
        >
          <Panel className="form-stack">
            <div className="profile-head">
              {avatar ? (
                <img src={avatar} alt="Your profile" className="avatar" />
              ) : (
                <span className="avatar">
                  {form.display_name.slice(0, 1) || <UserRound size={28} />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <label className="outline-link cursor-pointer focus-within:ring-2 focus-within:ring-ring">
                  <Camera size={16} />
                  Change photo
                  <input
                    className="sr-only"
                    type="file"
                    aria-label="Profile photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file || !ws.user) return;
                      if (
                        file.size > 3000000 ||
                        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
                      ) {
                        toast.error("Choose a JPG, PNG or WebP image under 3 MB.");
                        return;
                      }
                      const path =
                        ws.user.id +
                        "/" +
                        crypto.randomUUID() +
                        "." +
                        (file.type.split("/")[1] ?? "jpg");
                      const upload = await supabase.storage
                        .from("avatars")
                        .upload(path, file, { contentType: file.type });
                      if (upload.error) {
                        toast.error("Photo upload failed. Try again.");
                        return;
                      }
                      await ws.run({ action: "avatar", path });
                      toast.success("Profile photo updated");
                    }}
                  />
                </label>
                <p className="muted small mt-1">Optional · stays private</p>
              </div>
            </div>
            <label className="field">
              Display name
              <Input
                aria-label="Your display name"
                value={form.display_name}
                maxLength={80}
                required
                onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
              />
            </label>
            <div className="form-two">
              <FieldSelect
                label="Preferred language"
                value={form.language}
                onChange={(v) => setForm((f) => ({ ...f, language: v as "en-IN" }))}
                items={languages.map((l) => ({ value: l.code, label: l.name }))}
              />
              <FieldSelect
                label="Fitness experience"
                value={form.experience}
                onChange={(v) => setForm((f) => ({ ...f, experience: v }))}
                items={[
                  { value: "beginner", label: "Just getting started" },
                  { value: "intermediate", label: "Finding my rhythm" },
                  { value: "experienced", label: "A regular at the gym" },
                ]}
              />
            </div>
            <label className="field">
              Preferred workouts per week
              <Input
                type="number"
                inputMode="numeric"
                aria-label="Preferred weekly workouts"
                value={form.frequency}
                min={1}
                max={7}
                onChange={(e) => setForm((f) => ({ ...f, frequency: Number(e.target.value) }))}
              />
            </label>
          </Panel>
          <Panel className="form-stack">
            <SectionTitle title="What brings you here?" caption="Choose what feels right." />
            <div className="chips">
              {[
                "Build consistency",
                "Feel stronger",
                "Improve energy",
                "Stay accountable",
                "Meet fitness friends",
                "Support wellbeing",
              ].map((g) => (
                <button
                  type="button"
                  key={g}
                  aria-pressed={form.goals.includes(g)}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      goals: f.goals.includes(g) ? f.goals.filter((v) => v !== g) : [...f.goals, g],
                    }))
                  }
                >
                  {g}
                </button>
              ))}
            </div>
            <FieldSelect
              label="Preferred gym"
              value={form.gym_id ?? "none"}
              onChange={(v) => setForm((f) => ({ ...f, gym_id: v === "none" ? null : v }))}
              items={[
                { value: "none", label: "I’ll choose later" },
                ...(ws.data?.gyms ?? []).map((g) => ({
                  value: g.id,
                  label: g.name + (g.status === "demo" ? " · demo, not verified" : ""),
                })),
              ]}
            />
            <Link to="/gyms" className="text-link">
              Can’t find your gym? Submit it for review
            </Link>
          </Panel>
          <Panel className="form-stack">
            <SectionTitle
              title="A little more about you"
              caption="Entirely optional. Skip any sensitive information."
            />
            <div className="grid grid-cols-2 gap-3">
              <label className="field">
                Height (cm)
                <Input
                  aria-label="Height"
                  type="number"
                  inputMode="decimal"
                  placeholder="Optional"
                  value={form.height ?? ""}
                  min={50}
                  max={300}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      height: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                />
              </label>
              <label className="field">
                Weight (kg)
                <Input
                  aria-label="Weight"
                  type="number"
                  inputMode="decimal"
                  placeholder="Optional"
                  value={form.weight ?? ""}
                  min={10}
                  max={500}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      weight: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                />
              </label>
            </div>
            <label className="field">
              Dietary preferences
              <Textarea
                aria-label="Dietary preferences"
                maxLength={500}
                placeholder="Optional · e.g. vegetarian, foods you enjoy"
                value={form.dietary_preferences}
                onChange={(e) => setForm((f) => ({ ...f, dietary_preferences: e.target.value }))}
              />
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.notification_enabled}
                onChange={(e) => setForm((f) => ({ ...f, notification_enabled: e.target.checked }))}
              />
              Show in-app workout reminders
            </label>
          </Panel>
          <Button type="submit" size="lg" disabled={ws.pending}>
            {ws.data?.profile.onboarded ? "Save my preferences" : "Finish onboarding"}
          </Button>
        </form>
        <div className="detail-column">
          <Panel>
            <div className="list">
              {links.map((n) => (
                <Link key={n.to} to={n.to} className="row">
                  <span className="row-icon">
                    <n.icon size={20} />
                  </span>
                  <span className="row-body">
                    <span className="block font-bold">{n.label}</span>
                    <span className="muted small block">{n.hint}</span>
                  </span>
                  <ChevronRight size={18} />
                </Link>
              ))}
            </div>
          </Panel>
          <Panel className="tone-peach form-stack">
            <ShieldCheck size={24} />
            <h2 className="text-base font-extrabold">Your privacy is part of the plan</h2>
            <p className="small">
              Your measurements, nutrition, attendance photos and detailed location stay private.
              League participants see your display name and consistency—not your evidence.
            </p>
            <p className="small">
              No facial recognition. No continuous location tracking. No real money.
            </p>
          </Panel>
          <Button
            variant="outline"
            onClick={async () => {
              await queryClient.cancelQueries();
              queryClient.removeQueries({ queryKey: ["workspace"] });
              queryClient.removeQueries({ queryKey: ["scores"] });
              await supabase.auth.signOut();
              await navigate({ to: "/auth", replace: true });
              toast.success("You’re signed out.");
            }}
          >
            <LogOut size={17} />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
export function WalletPage() {
  const ws = useFitStake();
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState(50000);
  const [creditRequest, setCreditRequest] = useState("");
  const stats = (ws.data?.stats ?? {}) as Record<string, number>;
  if (!ws.data)
    return ws.loadFailed ? null : <LoadingCards label="Loading your simulated wallet" />;
  return (
    <div className="page-stack">
      <PageHeading title="Your demo credits" sub="No cards. No real money." />
      <div className="detail-layout">
        <div className="detail-column">
          <Panel className="tone-primary balance-card">
            <Pill kind="white">100% simulated</Pill>
            <span className="label">Available demo balance</span>
            <span className="protein-number">{rupees(Number(stats["balance"] ?? 0))}</span>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                if (!ws.requireAccount()) return;
                setCreditRequest(crypto.randomUUID());
                setCreditsOpen(true);
              }}
            >
              <Plus size={18} />
              Add credits
            </Button>
          </Panel>
          <div className="duo-grid">
            {[
              { label: "Locked", key: "locked", icon: Lock, tone: "tone-lavender" },
              { label: "Rewards", key: "rewards", icon: Gift, tone: "tone-green" },
            ].map((item) => (
              <Panel key={item.key} className={`${item.tone} stat-tile`}>
                <span>
                  <item.icon size={16} />
                  {item.label}
                </span>
                <strong className="big-number text-[24px]!">
                  {rupees(Number(stats[item.key] ?? 0))}
                </strong>
                <p className="muted">Simulated</p>
              </Panel>
            ))}
          </div>
          <p className="notice">
            Completing your agreed schedule returns your deposit. Forfeited deposits fund simulated
            rewards. Cancelled leagues refund every participant. Every settlement can happen only
            once.
          </p>
        </div>
        <div className="detail-column">
          <Panel>
            <SectionTitle
              title="Ledger"
              caption="Recent simulated transactions. Your balance is calculated from the complete ledger."
            />
            {ws.data.wallet.length ? (
              <div className="list">
                {ws.data.wallet.map((w) => (
                  <div className="row" key={w.id}>
                    <span className="row-icon">
                      <Wallet size={18} />
                    </span>
                    <div className="row-body">
                      <h4>{w.description}</h4>
                      <p>
                        {new Date(w.created_at).toLocaleDateString("en-IN")} ·{" "}
                        {w.kind.replace("_", " ")}
                      </p>
                    </div>
                    <span className={`row-value ${w.amount_paise >= 0 ? "text-primary" : ""}`}>
                      {w.amount_paise >= 0 ? "+" : ""}
                      {rupees(w.amount_paise)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="Your commitment story starts here"
                body="Join a league to lock a simulated deposit. Transactions appear here."
              />
            )}
          </Panel>
        </div>
      </div>
      <Dialog
        open={creditsOpen}
        onOpenChange={(open) => {
          if (!ws.pending) setCreditsOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add simulated trial credits</DialogTitle>
            <DialogDescription>
              Use these credits for challenge commitments. No real money is charged, no payment
              details are needed, and credits cannot be withdrawn.
            </DialogDescription>
          </DialogHeader>
          <div className="chips" role="group" aria-label="Simulated credit amount">
            {[50000, 100000, 250000].map((amount) => (
              <button
                type="button"
                key={amount}
                aria-pressed={creditAmount === amount}
                onClick={() => setCreditAmount(amount)}
              >
                {rupees(amount)} · simulated
              </button>
            ))}
          </div>
          <p className="notice">Trial only · this is not a real payment.</p>
          <Button
            size="lg"
            className="h-auto whitespace-normal"
            disabled={ws.pending || !ws.data}
            onClick={async () => {
              try {
                await ws.run({
                  action: "trialCredits",
                  amount: creditAmount as 50000 | 100000 | 250000,
                  request_id: creditRequest,
                });
                setCreditsOpen(false);
                toast.success(
                  rupees(creditAmount) + " simulated trial credits added. No real money charged.",
                );
              } catch {
                /* The workspace displays the error; keep the request ID for a safe retry. */
              }
            }}
          >
            {ws.pending
              ? "Adding simulated credits…"
              : "Add " + rupees(creditAmount) + " · simulated trial money"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [valid, setValid] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") setValid(true);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setValid(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  return (
    <Panel className="reset-panel">
      <h1>A fresh start.</h1>
      <p>Set a new password using your email recovery link.</p>
      {!valid ? (
        <p className="notice">Open the password recovery link from your email to continue.</p>
      ) : (
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const result = await supabase.auth.updateUser({ password });
            setMessage(
              result.error
                ? result.error.message
                : "Your password is updated. You can return to FitStake.",
            );
          }}
        >
          <label className="field">
            New password
            <Input
              type="password"
              aria-label="New password"
              minLength={8}
              maxLength={128}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <Button size="lg">Update password</Button>
        </form>
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      <Link to="/" className="text-link">
        Return home
      </Link>
    </Panel>
  );
}
