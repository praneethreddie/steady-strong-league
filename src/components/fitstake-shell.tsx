import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Building2,
  Check,
  Dumbbell,
  ChevronLeft,
  ChevronRight,
  House,
  Menu,
  ScanLine,
  ShieldCheck,
  Trophy,
  UserRound,
  Utensils,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useFitStake } from "./fitstake-provider";
import { Brand, FieldSelect, StickerCredit } from "./fitstake-ui";
import { CoachWidget } from "./fitstake-coach-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { languages, rupees } from "@/lib/fitness";

const tabs = [
  { to: "/" as const, label: "Home", icon: House },
  { to: "/leagues" as const, label: "Leagues", icon: Trophy },
  { to: "/workouts" as const, label: "Workouts", icon: Dumbbell },
  { to: "/attendance" as const, label: "Check-in", icon: ScanLine },
  { to: "/nutrition" as const, label: "Nutrition", icon: Utensils },
];

const accountLinks = [
  { to: "/workouts" as const, label: "Workout plan", icon: Dumbbell },
  { to: "/profile" as const, label: "Profile & settings", icon: UserRound },
  { to: "/wallet" as const, label: "Simulated wallet", icon: Wallet },
  { to: "/gyms" as const, label: "Gyms", icon: Building2 },
];
const adminLink = { to: "/admin" as const, label: "Manage gym", icon: ShieldCheck };

const subPages: Record<string, string> = {
  "/workouts": "Workout plan",
  "/profile": "Profile",
  "/wallet": "Wallet",
  "/gyms": "Gyms",
  "/admin": "Manage gym",
  "/auth": "Account",
  "/reset-password": "Reset password",
  "/coach": "Ringo",
};

export function AppShell({ children }: { children: ReactNode }) {
  const ws = useFitStake();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [notifications, setNotifications] = useState(false);
  const [menu, setMenu] = useState(false);
  const [language, setLanguage] = useState("en-IN");
  const unread = ws.data?.notifications.filter((n) => !n.read).length ?? 0;
  const links = ws.data?.roles.length ? [...accountLinks, adminLink] : accountLinks;
  const balance = (ws.data?.stats as Record<string, number> | undefined)?.["balance"];
  const inLeague = path.startsWith("/leagues/") && path !== "/leagues/";
  const subTitle = inLeague ? "League" : subPages[path];
  const isActive = (to: string) =>
    to === "/" ? path === "/" : path === to || path.startsWith(to + "/");
  const signInPage = path === "/auth" || path === "/reset-password";
  const tabTitle = tabs.find((t) => t.to !== "/" && isActive(t.to))?.label;
  const firstName = ws.data?.profile.display_name.split(" ")[0] ?? "Athlete";
  const initial = ws.data?.profile.display_name.slice(0, 1) || "A";
  // Camera training is distraction-free: no navigation or floating coach over the picture.
  if (path === "/workouts/train") return <main>{children}</main>;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" aria-label="FitStake home">
          <Brand />
        </Link>
        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {tabs.map((n) => (
            <Link key={n.to} to={n.to} className={`side-link ${isActive(n.to) ? "active" : ""}`}>
              <n.icon size={20} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="side-divider" />
        <nav aria-label="Account" className="flex flex-col gap-1">
          {links
            .filter((n) => n.to !== "/workouts")
            .map((n) => (
              <Link key={n.to} to={n.to} className={`side-link ${isActive(n.to) ? "active" : ""}`}>
                <n.icon size={20} />
                {n.label}
              </Link>
            ))}
        </nav>
        <p className="side-note fine-print">All money on FitStake is simulated.</p>
      </aside>
      <div className="app-main">
        <header className="topbar">
          {subTitle ? (
            <Link
              to={inLeague ? "/leagues" : "/"}
              className="icon-button"
              aria-label={inLeague ? "Back to leagues" : "Back to home"}
            >
              <ChevronLeft size={22} />
            </Link>
          ) : (
            <button
              type="button"
              className={`mobile-only ${ws.user ? "rounded-full" : "icon-button"}`}
              aria-label="Open account menu"
              onClick={() => setMenu(true)}
            >
              {ws.user ? <span className="avatar">{initial}</span> : <Menu size={21} />}
            </button>
          )}
          {path === "/" ? (
            <div className="topbar-hello mobile-only">
              <span>
                Hello <strong>{ws.user ? `${firstName}!` : "there!"}</strong>
              </span>
              {ws.user && balance !== undefined ? (
                <Link to="/wallet">{rupees(Number(balance))} simulated</Link>
              ) : (
                <small>{ws.ready && !ws.user ? "Preview mode" : "FitStake"}</small>
              )}
            </div>
          ) : (
            <span className="topbar-title">{subTitle ?? tabTitle}</span>
          )}
          <div className="topbar-actions">
            {ws.user && balance !== undefined && (
              <Link
                to="/wallet"
                className="wallet-chip desktop-only"
                aria-label={`Simulated wallet balance ${rupees(Number(balance))}`}
              >
                <Wallet size={16} />
                {rupees(Number(balance))}
              </Link>
            )}
            {ws.ready && !ws.user && (
              <Button className="desktop-only" onClick={() => ws.setAuthOpen(true)}>
                Sign in
              </Button>
            )}
            <button
              type="button"
              className="icon-button"
              aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
              onClick={() => setNotifications(true)}
            >
              <Bell size={20} />
              {unread > 0 && <i />}
            </button>
            <button
              type="button"
              className={`desktop-only ${ws.user ? "rounded-full" : "icon-button"}`}
              aria-label="Open account menu"
              onClick={() => setMenu(true)}
            >
              {ws.user ? <span className="avatar">{initial}</span> : <Menu size={21} />}
            </button>
          </div>
        </header>
        <main className="page-content">
          {ws.ready && !ws.user && !signInPage && path !== "/coach" && (
            <div className="guest-banner">
              <p>
                <strong>Preview.</strong> Demo content never counts as attendance.
              </p>
              <Button variant="secondary" onClick={() => ws.setAuthOpen(true)}>
                Make it yours
              </Button>
            </div>
          )}
          {ws.loadFailed && (
            <div className="error-message mb-4 flex flex-wrap items-center gap-3" role="alert">
              <span className="min-w-0 flex-1">We couldn’t load your fitness records.</span>
              <Button variant="outline" onClick={() => void ws.refresh()}>
                Try again
              </Button>
            </div>
          )}
          {ws.data && !ws.data.profile.onboarded && path !== "/profile" && (
            <div className="notice">
              Welcome! <Link to="/profile">Complete your onboarding</Link> to join your first
              league.
            </div>
          )}
          <div key={path} className="shell-page-enter" data-testid="shell-page">
            {children}
          </div>
          {path !== "/coach" && (
            <footer className="page-footer">
              <ShieldCheck size={14} />
              <span>All money on FitStake is simulated.</span>
            </footer>
          )}
          {path !== "/coach" && <StickerCredit />}
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {tabs.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            aria-current={isActive(n.to) ? "page" : undefined}
            className={`tab ${isActive(n.to) ? "active" : ""}`}
          >
            <n.icon size={22} />
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>
      <AuthDialog />
      {!signInPage && path !== "/coach" && <CoachWidget />}
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>
              {ws.user ? (ws.data?.profile.display_name ?? "Your account") : "Explore FitStake"}
            </SheetTitle>
            <SheetDescription>
              {ws.user ? "Your account and preferences." : "Sign in to keep your progress."}
            </SheetDescription>
          </SheetHeader>
          <nav aria-label="Account menu" className="list mt-4">
            {links.map((n) => (
              <SheetClose asChild key={n.to}>
                <Link to={n.to} className="row">
                  <span className="row-icon">
                    <n.icon size={20} />
                  </span>
                  <span className="row-body font-bold">{n.label}</span>
                  <ChevronRight size={18} />
                </Link>
              </SheetClose>
            ))}
          </nav>
          <div className="mt-4">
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
          {!ws.user && (
            <Button
              className="mt-5 w-full"
              onClick={() => {
                setMenu(false);
                ws.setAuthOpen(true);
              }}
            >
              Sign in or create account
            </Button>
          )}
        </SheetContent>
      </Sheet>
      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your notifications</DialogTitle>
            <DialogDescription>
              Invitations, attendance results and simulated wallet updates.
            </DialogDescription>
          </DialogHeader>
          {ws.data?.notifications.length ? (
            <div className="list">
              {ws.data.notifications.map((n) => (
                <div className="row" key={n.id}>
                  <span className="row-icon">
                    {n.read ? <Check size={18} /> : <Bell size={18} />}
                  </span>
                  <div className="row-body">
                    <h4>{n.title}</h4>
                    <p>{n.body}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted py-4 text-center">
              You’re all caught up. Your updates will appear here.
            </p>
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
                autoComplete="name"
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
              autoComplete="email"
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
          <Button disabled={busy} type="submit" size="lg">
            {busy
              ? "Please wait…"
              : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                  ? "Send recovery link"
                  : "Sign in"}
          </Button>
        </form>
        <div className="auth-links">
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setMessage("");
            }}
          >
            {mode === "signup" ? "Already a member? Sign in" : "New to FitStake? Create account"}
          </button>
          {mode === "login" && (
            <button type="button" onClick={() => setMode("forgot")}>
              Forgot password?
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
