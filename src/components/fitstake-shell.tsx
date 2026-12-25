import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Trophy,
  Utensils,
  MessageCircle,
  UserRound,
  Bell,
  ChevronDown,
  ShieldCheck,
  Wallet,
  ArrowUpRight,
  LogOut,
  X,
  Globe,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useFitStake } from "./fitstake-provider";
import { Brand, Pill, FieldSelect } from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { languages } from "@/lib/fitness";
const nav = [
  { to: "/" as const, label: "Home", icon: LayoutDashboard },
  { to: "/leagues" as const, label: "Leagues", icon: Trophy },
  { to: "/nutrition" as const, label: "Nutrition", icon: Utensils },
  { to: "/coach" as const, label: "AI Coach", icon: MessageCircle },
  { to: "/profile" as const, label: "Profile", icon: UserRound },
];
export function AppShell({ children }: { children: ReactNode }) {
  const ws = useFitStake();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [notifications, setNotifications] = useState(false);
  const [language, setLanguage] = useState("en-IN");
  const unread = ws.data?.notifications.filter((n) => !n.read).length ?? 0;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" aria-label="FitStake home">
          <Brand />
        </Link>
        <div className="nav-caption">YOUR WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-item ${path === n.to || (n.to === "/leagues" && path.startsWith("/leagues/")) ? "active" : ""}`}
            >
              <n.icon size={20} />
              <span>{n.label}</span>
              {n.to === "/coach" && (
                <span className="nav-ai" aria-hidden="true">
                  AI
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <ShieldCheck size={22} />
            <h4>
              Your commitment.
              <br />
              Your comeback.
            </h4>
            <p>
              A little accountability.
              <br />A stronger version of you.
            </p>
            <Link to="/leagues">
              Find your league <ArrowUpRight size={15} />
            </Link>
          </div>
          <Link to="/wallet" className="nav-item">
            <Wallet size={19} />
            Simulated wallet
          </Link>
          <Link to="/gyms" className="nav-item">
            <ShieldCheck size={19} />
            My gym
          </Link>
          {!!ws.data?.roles.length && (
            <Link to="/admin" className="nav-item">
              <ShieldCheck size={19} />
              Manage gym
            </Link>
          )}
          <div className="sidebar-footer">
            <span className="status-dot" /> BUILT FOR SHOWING UP
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <div className="breadcrumb">
            Your workspace <span>/</span>{" "}
            <strong>{nav.find((n) => n.to === path)?.label ?? "Leagues"}</strong>
          </div>
          <div className="topbar-actions">
            <div className="topbar-lang">
              <Globe size={15} />
              <FieldSelect
                label="Interface language"
                value={language}
                onChange={(v) => {
                  setLanguage(v);
                  toast.info(
                    "Language preference selected. Full interface translation requires Sarvam setup.",
                  );
                }}
                items={languages.map((l) => ({ value: l.code, label: l.name }))}
              />
            </div>
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => setNotifications(true)}
            >
              <Bell size={20} />
              {unread > 0 && <i />}
            </button>
            <div className="topbar-divider" />
            {ws.user ? (
              <Link to="/profile" className="profile-button">
                <span className="avatar">{ws.data?.profile.display_name.slice(0, 1) ?? "A"}</span>
                <span>
                  {ws.data?.profile.display_name ?? "Athlete"}
                  <small>Let’s stay consistent</small>
                </span>
                <ChevronDown size={14} />
              </Link>
            ) : (
              <Button size="sm" onClick={() => ws.setAuthOpen(true)}>
                Get started <ArrowUpRight size={15} />
              </Button>
            )}
          </div>
        </header>
        <main className="page-content">
          {!ws.user && (
            <div className="demo-notice">
              <span>
                <span className="status-dot" /> DEMO WORKSPACE
              </span>
              <p>
                A little preview of your next chapter. Sample activity is not verified attendance.
              </p>
              <button onClick={() => ws.setAuthOpen(true)}>
                Make it yours <ArrowUpRight size={14} />
              </button>
            </div>
          )}
          {ws.user && !ws.data && <div className="notice">Loading your fitness workspace…</div>}
          {ws.data && !ws.data.profile.onboarded && (
            <div className="notice">
              Welcome! <Link to="/profile">Complete your onboarding</Link> to join your first
              league.
            </div>
          )}
          {children}
          <footer className="page-footer">
            <Brand />
            <p>Consistency is the real win.</p>
            <span>
              <ShieldCheck size={13} /> All money on FitStake is simulated.
            </span>
          </footer>
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {nav.map((n) => (
          <Link key={n.to} to={n.to} className={path === n.to ? "active" : ""}>
            <n.icon size={20} />
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>
      <AuthDialog />
      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your notifications</DialogTitle>
            <DialogDescription>
              Invitations, attendance results and simulated wallet updates.
            </DialogDescription>
          </DialogHeader>
          {ws.data?.notifications.length ? (
            ws.data.notifications.map((n) => (
              <div className="notification-row" key={n.id}>
                <Check size={18} />
                <div>
                  <h4>{n.title}</h4>
                  <p>{n.body}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="muted py-6">You’re all caught up. Your updates will appear here.</p>
          )}
          {ws.user && (
            <Button variant="outline" onClick={() => void ws.run({ action: "readNotifications" })}>
              Mark all as read
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function AuthDialog() {
  const ws = useFitStake();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const mail = z.string().trim().email().max(255).parse(email);
      let error;
      if (mode === "forgot") {
        ({ error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: window.location.origin + "/reset-password",
        }));
        if (!error) setMessage("Check your email for a password recovery link.");
      } else if (mode === "signup") {
        z.string().min(8).max(128).parse(password);
        z.string().trim().min(1).max(80).parse(name);
        const result = await supabase.auth.signUp({
          email: mail,
          password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin },
        });
        error = result.error;
        if (!error) {
          if (result.data.session) ws.setAuthOpen(false);
          else
            setMessage(
              "Welcome to FitStake, your fit journey begins here. Check your email to confirm your account, then sign in.",
            );
        }
      } else {
        ({ error } = await supabase.auth.signInWithPassword({ email: mail, password }));
        if (!error) {
          ws.setAuthOpen(false);
          toast.success("Welcome back. Let’s show up.");
        }
      }
      if (error) throw error;
    } catch (error) {
      setMessage(
        error instanceof z.ZodError
          ? "Check your email, display name and password (at least 8 characters)."
          : error instanceof Error
            ? error.message
            : "Unable to sign in.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={ws.authOpen} onOpenChange={ws.setAuthOpen}>
      <DialogContent className="auth-dialog">
        <Brand />
        <DialogHeader>
          <DialogTitle>
            {mode === "signup"
              ? "Your fit journey begins here."
              : mode === "forgot"
                ? "Let’s get you back in."
                : "Good to have you back."}
          </DialogTitle>
          <DialogDescription>
            {mode === "signup"
              ? "Create your account. Your ₹2,500 demo balance is on us. No real money, ever."
              : mode === "forgot"
                ? "We’ll send a secure recovery link to your email."
                : "Sign in to your personal FitStake workspace."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="form-stack">
          {mode === "signup" && (
            <label className="field">
              Display name
              <Input
                aria-label="Display name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
              />
            </label>
          )}
          <label className="field">
            Email
            <Input
              type="email"
              aria-label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={255}
              required
            />
          </label>
          {mode !== "forgot" && (
            <label className="field">
              Password
              <Input
                type="password"
                aria-label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === "signup" ? 8 : 1}
                maxLength={128}
                required
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
            </label>
          )}
          {message && (
            <p role="status" className="notice">
              {message}
            </p>
          )}
          <Button disabled={busy} type="submit">
            {busy
              ? "Please wait…"
              : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                  ? "Send recovery link"
                  : "Sign in"}{" "}
            <ArrowUpRight size={16} />
          </Button>
        </form>
        <div className="auth-links">
          <button
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setMessage("");
            }}
          >
            {mode === "signup" ? "Already a member? Sign in" : "New to FitStake? Create account"}
          </button>
          {mode === "login" && <button onClick={() => setMode("forgot")}>Forgot password?</button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
