import { Link } from "@tanstack/react-router";
import {
  Building2,
  Check,
  ChevronRight,
  Dumbbell,
  Flame,
  MapPin,
  ScanLine,
  Timer,
  Utensils,
} from "lucide-react";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, SectionTitle, Empty, Meter, Segments, LoadingCards } from "./fitstake-ui";
import { FormatMark, leagueProgressLabel } from "./fitstake-leagues";
import { Button } from "@/components/ui/button";
import { rupees, today } from "@/lib/fitness";
import morning from "@/assets/morning.asset.json";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const dayInIndia = (value: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(value));

const timeInIndia = (value: string) =>
  new Date(value).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

export function HomePage() {
  const ws = useFitStake();
  const guest = !ws.user;
  const data = ws.data;
  if (!guest && !data)
    return ws.loadFailed ? null : <LoadingCards label="Loading your fitness records" />;

  const profile = data?.profile;
  const stats = (data?.stats ?? {}) as Record<string, number>;
  const progress = (data?.progress ?? {}) as Record<string, number | string>;
  const joined =
    data?.leagues.filter(
      (l) =>
        data.members.some(
          (m) => m.league_id === l.id && m.user_id === ws.user?.id && m.status === "joined",
        ) && !["completed", "cancelled"].includes(l.status),
    ) ?? [];
  const active = joined.find((l) => l.id === progress["league_id"]) ?? joined[0];
  const hasProgress = !!active && active.id === progress["league_id"];

  const todayDate = today();
  const weekday = ((new Date(todayDate + "T00:00:00Z").getUTCDay() + 6) % 7) + 1;
  const mySessions = data?.sessions.filter((s) => s.user_id === ws.user?.id) ?? [];
  const activeSession = mySessions.find((s) => s.status === "active");
  const todaySessions = mySessions.filter((s) => dayInIndia(s.started_at) === todayDate);
  const rest = active?.schedule_days.length ? !active.schedule_days.includes(weekday) : false;
  const gymName = data?.gyms.find((g) => g.id === profile?.gym_id)?.name;
  const minMinutes = activeSession?.min_minutes ?? active?.min_minutes ?? 30;

  const visit = (() => {
    if (guest)
      return {
        pill: "How check-in works",
        title: "Show up. Make it verified.",
        text: "Entry and exit photos plus your gym location. Sign in to record a visit.",
      };
    if (activeSession)
      return {
        pill: "Session in progress",
        title: "You’re checked in.",
        text: `Started ${timeInIndia(activeSession.started_at)}. Capture your exit photo after ${activeSession.min_minutes} minutes.`,
      };
    if (todaySessions.some((s) => s.status === "verified"))
      return {
        pill: "Verified today",
        title: "Today’s visit counts.",
        text: "Your entry and exit evidence passed verification.",
      };
    if (todaySessions.some((s) => s.status === "pending_review"))
      return {
        pill: "Waiting for review",
        title: "Your visit is being reviewed.",
        text: "It won’t count until a reviewer verifies it.",
      };
    const latest = todaySessions[0];
    if (latest)
      return {
        pill: "Not verified",
        title: "Today’s visit didn’t verify.",
        text: latest.reason || "Open check-in to see details or appeal.",
      };
    if (rest)
      return {
        pill: "Planned rest day",
        title: "Recovery is part of the plan.",
        text: "No visit is due today under your league schedule.",
      };
    return {
      pill: "Not checked in yet",
      title: "Ready when you are.",
      text: active
        ? "Make today count towards your league."
        : "A verified visit starts with an entry photo at your gym.",
    };
  })();

  const weekly = stats["weekly_verified"] ?? 0;
  const goal = active?.workouts_per_week ?? profile?.frequency ?? 3;
  const scheduled = !!active?.schedule_days.length;
  const protein = stats["protein"] ?? 0;
  const calories = stats["calories"] ?? 0;
  const proteinGoal = data?.goals.enabled ? data.goals.protein : 0;
  const rank = hasProgress ? Number(progress["rank"] ?? 0) : 0;
  const visits = Number(progress["visits"] ?? 0);
  const required = Number(progress["required"] ?? 0);
  const committed = active
    ? (data?.members.filter((m) => m.league_id === active.id && m.status === "joined").length ?? 0)
    : 0;

  const joinable = (data?.leagues ?? ws.publicData.leagues)
    .filter(
      (l) =>
        l.status === "open" &&
        l.start_date >= todayDate &&
        !data?.members.some((m) => m.league_id === l.id && m.user_id === ws.user?.id),
    )
    .slice(0, 3);

  return (
    <div className="page-stack">
      <div className="greeting">
        <p>
          {new Intl.DateTimeFormat("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "Asia/Kolkata",
          }).format(new Date())}
        </p>
        <h1>{guest ? "Show up, together." : `Hi, ${profile?.display_name ?? "Athlete"}`}</h1>
      </div>

      <div className="home-grid">
        <div className="home-column">
          <Panel className="checkin-card">
            <div className="checkin-photo">
              <img
                src={morning.url}
                alt="A person tying their shoe beside kettlebells in a sunlit gym"
                width={1280}
                height={853}
                fetchPriority="high"
              />
              <Pill kind="white">{visit.pill}</Pill>
            </div>
            <div className="checkin-body">
              <h2>{visit.title}</h2>
              <p>{visit.text}</p>
              {!guest && (
                <div className="checkin-meta">
                  <span>
                    <Timer size={16} />
                    {minMinutes} min minimum
                  </span>
                  <span>
                    <MapPin size={16} />
                    {gymName ?? "No gym chosen"}
                  </span>
                </div>
              )}
              {guest ? (
                <Button variant="secondary" size="lg" onClick={() => ws.setAuthOpen(true)}>
                  <ScanLine size={18} />
                  Sign in to check in
                </Button>
              ) : (
                <Link to="/attendance" className="light-link">
                  <ScanLine size={18} />
                  {activeSession
                    ? "Continue session"
                    : todaySessions.length
                      ? "View check-in"
                      : "Check in at gym"}
                </Link>
              )}
            </div>
          </Panel>

          <Panel>
            <SectionTitle
              title="This week"
              caption={
                guest
                  ? "Your visits appear here after you sign in."
                  : `${stats["verified"] ?? 0} verified visits all time`
              }
              action={
                guest ? undefined : (
                  <Pill kind={weekly >= goal ? "lime" : "neutral"}>
                    {weekly} of {goal} visits
                  </Pill>
                )
              }
            />
            <div className="week-strip">
              {weekdays.map((day, i) => {
                const date = new Date(todayDate + "T00:00:00Z");
                date.setUTCDate(date.getUTCDate() - weekday + i + 1);
                const iso = date.toISOString().slice(0, 10);
                const done = mySessions.some(
                  (s) => s.status === "verified" && dayInIndia(s.started_at) === iso,
                );
                const planned = !!active?.schedule_days.includes(i + 1);
                return (
                  <div
                    key={day}
                    className={`bead ${done ? "done" : planned ? "planned" : ""} ${i + 1 === weekday ? "today" : ""}`}
                  >
                    <span aria-hidden="true">{day}</span>
                    <span aria-hidden="true">
                      {done ? <Check size={16} /> : date.getUTCDate()}
                    </span>
                    <span className="sr-only">
                      {day} {date.getUTCDate()}
                      {done ? ", verified visit" : planned ? ", planned workout" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="duo-grid">
            <Link to="/nutrition" className="panel tone-lavender stat-tile">
              <span>
                <Utensils size={16} />
                Protein today
              </span>
              <strong className="big-number">
                {guest ? "—" : Math.round(protein)}
                {!guest && <small>g</small>}
              </strong>
              {proteinGoal > 0 && (
                <Meter value={(protein / proteinGoal) * 100} label="Protein goal progress" />
              )}
              <p className="muted">
                {guest
                  ? "Sign in to track meals"
                  : proteinGoal > 0
                    ? `of ${proteinGoal} g · ${Math.round(calories)} kcal`
                    : `${Math.round(calories)} kcal logged`}
              </p>
            </Link>
            <Link to="/leagues" className="panel tone-apricot stat-tile">
              <span>
                {scheduled ? <Flame size={16} /> : <Dumbbell size={16} />}
                {scheduled ? "Streak" : "Weekly visits"}
              </span>
              <strong className="big-number">
                {guest ? "—" : scheduled ? Number(progress["streak"] ?? 0) : weekly}
                {!guest && <small>{scheduled ? "days" : "verified"}</small>}
              </strong>
              <p className="muted">
                {guest
                  ? "Sign in to build a streak"
                  : rank
                    ? `League rank #${rank}`
                    : active
                      ? "Rest days don’t break it"
                      : "No league joined"}
              </p>
            </Link>
          </div>
        </div>

        <div className="home-column">
          <Panel>
            <SectionTitle
              title="Your league"
              action={
                active ? (
                  <Link to="/leagues/$id" params={{ id: active.id }} className="text-link">
                    Details <ChevronRight size={16} />
                  </Link>
                ) : undefined
              }
            />
            {active ? (
              <div className="flex flex-col gap-3">
                <div className="league-card-head">
                  <FormatMark format={active.format} />
                  <div>
                    <h3 className="text-base font-extrabold break-words">{active.name}</h3>
                    <p className="muted small">{leagueProgressLabel(active)}</p>
                  </div>
                  {active.demo && <Pill kind="apricot">Demo</Pill>}
                </div>
                {hasProgress && required > 0 && (
                  <>
                    <Segments value={visits} total={required} label="League sessions verified" />
                    <p className="small font-bold">
                      {visits} of {required} required sessions verified
                    </p>
                  </>
                )}
                <dl className="fact-grid">
                  <div>
                    <dt>Your commitment</dt>
                    <dd>{rupees(active.deposit_paise)}</dd>
                    <dt>simulated</dt>
                  </div>
                  <div>
                    <dt>Reward pool estimate</dt>
                    <dd>{rupees(active.deposit_paise * committed)}</dd>
                    <dt>simulated</dt>
                  </div>
                </dl>
              </div>
            ) : (
              <Empty
                title="No active league yet"
                body="Join a challenge to see your schedule and reward progress here."
                action={
                  <Link to="/leagues" className="primary-link">
                    Find a league
                  </Link>
                }
              />
            )}
          </Panel>

          <Panel>
            <SectionTitle
              title="Open to join"
              action={
                <Link to="/leagues" className="text-link">
                  See all <ChevronRight size={16} />
                </Link>
              }
            />
            {joinable.length ? (
              <div className="list">
                {joinable.map((l) => (
                  <Link to="/leagues/$id" params={{ id: l.id }} className="row" key={l.id}>
                    <FormatMark format={l.format} />
                    <span className="row-body">
                      <span className="block font-bold">{l.name}</span>
                      <span className="muted small block">
                        {l.workouts_per_week}× a week · {rupees(l.deposit_paise)} simulated
                      </span>
                      <span className="muted small block">
                        {leagueProgressLabel(l)}
                        {l.demo ? " · Demo league" : ""}
                      </span>
                    </span>
                    <ChevronRight size={18} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="muted small">No leagues are open for joining right now.</p>
            )}
          </Panel>

          <Link to="/coach" className="panel tone-lime shortcut">
            <span className="row-icon">
              <Dumbbell size={21} />
            </span>
            <span className="row-body">
              <span className="block font-extrabold">Ask your coach</span>
              <span className="small block">English, తెలుగు, हिन्दी and 3 more</span>
            </span>
            <ChevronRight size={20} />
          </Link>
          <Link to="/gyms" className="panel shortcut">
            <span className="row-icon">
              <Building2 size={21} />
            </span>
            <span className="row-body">
              <span className="block font-extrabold">{gymName ?? "Find your gym"}</span>
              <span className="muted small block">
                {gymName ? "Your preferred gym" : "Browse or submit a gym for review"}
              </span>
            </span>
            <ChevronRight size={20} />
          </Link>
        </div>
      </div>
    </div>
  );
}
