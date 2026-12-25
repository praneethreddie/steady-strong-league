import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, SectionTitle, FieldSelect, Empty } from "./fitstake-ui";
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
import { getLeagueScores, findInvitation, leagueSchema } from "@/lib/fitstake.functions";
import { rupees, today, rankScores } from "@/lib/fitness";
import type { Database } from "@/integrations/supabase/types";
type League = Database["public"]["Tables"]["leagues"]["Row"];
export function LeaguesPage({
  filter,
  q,
  onFilter,
  onSearch,
  inviteCode,
}: {
  inviteCode: string;
  filter: string;
  q: string;
  onFilter: (v: string) => void;
  onSearch: (v: string) => void;
}) {
  const ws = useFitStake();
  const [create, setCreate] = useState(false);
  useEffect(() => {
    if (inviteCode && ws.user) {
      setCode(inviteCode);
      setInvite(true);
    }
  }, [inviteCode, ws.user]);
  const [invite, setInvite] = useState(false);
  const [code, setCode] = useState("");
  const [found, setFound] = useState<League | null>(null);
  const find = useServerFn(findInvitation);
  const [max, setMax] = useState("all");
  const [duration, setDuration] = useState("all");
  const [workouts, setWorkouts] = useState("all");
  const leagues = (ws.data?.leagues ?? ws.publicData.leagues).filter(
    (l) =>
      (!q || l.name.toLowerCase().includes(q.toLowerCase())) &&
      (filter !== "mine" ||
        ws.data?.members.some(
          (m) => m.league_id === l.id && m.user_id === ws.user?.id && m.status === "joined",
        )) &&
      (filter !== "public" || l.visibility === "public") &&
      (filter !== "private" || l.visibility === "private") &&
      (max === "all" || l.deposit_paise <= Number(max)) &&
      (duration === "all" ||
        (new Date(l.end_date).getTime() - new Date(l.start_date).getTime()) / 86400000 + 1 <=
          Number(duration)) &&
      (workouts === "all" || l.workouts_per_week === Number(workouts)),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">BETTER, TOGETHER</div>
          <h1>Find your kind of consistent.</h1>
          <p>A shared goal. A little skin in the game. A stronger routine.</p>
        </div>
        <Button
          onClick={() => {
            if (ws.requireAccount()) setCreate(true);
          }}
        >
          <Plus size={16} />
          Create a league
        </Button>
      </div>
      <div className="league-toolbar">
        <div className="tab-list">
          {[
            { value: "all", label: "Discover" },
            { value: "mine", label: "My leagues" },
            { value: "public", label: "Public" },
            { value: "private", label: "Private" },
          ].map((t) => (
            <button
              key={t.value}
              className={filter === t.value ? "selected" : ""}
              onClick={() => onFilter(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          onClick={() => {
            if (ws.requireAccount()) setInvite(true);
          }}
        >
          <Users size={16} />
          Join with code
        </Button>
      </div>
      <div className="league-filters">
        <div className="search-field">
          <Search size={17} />
          <Input
            aria-label="Search leagues"
            placeholder="Search for your next challenge…"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <FieldSelect
          label="Commitment"
          value={max}
          onChange={setMax}
          items={[
            { value: "all", label: "Any commitment" },
            { value: "25000", label: "Up to ₹250" },
            { value: "50000", label: "Up to ₹500" },
            { value: "100000", label: "Up to ₹1,000" },
          ]}
        />
        <FieldSelect
          label="Duration"
          value={duration}
          onChange={setDuration}
          items={[
            { value: "all", label: "Any duration" },
            { value: "21", label: "Up to 21 days" },
            { value: "30", label: "Up to 30 days" },
          ]}
        />
        <FieldSelect
          label="Workouts"
          value={workouts}
          onChange={setWorkouts}
          items={[
            { value: "all", label: "Any weekly goal" },
            ...Array.from({ length: 7 }, (_, i) => ({
              value: String(i + 1),
              label: `${i + 1} / week`,
            })),
          ]}
        />
      </div>
      <div className="league-card-grid">
        {leagues.map((l, i) => (
          <Panel className="league-card" key={l.id}>
            <div className={`league-card-top visual-${i % 3}`}>
              <Trophy size={44} />
              <span className="league-pattern">{String(l.workouts_per_week).padStart(2, "0")}</span>
              <Pill kind="neutral">{l.demo ? "DEMO LEAGUE" : l.format.toUpperCase()}</Pill>
            </div>
            <div className="league-card-body">
              <div className="flex justify-between">
                <Pill>{l.status.toUpperCase()}</Pill>
                <span className="muted text-xs">{l.workouts_per_week} workouts / week</span>
              </div>
              <h3>{l.name}</h3>
              <p>{l.description}</p>
              <div className="league-card-meta">
                <span>
                  <Users size={15} />
                  {ws.data?.members.filter((m) => m.league_id === l.id && m.status === "joined")
                    .length ?? 0}{" "}
                  / {l.max_members} joined
                </span>
                <span>{l.start_date}</span>
              </div>
              <div className="league-card-bottom">
                <div>
                  <small>Simulated commitment</small>
                  <strong>{rupees(l.deposit_paise)}</strong>
                </div>
                <Link to="/leagues/$id" params={{ id: l.id }} className="outline-link">
                  View challenge <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </Panel>
        ))}
      </div>
      {!leagues.length && (
        <Panel>
          <Empty
            title="Your next league is out there"
            body="Try another filter, enter an invitation code, or start a challenge with friends."
          />
        </Panel>
      )}
      <CreateLeague open={create} onOpenChange={setCreate} />
      <Dialog open={invite} onOpenChange={setInvite}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your friends are waiting.</DialogTitle>
            <DialogDescription>
              Enter a private league invitation code to review its rules before joining.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="Invitation code"
            placeholder="e.g. A1B2C3D4E5"
            maxLength={20}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <Button
            onClick={async () => {
              try {
                const rows = await find({ data: { code } });
                setFound(rows[0] ?? null);
                if (!rows.length) toast.error("No open league found for that code.");
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Unable to find league");
              }
            }}
          >
            Find league
          </Button>
          {found && (
            <Panel>
              <h3>{found.name}</h3>
              <p>{found.description}</p>
              <p>
                {found.workouts_per_week} visits / week · {found.min_minutes} min each ·{" "}
                {rupees(found.deposit_paise)} simulated
              </p>
              <p>
                {found.start_date} — {found.end_date}
              </p>
              <Button
                disabled={ws.pending}
                onClick={async () => {
                  await ws.run({ action: "join", id: found.id, code });
                  setInvite(false);
                  toast.success("You joined the league.");
                }}
              >
                Accept rules & join
              </Button>
            </Panel>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
export function CreateLeague({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const ws = useFitStake();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    description: "",
    format: "public" as "public" | "private" | "1v1" | "gym",
    start_date: today(),
    end_date: "2027-01-25",
    max_members: 20,
    deposit_paise: 50000,
    workouts_per_week: 3,
    min_minutes: 30,
    gym_id: "",
    schedule_days: [] as number[],
    reward_description: "Simulated consistency rewards",
    status: "open" as "open" | "draft",
  });
  const change = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="wide-dialog">
        <DialogHeader>
          <DialogTitle>Make a commitment worth keeping.</DialogTitle>
          <DialogDescription>
            Step {step} of 3 · All deposits and rewards are simulated.
          </DialogDescription>
        </DialogHeader>
        <div className="step-track">
          {["Your challenge", "The commitment", "Review & create"].map((s, i) => (
            <span key={s} className={i + 1 <= step ? "active" : ""}>
              {i + 1}. {s}
            </span>
          ))}
        </div>
        {step === 1 ? (
          <div className="form-stack">
            <label className="field">
              League name
              <Input
                aria-label="League name"
                maxLength={100}
                value={form.name}
                onChange={(e) => change("name", e.target.value)}
              />
            </label>
            <label className="field">
              Description
              <Textarea
                aria-label="League description"
                maxLength={1000}
                value={form.description}
                onChange={(e) => change("description", e.target.value)}
              />
            </label>
            <FieldSelect
              label="League format"
              value={form.format}
              onChange={(v) => change("format", v as typeof form.format)}
              items={[
                { value: "public", label: "Public · meet your community" },
                { value: "private", label: "Private · your people only" },
                { value: "1v1", label: "1v1 · friendly competition" },
                { value: "gym", label: "Gym league · authorized owners" },
              ]}
            />
            <div className="form-two">
              <label className="field">
                Start date
                <Input
                  aria-label="Start date"
                  type="date"
                  value={form.start_date}
                  min={today()}
                  onChange={(e) => change("start_date", e.target.value)}
                />
              </label>
              <label className="field">
                End date
                <Input
                  aria-label="End date"
                  type="date"
                  value={form.end_date}
                  min={form.start_date}
                  onChange={(e) => change("end_date", e.target.value)}
                />
              </label>
            </div>
            <label className="field">
              Maximum participants
              <Input
                aria-label="Maximum participants"
                type="number"
                min={2}
                max={100}
                value={form.format === "1v1" ? 2 : form.max_members}
                disabled={form.format === "1v1"}
                onChange={(e) => change("max_members", Number(e.target.value))}
              />
            </label>
          </div>
        ) : step === 2 ? (
          <div className="form-stack">
            <div className="form-two">
              <label className="field">
                Simulated deposit (₹)
                <Input
                  aria-label="Simulated deposit"
                  type="number"
                  min={0}
                  max={100000}
                  value={form.deposit_paise / 100}
                  onChange={(e) =>
                    change("deposit_paise", Math.round(Number(e.target.value) * 100))
                  }
                />
              </label>
              <label className="field">
                Workouts per week
                <Input
                  aria-label="Workouts per week"
                  type="number"
                  min={1}
                  max={7}
                  value={form.workouts_per_week}
                  onChange={(e) => change("workouts_per_week", Number(e.target.value))}
                />
              </label>
            </div>
            <label className="field">
              Minimum session (minutes)
              <Input
                aria-label="Minimum session minutes"
                type="number"
                min={1}
                max={240}
                value={form.min_minutes}
                onChange={(e) => change("min_minutes", Number(e.target.value))}
              />
            </label>
            <div className="field">
              <span>Schedule · leave empty for a flexible weekly quota</span>
              <div className="schedule-picker">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                  <button
                    key={d}
                    aria-pressed={form.schedule_days.includes(i + 1)}
                    className={form.schedule_days.includes(i + 1) ? "selected" : ""}
                    onClick={() =>
                      change(
                        "schedule_days",
                        form.schedule_days.includes(i + 1)
                          ? form.schedule_days.filter((v) => v !== i + 1)
                          : [...form.schedule_days, i + 1],
                      )
                    }
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <FieldSelect
              label="Permitted gym"
              value={form.gym_id || "any"}
              onChange={(v) => change("gym_id", v === "any" ? "" : v)}
              items={[
                { value: "any", label: "Any approved gym" },
                ...(ws.data?.gyms ?? [])
                  .filter((g) => g.status === "verified")
                  .map((g) => ({ value: g.id, label: g.name })),
              ]}
            />
            <label className="field">
              Reward description
              <Input
                aria-label="Reward description"
                value={form.reward_description}
                maxLength={500}
                onChange={(e) => change("reward_description", e.target.value)}
              />
            </label>
            <p className="notice">
              Planned rest days never break streaks. Important rules are locked when the league
              starts.
            </p>
          </div>
        ) : (
          <div className="rules-preview">
            <h3>{form.name || "Your league"}</h3>
            <p>{form.description}</p>
            <div className="rules-grid">
              <span>
                Format<strong>{form.format}</strong>
              </span>
              <span>
                Duration
                <strong>
                  {form.start_date} → {form.end_date}
                </strong>
              </span>
              <span>
                Commitment<strong>{rupees(form.deposit_paise)} simulated</strong>
              </span>
              <span>
                Weekly goal<strong>{form.workouts_per_week} verified sessions</strong>
              </span>
              <span>
                Minimum session<strong>{form.min_minutes} minutes</strong>
              </span>
              <span>
                Schedule
                <strong>
                  {form.schedule_days.length ? "Fixed workout days" : "Flexible weekly quota"}
                </strong>
              </span>
            </div>
            <p className="notice">
              Complete every week’s commitment to recover your deposit. Forfeitures split equally
              among finishers. If nobody finishes, the highest consistency wins; tied leaders split
              the pool.
            </p>
            <FieldSelect
              label="Initial status"
              value={form.status}
              onChange={(v) => change("status", v as "open" | "draft")}
              items={[
                { value: "open", label: "Open for joining" },
                { value: "draft", label: "Save as draft" },
              ]}
            />
          </div>
        )}
        <div className="dialog-actions">
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          {step < 3 ? (
            <Button
              onClick={() => {
                if (step === 1 && (!form.name.trim() || form.end_date < form.start_date)) {
                  toast.error("Add a name and valid dates first.");
                  return;
                }
                setStep((s) => s + 1);
              }}
            >
              Continue <ArrowUpRight size={15} />
            </Button>
          ) : (
            <Button
              disabled={ws.pending}
              onClick={async () => {
                const result = leagueSchema.safeParse(form);
                if (!result.success) {
                  toast.error(result.error.issues[0]?.message ?? "Check your rules");
                  return;
                }
                const response = (await ws.run({ action: "createLeague", value: result.data })) as {
                  result: string;
                };
                onOpenChange(false);
                toast.success("Your league is ready.");
                await navigate({ to: "/leagues/$id", params: { id: response.result } });
              }}
            >
              Create league <Check size={15} />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function LeagueDetail({ id }: { id: string }) {
  const ws = useFitStake();
  const league = (ws.data?.leagues ?? ws.publicData.leagues).find((l) => l.id === id);
  const fetchScores = useServerFn(getLeagueScores);
  const scores = useQuery({
    queryKey: ["scores", id, ws.user?.id],
    queryFn: () => fetchScores({ data: { id } }),
    enabled: !!ws.user,
  });
  if (!league)
    return (
      <Panel>
        <Empty
          title="League not available"
          body="Private leagues need a valid invitation. Sign in and enter your invitation code from Leagues."
          action={
            <Link to="/leagues" className="primary-link">
              Back to leagues
            </Link>
          }
        />
      </Panel>
    );
  const member = ws.data?.members.find((m) => m.league_id === id && m.user_id === ws.user?.id);
  const owner = league.owner_id === ws.user?.id;
  const ranks = rankScores((scores.data ?? []).map((s) => Number(s.score)));
  return (
    <>
      <Link to="/leagues" className="text-link">
        ← Back to leagues
      </Link>
      <div className="page-heading">
        <div>
          <Pill>{league.demo ? "DEMO LEAGUE" : league.status.toUpperCase()}</Pill>
          <h1>{league.name}</h1>
          <p>{league.description}</p>
        </div>
        <span className="detail-trophy">
          <Trophy size={45} />
        </span>
      </div>
      <div className="detail-grid">
        <div>
          <Panel>
            <SectionTitle title="The commitment" caption="Clear rules. No surprises." />
            <div className="rules-grid">
              <span>
                Starts<strong>{league.start_date}</strong>
              </span>
              <span>
                Ends<strong>{league.end_date}</strong>
              </span>
              <span>
                Weekly goal<strong>{league.workouts_per_week} workouts</strong>
              </span>
              <span>
                Minimum duration<strong>{league.min_minutes} min</strong>
              </span>
              <span>
                Capacity<strong>{league.max_members} participants</strong>
              </span>
              <span>
                Schedule
                <strong>
                  {league.schedule_days.length
                    ? league.schedule_days
                        .map((d) => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d - 1])
                        .join(", ")
                    : "Flexible weekly quota"}
                </strong>
              </span>
            </div>
            <p className="notice">
              Each visit requires fresh entry and exit photos, accurate GPS and server-verified
              duration. Planned rest days are protected. Extra workouts do not increase your rank.
            </p>
          </Panel>
          <Panel className="mt-5">
            <SectionTitle
              title={league.format === "1v1" ? "Head to head" : "The consistency leaderboard"}
              caption="Ranked by agreed schedule completion, not intensity."
            />
            {scores.data?.length ? (
              scores.data
                .sort((a, b) => Number(b.score) - Number(a.score))
                .map((s) => (
                  <div key={s.user_id} className="leader-row">
                    <strong>
                      #
                      {1 +
                        (scores.data ?? []).filter((o) => Number(o.score) > Number(s.score)).length}
                    </strong>
                    <span className="avatar">{s.display_name.slice(0, 1)}</span>
                    <div>
                      <h4>{s.display_name}</h4>
                      <p>
                        {s.visits} of {s.required} required sessions
                      </p>
                    </div>
                    <Pill>{Math.round(Number(s.score) * 100)}%</Pill>
                  </div>
                ))
            ) : (
              <Empty
                title="Every comeback starts at zero"
                body={
                  ws.user
                    ? "Participants and verified progress appear here after joining."
                    : "Sign in to see participants and consistency progress."
                }
              />
            )}
          </Panel>
        </div>
        <div>
          <Panel className="deposit-panel">
            <Wallet size={27} />
            <small>SIMULATED COMMITMENT</small>
            <strong>{rupees(league.deposit_paise)}</strong>
            <p>
              Complete your agreed schedule.
              <br />
              Earn back your commitment.
            </p>
            <div className="reward-rules">
              <ShieldCheck size={17} />
              <p>
                Eligible finishers share forfeited deposits equally. If nobody finishes, the most
                consistent wins. Ties split equally.
              </p>
            </div>
            {member?.status === "joined" ? (
              <>
                <Pill>
                  <Check size={13} />
                  YOU’RE COMMITTED
                </Pill>
                {league.start_date > today() && (
                  <Button
                    variant="outline"
                    disabled={ws.pending}
                    onClick={() => void ws.run({ action: "leave", id })}
                  >
                    Leave & refund commitment
                  </Button>
                )}
                <Link to="/attendance" className="primary-link">
                  Go to check-in <ArrowUpRight size={16} />
                </Link>
              </>
            ) : (
              <Button
                disabled={ws.pending || league.status !== "open" || member?.status === "left"}
                onClick={async () => {
                  if (ws.requireAccount()) {
                    await ws.run({ action: "join", id });
                    toast.success("Commitment locked. You’re in!");
                  }
                }}
              >
                Accept rules & join <ArrowUpRight size={16} />
              </Button>
            )}
            <small>No real money. No payment details.</small>
          </Panel>
          {owner && (
            <Panel className="mt-5">
              <SectionTitle title="Organizer controls" />
              <p className="muted text-sm mb-3">
                Invitation code: <strong className="text-foreground">{league.invite_code}</strong>
              </p>
              <Button
                variant="outline"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    window.location.origin +
                      "/leagues?invite=" +
                      encodeURIComponent(league.invite_code),
                  );
                  toast.success("Invitation link copied");
                }}
              >
                <Copy size={15} />
                Copy invitation link
              </Button>
              {league.status === "draft" && (
                <Button onClick={() => void ws.run({ action: "publish", id })}>Open league</Button>
              )}
              {!["completed", "cancelled"].includes(league.status) && (
                <>
                  {league.end_date < today() && league.status !== "under_review" && (
                    <Button
                      variant="outline"
                      onClick={() => void ws.run({ action: "leagueReview", id })}
                    >
                      Send to review
                    </Button>
                  )}
                  <Button
                    disabled={ws.pending || league.end_date >= today()}
                    onClick={() => void ws.run({ action: "settle", id })}
                  >
                    Finalize simulated rewards
                  </Button>
                  <Button
                    variant="outline"
                    disabled={ws.pending}
                    onClick={() => {
                      if (window.confirm("Cancel this league and refund all simulated deposits?"))
                        void ws.run({ action: "cancel", id });
                    }}
                  >
                    Cancel & refund deposits
                  </Button>
                </>
              )}
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
