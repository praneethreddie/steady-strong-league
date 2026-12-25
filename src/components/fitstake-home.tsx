import { Link } from "@tanstack/react-router";
import { Building2, ChevronRight, Dumbbell, Flame, ScanLine, Trophy, Utensils } from "lucide-react";
import { useFitStake } from "./fitstake-provider";
import {
  Panel,
  Pill,
  Empty,
  LoadingCards,
  MiniBars,
  MiniLine,
  ProgressCard,
  WeekRings,
} from "./fitstake-ui";
import { FormatMark, leagueProgressLabel } from "./fitstake-leagues";
import { rupees, today } from "@/lib/fitness";
import runner from "@/assets/runner.asset.json";
import lifter from "@/assets/lifter.asset.json";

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

  const lastSevenDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayDate + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 6 + i);
    return d.toISOString().slice(0, 10);
  });
  const proteinByDay = lastSevenDays.map((day) =>
    (data?.logs.filter((l) => l.log_date === day) ?? []).reduce(
      (sum, l) => sum + Number(l.food_items?.protein ?? 0) * l.servings,
      0,
    ),
  );
  const minutesByDay = lastSevenDays.map((day) =>
    mySessions
      .filter((s) => s.status === "verified" && s.ended_at && dayInIndia(s.started_at) === day)
      .reduce(
        (sum, s) =>
          sum + (new Date(s.ended_at ?? 0).getTime() - new Date(s.started_at).getTime()) / 60000,
        0,
      ),
  );
  const gymMinutes = Math.round(minutesByDay.reduce((a, b) => a + b, 0));
  const week = weekdays.map((name, i) => {
    const date = new Date(todayDate + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() - weekday + i + 1);
    const iso = date.toISOString().slice(0, 10);
    const onDay = mySessions.filter((s) => dayInIndia(s.started_at) === iso);
    const done = onDay.some((s) => s.status === "verified");
    const waiting = onDay.some((s) => s.status === "active" || s.status === "pending_review");
    const planned = !!active?.schedule_days.includes(i + 1);
    return {
      key: iso,
      weekday: name,
      day: date.getUTCDate(),
      ratio: done ? 1 : waiting ? 0.5 : 0,
      selected: i + 1 === weekday,
      label: `${name} ${date.getUTCDate()}${done ? ", verified visit" : waiting ? ", visit not yet verified" : planned ? ", planned workout" : ", no visit"}`,
    };
  });

  return (
    <div className="page-stack">
      <h1 className="sr-only">Home</h1>
      <div className="home-grid">
        <div className="home-column">
          <div className="section-head">
            <h2>Today stats</h2>
            <Link to="/nutrition">See all</Link>
          </div>
          <div className="duo-grid">
            <Link to="/nutrition" className="panel stat-tile">
              <span>
                <Utensils size={18} className="text-leaf" />
                Protein
              </span>
              <MiniBars values={proteinByDay} className="text-leaf" />
              <strong className="big-number">
                {guest ? "—" : Math.round(protein)}
                {!guest && <small>g</small>}
              </strong>
              <p className="muted">
                {guest
                  ? "Sign in to track"
                  : proteinGoal > 0
                    ? `of ${proteinGoal} g · ${Math.round(calories)} kcal`
                    : `${Math.round(calories)} kcal today`}
              </p>
            </Link>
            <Link to="/attendance" className="panel stat-tile">
              <span>
                <Dumbbell size={18} />
                Gym time
              </span>
              <MiniLine values={minutesByDay} className="text-yellow" />
              <strong className="big-number">
                {guest ? "—" : gymMinutes}
                {!guest && <small>min</small>}
              </strong>
              <p className="muted">{guest ? "Sign in to track" : "Verified, last 7 days"}</p>
            </Link>
          </div>

          <section className="challenge-card">
            <div className="challenge-copy">
              <span>{gymName ?? "Gym check-in"}</span>
              <h2>Daily Check-in</h2>
              <Pill>{visit.pill}</Pill>
              <p>{visit.text}</p>
              {guest ? (
                <button
                  type="button"
                  className="challenge-action"
                  onClick={() => ws.setAuthOpen(true)}
                >
                  <ScanLine size={18} />
                  Sign in
                </button>
              ) : (
                <Link to="/attendance" className="challenge-action">
                  <ScanLine size={18} />
                  {activeSession ? "Continue" : todaySessions.length ? "View" : "Check in"}
                </Link>
              )}
            </div>
            <img
              className="challenge-art"
              src={runner.url}
              alt=""
              width={507}
              height={640}
              fetchPriority="high"
            />
          </section>

          <Panel>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold">This week</h2>
              {!guest && (
                <Pill kind={weekly >= goal ? "green" : "neutral"}>
                  {weekly} of {goal} visits
                </Pill>
              )}
            </div>
            <WeekRings days={week} label="Visits this week" />
            {guest && (
              <p className="muted small mt-3 text-center">
                Your visits appear here after you sign in.
              </p>
            )}
          </Panel>
        </div>

        <div className="home-column">
          <div className="section-head">
            <h2>Your league</h2>
            <Link to="/leagues">See all</Link>
          </div>
          {active ? (
            <ProgressCard
              title={active.name}
              value={hasProgress && required > 0 ? `${visits}/${required}` : "0"}
              unit="sessions"
              ratio={hasProgress && required > 0 ? visits / required : 0}
              tint="var(--primary)"
              icon={<Trophy size={21} />}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="muted small font-bold">
                  {leagueProgressLabel(active)}
                  {active.demo ? " · Demo" : ""}
                </span>
                <Link to="/leagues/$id" params={{ id: active.id }} className="text-link">
                  Details <ChevronRight size={16} />
                </Link>
              </div>
              <dl className="fact-grid">
                <div>
                  <dt>Commitment (simulated)</dt>
                  <dd>{rupees(active.deposit_paise)}</dd>
                </div>
                <div>
                  <dt>Pool estimate (simulated)</dt>
                  <dd>{rupees(active.deposit_paise * committed)}</dd>
                </div>
              </dl>
            </ProgressCard>
          ) : (
            <Panel>
              <Empty
                title="No active league yet"
                body="Join a challenge to see your schedule and reward progress here."
                action={
                  <Link to="/leagues" className="primary-link">
                    Find a league
                  </Link>
                }
              />
            </Panel>
          )}
          {!guest && (
            <ProgressCard
              title={scheduled ? "Streak" : "Weekly visits"}
              value={scheduled ? Number(progress["streak"] ?? 0) : `${weekly}/${goal}`}
              unit={scheduled ? "days" : "verified"}
              ratio={goal > 0 ? weekly / goal : 0}
              tint="var(--orange)"
              icon={<Flame size={21} />}
            >
              <p className="muted small">
                {scheduled ? `${weekly} of ${goal} visits this week · ` : ""}
                {rank ? `League rank #${rank} · ` : ""}
                {stats["verified"] ?? 0} verified all time
              </p>
            </ProgressCard>
          )}

          <div className="section-head">
            <h2>Open to join</h2>
            <Link to="/leagues">See all</Link>
          </div>
          <Panel>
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

          <Link to="/coach" className="panel art-card">
            <span>
              <span className="text-[19px] font-semibold">Ask your coach</span>
              <span className="muted small">English, తెలుగు, हिन्दी and 3 more</span>
            </span>
            <span>
              <img src={lifter.url} alt="" width={549} height={640} loading="lazy" />
            </span>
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
