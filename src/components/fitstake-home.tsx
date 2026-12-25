import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Dumbbell,
  Flame,
  MapPin,
  Plus,
  ShieldCheck,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, Ring, SectionTitle, Empty } from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { rupees, today, scheduleStreak } from "@/lib/fitness";
import training from "@/assets/training.asset.json";
export function HomePage() {
  const ws = useFitStake();
  const demo = !ws.user;
  const data = ws.data;
  const profile = data?.profile;
  const stats = (data?.stats ?? {}) as Record<string, number>;
  const progress = (data?.progress ?? {}) as Record<string, number>;
  const active = data?.leagues.find(
    (l) =>
      data.members.some(
        (m) => m.league_id === l.id && m.user_id === ws.user?.id && m.status === "joined",
      ) && !["completed", "cancelled"].includes(l.status),
  );
  const league = demo
    ? ws.publicData.leagues.find((l) => l.name === "The 30-Day Consistency Club")
    : active;
  const weekly = demo ? 3 : (stats["weekly_verified"] ?? 0);
  const goal = demo ? 4 : (active?.workouts_per_week ?? profile?.frequency ?? 3);
  const verified = demo ? 12 : (stats["verified"] ?? 0);
  const activeSession = data?.sessions.find(
    (s) => s.user_id === ws.user?.id && s.status === "active",
  );
  const weekday = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" })
      .format(new Date())
      .replace("Mon", "1")
      .replace("Tue", "2")
      .replace("Wed", "3")
      .replace("Thu", "4")
      .replace("Fri", "5")
      .replace("Sat", "6")
      .replace("Sun", "7"),
  );
  const rest = active?.schedule_days.length ? !active.schedule_days.includes(weekday) : false;
  const streak = demo ? 6 : (progress["streak"] ?? 0);
  const protein = demo ? 82 : (stats["protein"] ?? 0);
  const calories = demo ? 1460 : (stats["calories"] ?? 0);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="status-dot" /> ONE DAY STRONGER
          </div>
          <h1>
            Let’s show up, {demo ? "Alex" : (profile?.display_name ?? "Athlete")}{" "}
            <Dumbbell className="greeting-spark" aria-hidden="true" />
          </h1>
          <p>A little consistency today. A stronger you tomorrow.</p>
        </div>
        <div className="date-chip">
          <CalendarDays size={15} />
          {new Intl.DateTimeFormat("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }).format(new Date())}
        </div>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-main">
          <section className="workout-banner">
            <div className="workout-copy">
              <Pill>
                <span className="status-dot" />
                {activeSession
                  ? "SESSION IN PROGRESS"
                  : rest
                    ? "PLANNED REST DAY"
                    : "TODAY’S COMMITMENT"}
              </Pill>
              <h2>
                {rest ? "Recovery is part of the plan." : "Your only competition?"}
                {!rest && (
                  <>
                    <br />
                    <span>Yesterday’s you.</span>
                  </>
                )}
              </h2>
              <p>
                {rest
                  ? "Rest up. Your streak is safe on planned rest days."
                  : active
                    ? "Your league is ready. Make today count."
                    : "Build a routine that’s worth showing up for."}
              </p>
              <div className="workout-details">
                <span>
                  <Dumbbell size={15} />
                  {active?.min_minutes ?? 30} min session
                </span>
                <span>
                  <MapPin size={15} />
                  {demo
                    ? "Your local gym"
                    : (data?.gyms.find((g) => g.id === profile?.gym_id)?.name ?? "Choose your gym")}
                </span>
              </div>
              <Link to="/attendance" className="primary-link">
                <ShieldCheck size={16} />
                {activeSession ? "Continue session" : "Check in at gym"}
                <ArrowUpRight size={17} />
              </Link>
              <small>Entry + exit photo. Location verified. Your effort counts.</small>
            </div>
            <img
              src={training.url}
              alt="Athlete preparing for a dumbbell workout in a dark gym"
              fetchPriority="high"
            />
            <div className="workout-photo-shade" />
            <span className="photo-label">
              <Zap size={12} /> SHOW UP. LEVEL UP.
            </span>
          </section>
          <div className="stat-grid">
            <Panel>
              <span className="stat-icon">
                <ShieldCheck size={17} />
              </span>
              <p>Verified visits</p>
              <strong>
                {verified}
                <small>visits</small>
              </strong>
              <span className="stat-foot">
                <span className="status-dot" />
                {demo ? "Building momentum" : "Photo + GPS verified"}
              </span>
            </Panel>
            <Panel>
              <span className="stat-icon warm">
                <Flame size={17} />
              </span>
              <p>{active?.schedule_days.length || demo ? "Current streak" : "Weekly attendance"}</p>
              <strong>
                {active?.schedule_days.length || demo ? streak : weekly}
                <small>{active?.schedule_days.length || demo ? "days" : "visits"}</small>
              </strong>
              <span className="stat-foot">
                {demo ? "Your best is 8 days" : "Rest days are part of the plan"}
              </span>
            </Panel>
            <Panel>
              <span className="stat-icon purple">
                <Trophy size={17} />
              </span>
              <p>League status</p>
              <strong>
                {demo ? "#2" : active ? (progress["rank"] ? "#" + progress["rank"] : "IN") : "—"}
                <small>{demo ? "of 16" : active ? "committed" : "not joined"}</small>
              </strong>
              <span className="stat-foot">
                {demo
                  ? "Keep the momentum going"
                  : active
                    ? "Consistency beats intensity"
                    : "Find your people"}
              </span>
            </Panel>
          </div>
          <Panel className="weekly-panel">
            <SectionTitle
              title="Your week, one workout at a time"
              action={<span className="muted text-xs">MON — SUN</span>}
            />
            <div className="week-content">
              <div className="week-days">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => {
                  const daynum = i + 1;
                  const date = new Date(today() + "T00:00:00Z");
                  date.setUTCDate(date.getUTCDate() - weekday + daynum);
                  const dayDate = date.toISOString().slice(0, 10);
                  const done = demo
                    ? [0, 1, 3].includes(i)
                    : !!data?.sessions.some(
                        (s) =>
                          s.user_id === ws.user?.id &&
                          s.status === "verified" &&
                          new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
                            new Date(s.started_at),
                          ) === dayDate,
                      );
                  const planned = demo
                    ? [1, 2, 4, 5].includes(daynum)
                    : active?.schedule_days.includes(daynum);
                  return (
                    <div
                      key={day}
                      className={`day ${done ? "done" : ""} ${daynum === weekday ? "today" : ""}`}
                    >
                      <span>{day}</span>
                      <div>
                        {done ? (
                          <Check size={21} />
                        ) : planned ? (
                          <Dumbbell size={17} />
                        ) : (
                          <span className="rest-dot" />
                        )}
                      </div>
                      <small>{done ? "Done" : planned ? "Workout" : "Rest"}</small>
                    </div>
                  );
                })}
              </div>
              <div className="week-goal">
                <strong>
                  {weekly}
                  <span> / {goal}</span>
                </strong>
                <small>weekly goal</small>
                <div className="thin-progress">
                  <span style={{ width: `${Math.min(100, (weekly / goal) * 100)}%` }} />
                </div>
              </div>
            </div>
            <div className="week-caption">
              <span className="status-dot" />
              {demo
                ? "One more workout to hit your weekly goal. You’ve got this."
                : active
                  ? "Only agreed workouts count toward your league. Extra visits never inflate your score."
                  : "Join a league to see your agreed workout schedule here."}
            </div>
          </Panel>
          <Panel className="active-league">
            <SectionTitle
              title="Your active league"
              action={
                <Link to="/leagues" className="text-link">
                  View leagues <ArrowUpRight size={15} />
                </Link>
              }
            />
            {league ? (
              <>
                <div className="league-summary">
                  <div className="league-emblem">
                    <Trophy size={27} />
                  </div>
                  <div>
                    <div className="flex gap-2 items-center">
                      <Pill kind="neutral">
                        {demo ? "DEMO LEAGUE" : league.status.toUpperCase()}
                      </Pill>
                      <span className="muted text-xs">
                        {league.workouts_per_week} workouts / week
                      </span>
                    </div>
                    <h3>{league.name}</h3>
                    <p>
                      {league.start_date} — {league.end_date}
                    </p>
                  </div>
                  <Ring
                    value={demo ? 12 : Number(progress["visits"] ?? 0)}
                    total={demo ? 16 : Number(progress["required"] ?? goal)}
                    size={82}
                  />
                </div>
                <div className="league-money">
                  <div>
                    <small>Your commitment</small>
                    <strong>
                      {rupees(league.deposit_paise)}
                      <span>SIMULATED</span>
                    </strong>
                  </div>
                  <div>
                    <small>{demo ? "Illustrative reward pool" : "Potential reward pool"}</small>
                    <strong className="text-primary">
                      {rupees(
                        demo
                          ? 800000
                          : league.deposit_paise *
                              (data?.members.filter(
                                (m) => m.league_id === league.id && m.status === "joined",
                              ).length ?? 0),
                      )}
                      <span>ESTIMATE</span>
                    </strong>
                  </div>
                  <Link to="/leagues/$id" params={{ id: league.id }} className="text-link">
                    League details <ArrowRight size={17} />
                  </Link>
                </div>
              </>
            ) : (
              <Empty
                title="Your next chapter starts with a league"
                body="Choose a challenge, make a simulated commitment, and build a habit together."
                action={
                  <Link to="/leagues" className="primary-link">
                    Find a league <ArrowUpRight size={16} />
                  </Link>
                }
              />
            )}
          </Panel>
          <div className="discover-header">
            <SectionTitle
              title="A fresh challenge awaits"
              caption="Find your people. Make a commitment."
              action={
                <Link to="/leagues" className="text-link">
                  Explore all <ArrowUpRight size={15} />
                </Link>
              }
            />
          </div>
          <div className="challenge-mini-grid">
            {ws.publicData.leagues
              .filter((l) => l.id !== league?.id)
              .slice(0, 2)
              .map((l, i) => (
                <Link to="/leagues/$id" params={{ id: l.id }} className="mini-challenge" key={l.id}>
                  <span className={`mini-icon ${i ? "purple" : ""}`}>
                    {i ? <Flame size={22} /> : <Zap size={22} />}
                  </span>
                  <Pill kind="neutral">{l.demo ? "DEMO" : "OPEN LEAGUE"}</Pill>
                  <h3>{l.name}</h3>
                  <p>
                    {l.workouts_per_week} workouts / week · {rupees(l.deposit_paise)} simulated
                  </p>
                  <ArrowUpRight className="mini-arrow" size={20} />
                </Link>
              ))}
          </div>
        </div>
        <div className="dashboard-aside">
          <Panel className="consistency-card">
            <SectionTitle title="Consistency looks good on you" />
            <Ring value={weekly} total={goal} size={166} label="workouts this week" />
            <div className="consistency-message">
              <Flame size={17} />
              <span>
                {weekly >= goal ? "Weekly goal reached. Well done!" : "Small steps. Strong habits."}
              </span>
            </div>
            <p>
              It’s not about going harder.
              <br />
              It’s about coming back.
            </p>
          </Panel>
          <Panel className="nutrition-preview">
            <SectionTitle
              title="Fuel your progress"
              action={
                <Link to="/nutrition" aria-label="View nutrition" className="round-link">
                  <ArrowUpRight size={18} />
                </Link>
              }
            />
            <div className="calorie-label">
              <span>Calories today</span>
              <strong>
                {calories.toLocaleString()}
                <small> kcal</small>
              </strong>
            </div>
            <div className="thin-progress">
              <span style={{ width: `${Math.min(100, (calories / 2200) * 100)}%` }} />
            </div>
            <div className="macro-row">
              <span>
                Protein{" "}
                <strong>
                  {Math.round(protein)}
                  <small> g</small>
                </strong>
                <i className="macro-dot protein" />
              </span>
              <span>
                Carbs{" "}
                <strong>
                  {demo ? 178 : Math.round(stats["carbs"] ?? 0)}
                  <small> g</small>
                </strong>
                <i className="macro-dot carbs" />
              </span>
              <span>
                Fat{" "}
                <strong>
                  {demo ? 48 : Math.round(stats["fat"] ?? 0)}
                  <small> g</small>
                </strong>
                <i className="macro-dot fat" />
              </span>
            </div>
            <Link to="/nutrition" className="outline-link">
              <Plus size={16} />
              Log a meal
            </Link>
            <small className="nutrition-foot">A little fuel for your next big win.</small>
          </Panel>
          <section className="coach-preview">
            <span className="coach-icon">
              <Dumbbell size={23} />
            </span>
            <Pill kind="neutral">YOUR PERSONAL CHEERLEADER</Pill>
            <h3>
              A coach that speaks
              <br />
              your language.
            </h3>
            <p>
              Your goals. Your progress.
              <br />
              Support that meets you where you are.
            </p>
            <Link to="/coach">
              Let’s talk <ArrowUpRight size={17} />
            </Link>
            <div className="coach-languages">
              English <span>తెలుగు</span> हिन्दी <span>+3</span>
            </div>
          </section>
          <div className="daily-thought">
            <span>THE DAILY REMINDER</span>
            <p>
              “You don’t have to be perfect.
              <br />
              You just have to show up.”
            </p>
            <span className="thought-line" />
          </div>
        </div>
      </div>
    </>
  );
}
