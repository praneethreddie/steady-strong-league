import { stickers } from "@/lib/stickers";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Building2,
  Check,
  ChevronRight,
  Copy,
  Globe,
  Lock,
  Plus,
  ScanLine,
  Search,
  SlidersHorizontal,
  Swords,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import {
  Panel,
  Pill,
  SectionTitle,
  FieldSelect,
  Empty,
  Meter,
  PageHeading,
  Gauge,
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
import { getLeagueScores, findInvitation, leagueSchema } from "@/lib/fitstake.functions";
import { rupees, today, rankScores } from "@/lib/fitness";
import { leagueTiming } from "@/lib/coach-context";
import type { Database } from "@/integrations/supabase/types";

type League = Database["public"]["Tables"]["leagues"]["Row"];

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const formatNames: Record<string, string> = {
  public: "Public",
  private: "Private",
  "1v1": "1v1",
  gym: "Gym",
};
const statusNames: Record<string, string> = {
  draft: "Draft",
  open: "Open",
  active: "Active",
  under_review: "Under review",
  completed: "Completed",
  cancelled: "Cancelled",
};
const formatTones: Record<string, string> = {
  public: "tone-peach",
  private: "tone-lavender",
  "1v1": "tone-green",
  gym: "tone-primary",
};
const isClosed = (status: string) => status === "completed" || status === "cancelled";

const shortDate = (value: string) =>
  new Date(value + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export function FormatMark({ format }: { format: string }) {
  const Icon =
    format === "private" ? Lock : format === "1v1" ? Swords : format === "gym" ? Building2 : Globe;
  return (
    <span className={`format-mark format-${format}`} aria-hidden="true">
      <Icon size={22} />
    </span>
  );
}

export function leagueProgressLabel(league: {
  status: string;
  start_date: string;
  end_date: string;
}) {
  if (isClosed(league.status)) return statusNames[league.status] ?? league.status;
  const timing = leagueTiming(today(), league);
  if (timing.phase === "not_started")
    return `Starts in ${timing.starts_in_days} ${timing.starts_in_days === 1 ? "day" : "days"}`;
  if (timing.phase === "ended") return "Dates ended";
  return `Day ${timing.total_days - timing.days_left_including_today + 1} of ${timing.total_days}`;
}

function timelinePercent(league: League) {
  if (isClosed(league.status)) return 100;
  const timing = leagueTiming(today(), league);
  if (timing.phase === "not_started") return 0;
  if (timing.phase === "ended") return 100;
  return ((timing.total_days - timing.days_left_including_today + 1) / timing.total_days) * 100;
}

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
  const [filters, setFilters] = useState(false);
  const [max, setMax] = useState("all");
  const [duration, setDuration] = useState("all");
  const [workouts, setWorkouts] = useState("all");
  const view = filter === "mine" ? "mine" : filter === "history" ? "history" : "discover";
  const activeFilters = [max, duration, workouts].filter((v) => v !== "all").length;
  const membership = (leagueId: string) =>
    ws.data?.members.find((m) => m.league_id === leagueId && m.user_id === ws.user?.id);
  const inView = (l: League) => {
    const member = membership(l.id);
    const own = !!ws.user && l.owner_id === ws.user.id;
    if (view === "mine") return !isClosed(l.status) && (member?.status === "joined" || own);
    if (view === "history") return isClosed(l.status) && (!!member || own);
    return (
      !isClosed(l.status) &&
      (filter !== "public" || l.visibility === "public") &&
      (filter !== "private" || l.visibility === "private")
    );
  };
  const leagues = (ws.data?.leagues ?? ws.publicData.leagues).filter(
    (l) =>
      (!q || l.name.toLowerCase().includes(q.toLowerCase())) &&
      inView(l) &&
      (max === "all" || l.deposit_paise <= Number(max)) &&
      (duration === "all" ||
        (new Date(l.end_date).getTime() - new Date(l.start_date).getTime()) / 86400000 + 1 <=
          Number(duration)) &&
      (workouts === "all" || l.workouts_per_week === Number(workouts)),
  );
  const emptyCopy =
    view === "history"
      ? {
          title: "No finished leagues yet",
          body: ws.user
            ? "Completed and cancelled leagues you were part of appear here."
            : "Sign in to see the leagues you have finished.",
        }
      : view === "mine"
        ? {
            title: "You’re not in a league yet",
            body: ws.user
              ? "Join one from Discover, use an invitation code, or create your own."
              : "Sign in to see the leagues you have joined.",
          }
        : {
            title: "No leagues match",
            body: "Try another search or filter, or create a challenge with friends.",
          };
  return (
    <div className="page-stack">
      <PageHeading
        title="Find your challenge"
        sub="Commit together · simulated deposits"
        action={
          <Button
            onClick={() => {
              if (ws.requireAccount()) setCreate(true);
            }}
          >
            <Plus size={16} />
            Create
          </Button>
        }
      />
      <div className="segmented" role="group" aria-label="League view">
        {[
          { value: "all", view: "discover", label: "Discover" },
          { value: "mine", view: "mine", label: "Current" },
          { value: "history", view: "history", label: "History" },
        ].map((t) => (
          <button
            type="button"
            key={t.value}
            aria-pressed={view === t.view}
            onClick={() => onFilter(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="search-field">
          <Search size={18} />
          <Input
            aria-label="Search leagues"
            placeholder="Search leagues"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          size="icon"
          className="relative h-12 w-12 shrink-0"
          aria-label={activeFilters ? `Filters, ${activeFilters} applied` : "Filters"}
          onClick={() => setFilters(true)}
        >
          <SlidersHorizontal size={18} />
          {activeFilters > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
              {activeFilters}
            </span>
          )}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {view === "discover" ? (
          <div className="chips" role="group" aria-label="League visibility">
            {[
              { value: "all", label: "All" },
              { value: "public", label: "Public" },
              { value: "private", label: "Private" },
            ].map((t) => (
              <button
                type="button"
                key={t.value}
                aria-pressed={
                  filter === t.value ||
                  (t.value === "all" && !["public", "private"].includes(filter))
                }
                onClick={() => onFilter(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <Button
          variant="ghost"
          className="text-primary"
          onClick={() => {
            if (ws.requireAccount()) setInvite(true);
          }}
        >
          <Users size={16} />
          Join with code
        </Button>
      </div>
      <div className="card-grid three">
        {leagues.map((l) => {
          const joinedCount =
            ws.data?.members.filter((m) => m.league_id === l.id && m.status === "joined").length ??
            0;
          return (
            <Panel className={`league-card ${formatTones[l.format] ?? ""}`} key={l.id}>
              <div className="league-card-head">
                <FormatMark format={l.format} />
                <div>
                  <h3>{l.name}</h3>
                  <div className="pill-row mt-1">
                    <Pill kind="white">{formatNames[l.format] ?? l.format}</Pill>
                    <Pill kind={l.status === "cancelled" ? "danger" : "white"}>
                      {statusNames[l.status] ?? l.status}
                    </Pill>
                    {l.demo && <Pill kind="white">Demo league</Pill>}
                  </div>
                </div>
              </div>
              {l.description && <p className="muted small clamp-2">{l.description}</p>}
              <dl className="fact-grid">
                <div>
                  <dt>Simulated deposit</dt>
                  <dd>{rupees(l.deposit_paise)}</dd>
                </div>
                <div>
                  <dt>Weekly goal</dt>
                  <dd>{l.workouts_per_week} visits</dd>
                </div>
              </dl>
              <div className="flex flex-col gap-1.5">
                <div className="small flex flex-wrap justify-between gap-x-3">
                  <span className="font-bold">{leagueProgressLabel(l)}</span>
                  <span className="muted">
                    {shortDate(l.start_date)} – {shortDate(l.end_date)}
                  </span>
                </div>
                <Meter value={timelinePercent(l)} label={`${l.name} timeline`} />
              </div>
              <div className="card-footer">
                <span className="muted small flex items-center gap-1.5">
                  <Users size={16} />
                  {ws.data
                    ? `${joinedCount} of ${l.max_members} joined`
                    : `Up to ${l.max_members} people`}
                  {membership(l.id)?.status === "joined" && <Pill kind="white">You’re in</Pill>}
                </span>
                <Link to="/leagues/$id" params={{ id: l.id }} className="light-link">
                  View challenge <ChevronRight size={16} />
                </Link>
              </div>
            </Panel>
          );
        })}
      </div>
      {!leagues.length && (
        <Panel>
          <Empty art={stickers.running} title={emptyCopy.title} body={emptyCopy.body} />
        </Panel>
      )}
      <CreateLeague open={create} onOpenChange={setCreate} />
      <Dialog open={filters} onOpenChange={setFilters}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filter leagues</DialogTitle>
            <DialogDescription>Narrow the list by commitment, length and goal.</DialogDescription>
          </DialogHeader>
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
          <div className="dialog-actions">
            <Button
              variant="outline"
              disabled={!activeFilters}
              onClick={() => {
                setMax("all");
                setDuration("all");
                setWorkouts("all");
              }}
            >
              Reset
            </Button>
            <Button onClick={() => setFilters(false)}>Show leagues</Button>
          </div>
        </DialogContent>
      </Dialog>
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
            autoCapitalize="characters"
            className="text-center font-bold tracking-widest"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <Button
            size="lg"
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
            <Panel className="form-stack">
              <h3 className="text-lg font-extrabold">{found.name}</h3>
              <p className="muted small">{found.description}</p>
              <p className="small font-bold">
                {found.workouts_per_week} visits / week · {found.min_minutes} min each ·{" "}
                {rupees(found.deposit_paise)} simulated
              </p>
              <p className="muted small">
                {shortDate(found.start_date)} – {shortDate(found.end_date)}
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
    </div>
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
          <DialogTitle>Create a league</DialogTitle>
          <DialogDescription>
            Step {step} of 3 · All deposits and rewards are simulated.
          </DialogDescription>
        </DialogHeader>
        <div className="step-track">
          {["Challenge", "Commitment", "Review"].map((s, i) => (
            <span key={s} className={i + 1 <= step ? "active" : ""}>
              {s}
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
            <div className="field">
              <span>League format</span>
              <div className="choice-grid" role="group" aria-label="League format">
                {(
                  [
                    { value: "public", label: "Public", hint: "Meet your community" },
                    { value: "private", label: "Private", hint: "Your people only" },
                    { value: "1v1", label: "1v1", hint: "Friendly head to head" },
                    { value: "gym", label: "Gym league", hint: "Authorized owners" },
                  ] as const
                ).map((o) => (
                  <button
                    type="button"
                    key={o.value}
                    aria-pressed={form.format === o.value}
                    onClick={() => change("format", o.value)}
                  >
                    <strong>{o.label}</strong>
                    <span>{o.hint}</span>
                  </button>
                ))}
              </div>
            </div>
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
                inputMode="numeric"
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
                  inputMode="decimal"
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
                  inputMode="numeric"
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
                inputMode="numeric"
                min={1}
                max={240}
                value={form.min_minutes}
                onChange={(e) => change("min_minutes", Number(e.target.value))}
              />
            </label>
            <div className="field">
              <span>Schedule · leave empty for a flexible weekly quota</span>
              <div className="schedule-picker">
                {weekdays.map((d, i) => (
                  <button
                    type="button"
                    key={d}
                    aria-pressed={form.schedule_days.includes(i + 1)}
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
          <div className="form-stack">
            <div>
              <h3 className="text-lg font-extrabold break-words">{form.name || "Your league"}</h3>
              <p className="muted small break-words">{form.description}</p>
            </div>
            <dl className="fact-grid">
              <div>
                <dt>Format</dt>
                <dd>{formatNames[form.format]}</dd>
              </div>
              <div>
                <dt>Dates</dt>
                <dd>
                  {form.start_date} → {form.end_date}
                </dd>
              </div>
              <div>
                <dt>Commitment</dt>
                <dd>{rupees(form.deposit_paise)} simulated</dd>
              </div>
              <div>
                <dt>Weekly goal</dt>
                <dd>{form.workouts_per_week} verified sessions</dd>
              </div>
              <div>
                <dt>Minimum session</dt>
                <dd>{form.min_minutes} minutes</dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>{form.schedule_days.length ? "Fixed days" : "Flexible"}</dd>
              </div>
            </dl>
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
              Continue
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
              <Check size={16} />
              Create league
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
  const standings = (scores.data ?? [])
    .map((s, i) => ({ ...s, rank: ranks[i] ?? i + 1 }))
    .sort((a, b) => Number(b.score) - Number(a.score));
  const gym = (ws.data?.gyms ?? ws.publicData.gyms).find((g) => g.id === league.gym_id);
  const joinNote =
    member?.status === "left"
      ? "You left this league, so you can’t rejoin."
      : league.status !== "open"
        ? "This league isn’t accepting participants."
        : today() > league.start_date
          ? "Joining closed when the league started."
          : "";
  const tone = formatTones[league.format] ?? "tone-peach";
  const mine = standings.find((s) => s.user_id === ws.user?.id);
  return (
    <div className="page-stack">
      <Panel className={`${tone} flex flex-col gap-3`}>
        <div className="pill-row">
          <Pill kind="white">{statusNames[league.status] ?? league.status}</Pill>
          <Pill kind="white">{formatNames[league.format] ?? league.format}</Pill>
          {league.demo && <Pill kind="white">Demo league</Pill>}
        </div>
        <h1 className="text-[26px] font-extrabold leading-tight break-words">{league.name}</h1>
        {league.description && <p className="muted break-words">{league.description}</p>}
        <div className="flex flex-col gap-1.5">
          <div className="small flex flex-wrap justify-between gap-x-3 font-bold">
            <span>{leagueProgressLabel(league)}</span>
            <span>
              {shortDate(league.start_date)} – {shortDate(league.end_date)}
            </span>
          </div>
          <Meter value={timelinePercent(league)} label="League timeline" />
        </div>
      </Panel>
      <div className="detail-layout">
        <div className="detail-column order-2 lg:order-1">
          <Panel>
            <SectionTitle title="Rules & schedule" caption="Clear rules. No surprises." />
            <dl className="fact-grid">
              <div>
                <dt>Starts</dt>
                <dd>{league.start_date}</dd>
              </div>
              <div>
                <dt>Ends</dt>
                <dd>{league.end_date}</dd>
              </div>
              <div>
                <dt>Weekly goal</dt>
                <dd>{league.workouts_per_week} workouts</dd>
              </div>
              <div>
                <dt>Minimum duration</dt>
                <dd>{league.min_minutes} min</dd>
              </div>
              <div>
                <dt>Capacity</dt>
                <dd>{league.max_members} participants</dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>
                  {league.schedule_days.length
                    ? league.schedule_days.map((d) => weekdays[d - 1]).join(", ")
                    : "Flexible weekly quota"}
                </dd>
              </div>
            </dl>
            <p className="notice mt-3">
              Each visit requires fresh entry and exit photos, accurate GPS and server-verified
              duration. Planned rest days are protected. Extra workouts do not increase your rank.
            </p>
          </Panel>
          <Panel>
            <SectionTitle title="Who can join" />
            <ul className="check-list">
              <li>
                <Check size={18} />
                Join while the league is open, up to its start date.
              </li>
              <li>
                <Check size={18} />A completed profile and enough simulated balance for the deposit.
              </li>
              {league.visibility === "private" && (
                <li>
                  <Check size={18} />A valid invitation code.
                </li>
              )}
              {league.format === "gym" && (
                <li>
                  <Check size={18} />
                  An approved membership at the league’s gym.
                </li>
              )}
              {gym && (
                <li>
                  <Check size={18} />
                  Permitted gym: {gym.name}
                  {gym.status === "demo" ? " (demo, not verified)" : ""}.
                </li>
              )}
              <li>
                <Check size={18} />
                Room for {league.max_members} people. Leaving is possible only before the start.
              </li>
            </ul>
          </Panel>
          <Panel>
            <SectionTitle title="Rewards" />
            <ul className="check-list">
              <li>
                <Check size={18} />
                Complete your agreed schedule to earn back your simulated deposit.
              </li>
              <li>
                <Check size={18} />
                Eligible finishers share forfeited deposits equally. If nobody finishes, the most
                consistent wins. Ties split equally.
              </li>
            </ul>
            {league.reward_description && (
              <p className="notice mt-3 break-words">{league.reward_description}</p>
            )}
          </Panel>
          <Panel>
            <SectionTitle
              title={league.format === "1v1" ? "Head to head" : "Leaderboard"}
              caption="Ranked by agreed schedule completion, not intensity."
            />
            {scores.isLoading ? (
              <div className="skeleton-card" role="status" aria-label="Loading leaderboard" />
            ) : scores.isError ? (
              <p className="error-message" role="alert">
                The leaderboard couldn’t load. Refresh to try again.
              </p>
            ) : standings.length ? (
              <div className="list">
                {standings.map((s) => (
                  <div key={s.user_id} className="row">
                    <span className={`rank-badge ${s.rank === 1 ? "first" : ""}`}>#{s.rank}</span>
                    <span className="avatar">{s.display_name.slice(0, 1)}</span>
                    <div className="row-body">
                      <h4>
                        {s.display_name}
                        {s.user_id === ws.user?.id ? " (you)" : ""}
                      </h4>
                      <p>
                        {s.visits} of {s.required} required sessions
                      </p>
                    </div>
                    <span className="row-value">{Math.round(Number(s.score) * 100)}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="No standings yet"
                body={
                  ws.user
                    ? "Participants and verified progress appear here after joining."
                    : "Sign in to see participants and consistency progress."
                }
              />
            )}
          </Panel>
        </div>
        <div className="detail-column order-1 lg:order-2">
          <Panel className="form-stack">
            <div>
              <span className="label muted">Simulated commitment</span>
              <span className="big-number">{rupees(league.deposit_paise)}</span>
            </div>
            {member?.status === "joined" ? (
              <>
                <p className="success-message flex items-center gap-2">
                  <Check size={18} />
                  You’re committed.
                </p>
                <Link to="/attendance" className="primary-link">
                  <ScanLine size={18} />
                  Go to check-in
                </Link>
                {league.start_date > today() && (
                  <Button
                    variant="outline"
                    disabled={ws.pending}
                    onClick={() => void ws.run({ action: "leave", id })}
                  >
                    Leave & refund commitment
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  size="lg"
                  disabled={ws.pending || league.status !== "open" || member?.status === "left"}
                  onClick={async () => {
                    if (ws.requireAccount()) {
                      await ws.run({ action: "join", id });
                      toast.success("Commitment locked. You’re in!");
                    }
                  }}
                >
                  Accept rules & join
                </Button>
                {joinNote && <p className="notice">{joinNote}</p>}
              </>
            )}
            <p className="fine-print text-center">No real money. No payment details.</p>
          </Panel>
          {mine && Number(mine.required) > 0 && (
            <Panel className="flex flex-col gap-3">
              <h2 className="text-[17px] font-semibold">Your progress</h2>
              <Gauge
                value={Number(mine.visits)}
                total={Number(mine.required)}
                label="Your required sessions"
                center={`${mine.visits}/${mine.required}`}
                caption="sessions verified"
              />
            </Panel>
          )}
          {owner && (
            <Panel className="form-stack">
              <SectionTitle title="Organizer controls" />
              <p className="muted small">
                Invitation code:{" "}
                <strong className="text-foreground tracking-widest">{league.invite_code}</strong>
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
                <Copy size={16} />
                Copy invitation link
              </Button>
              {league.status === "draft" && (
                <Button onClick={() => void ws.run({ action: "publish", id })}>Open league</Button>
              )}
              {!isClosed(league.status) && (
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
                    className="text-destructive"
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
    </div>
  );
}
