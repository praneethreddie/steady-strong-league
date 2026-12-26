// Turns a member's own records into the facts the coach is allowed to quote.
// Week maths mirrors the league_scores database function: weeks run from the league start date.
const DAY = 86_400_000;
const time = (date: string) => Date.parse(date + "T00:00:00Z");
export const daysBetween = (from: string, to: string) => Math.round((time(to) - time(from)) / DAY);
export const addDays = (date: string, days: number) =>
  new Date(time(date) + days * DAY).toISOString().slice(0, 10);
const isoWeekday = (date: string) => new Date(time(date)).getUTCDay() || 7;
const round = (value: number) => Math.round(value * 10) / 10;
export const istDate = (timestamp: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(timestamp));

export type CoachLeague = {
  name: string;
  status: string;
  start_date: string;
  end_date: string;
  workouts_per_week: number;
  schedule_days: number[];
  min_minutes: number;
  deposit_paise: number;
  visitDates: string[];
  progress: { visits: number; required: number; score: number } | null;
};
export type CoachMeal = {
  log_date: string;
  meal: string;
  servings: number;
  food: {
    name: string;
    serving_label: string;
    protein: number;
    carbs: number;
    fat: number;
    calories: number;
  };
};
export type CoachSession = {
  status: string;
  started_at: string;
  ended_at: string | null;
};
type Macros = { protein: number; carbs: number; fat: number; calories: number };

export type CoachExercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  days: number[];
  notes: string;
  tutorial_url: string;
};
export type CoachCompletion = { exercise_id: string; workout_date: string };

export function buildWorkoutContext(
  today: string,
  exercises: CoachExercise[],
  completions: CoachCompletion[],
) {
  const weekday = new Date(today + "T00:00:00Z").getUTCDay();
  const from = addDays(today, -6);
  const known = new Map(exercises.map((e) => [e.id, e]));
  const recent = completions.filter(
    (c) => known.has(c.exercise_id) && c.workout_date >= from && c.workout_date <= today,
  );
  const checked = new Set(recent.filter((c) => c.workout_date === today).map((c) => c.exercise_id));
  const scheduled = exercises.filter((e) => e.days.includes(weekday));
  return {
    status: exercises.length ? "saved_plan" : "no_saved_plan",
    date: today,
    day_number_sunday_zero: weekday,
    scheduled_today: scheduled.length,
    completed_scheduled_today: scheduled.filter((e) => checked.has(e.id)).length,
    remaining_scheduled_today: scheduled.filter((e) => !checked.has(e.id)).length,
    no_exercises_scheduled_today: scheduled.length === 0,
    exercises: exercises.map(({ id, days, ...e }) => ({
      ...e,
      scheduled_days: days,
      scheduled_today: days.includes(weekday),
      checked_complete_today: checked.has(id),
    })),
    completion_log_last_7_days: [...new Set(recent.map((c) => c.workout_date))]
      .sort()
      .reverse()
      .map((date) => ({
        date,
        exercises: [
          ...new Set(recent.filter((c) => c.workout_date === date).map((c) => c.exercise_id)),
        ].map((id) => known.get(id)!.name),
      })),
    meaning:
      "Self-reported checklist marks, not measured reps, verified attendance or league points. Missing marks do not prove inactivity. History covers exercises still in the current plan; sets/reps are current targets, not historical measurements.",
  };
}

export function leagueTiming(today: string, league: { start_date: string; end_date: string }) {
  const total_days = daysBetween(league.start_date, league.end_date) + 1;
  if (today < league.start_date)
    return {
      phase: "not_started" as const,
      total_days,
      starts_in_days: daysBetween(today, league.start_date),
      days_left_including_today: total_days,
    };
  return {
    phase: today > league.end_date ? ("ended" as const) : ("running" as const),
    total_days,
    starts_in_days: 0,
    days_left_including_today: Math.max(0, daysBetween(today, league.end_date) + 1),
  };
}

function thisWeek(today: string, league: CoachLeague) {
  if (today < league.start_date || today > league.end_date) return null;
  const start = addDays(
    league.start_date,
    Math.floor(daysBetween(league.start_date, today) / 7) * 7,
  );
  const last = addDays(start, 6);
  const end = last < league.end_date ? last : league.end_date;
  const days = Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => addDays(start, i));
  const fixed = league.schedule_days.length > 0;
  const slots = fixed ? days.filter((d) => league.schedule_days.includes(isoWeekday(d))) : days;
  const required = fixed ? slots.length : Math.min(slots.length, league.workouts_per_week);
  const attended = new Set(league.visitDates.filter((d) => slots.includes(d)));
  const done = Math.min(required, attended.size);
  return {
    from: start,
    to: end,
    required,
    done,
    remaining: required - done,
    days_left_including_today: daysBetween(today, end) + 1,
    attended_today: attended.has(today),
    ...(fixed
      ? { scheduled_dates_still_open: slots.filter((d) => d >= today && !attended.has(d)) }
      : {}),
  };
}

function totals(meals: CoachMeal[]): Macros {
  const sum = (key: keyof Macros) => round(meals.reduce((n, m) => n + m.food[key] * m.servings, 0));
  return {
    protein: sum("protein"),
    carbs: sum("carbs"),
    fat: sum("fat"),
    calories: sum("calories"),
  };
}

export function buildCoachContext(records: {
  today: string;
  profile: Record<string, unknown> | null;
  wallet: { balance_paise: number; locked_paise: number; rewards_paise: number };
  goals: (Macros & { enabled: boolean }) | null;
  leagues: CoachLeague[];
  meals: CoachMeal[];
  sessions: CoachSession[];
  workoutPlan?: { exercises: CoachExercise[]; completions: CoachCompletion[] };
}) {
  const { today, goals } = records;
  const from = addDays(today, -6);
  const recent = records.meals.filter((m) => m.log_date >= from && m.log_date <= today);
  const dates = [...new Set(recent.map((m) => m.log_date))].sort().reverse();
  const eatenToday = totals(recent.filter((m) => m.log_date === today));
  return {
    today,
    yesterday: addDays(today, -1),
    tomorrow: addDays(today, 1),
    profile: records.profile,
    personal_workout_plan: records.workoutPlan
      ? buildWorkoutContext(today, records.workoutPlan.exercises, records.workoutPlan.completions)
      : { status: "unavailable" },
    simulated_wallet_rupees: {
      available: records.wallet.balance_paise / 100,
      locked_in_leagues: records.wallet.locked_paise / 100,
      rewards_won: records.wallet.rewards_paise / 100,
    },
    leagues_joined: records.leagues.length
      ? records.leagues.map((l) => ({
          name: l.name,
          status: l.status,
          start_date: l.start_date,
          end_date: l.end_date,
          ...leagueTiming(today, l),
          workouts_per_week: l.workouts_per_week,
          minimum_minutes_per_visit: l.min_minutes,
          simulated_commitment_rupees: l.deposit_paise / 100,
          this_week: thisWeek(today, l),
          whole_league: l.progress,
        }))
      : "None. The member has not joined a league, so there are no league days or workouts to count.",
    food_today: {
      eaten: eatenToday,
      goal_remaining: goals?.enabled
        ? {
            protein: round(Math.max(0, goals.protein - eatenToday.protein)),
            calories: round(Math.max(0, goals.calories - eatenToday.calories)),
          }
        : null,
    },
    daily_goals: goals?.enabled
      ? { protein: goals.protein, carbs: goals.carbs, fat: goals.fat, calories: goals.calories }
      : "not set",
    food_log_last_7_days: dates.map((date) => {
      const meals = recent.filter((m) => m.log_date === date);
      return {
        date,
        totals: totals(meals),
        items: meals.map((m) => ({
          meal: m.meal,
          food: m.food.name,
          servings: m.servings,
          serving: m.food.serving_label,
          ...totals([m]),
        })),
      };
    }),
    gym_visits_recent: records.sessions.map((s) => ({
      date: istDate(s.started_at),
      status: s.status,
      minutes: s.ended_at
        ? Math.round((Date.parse(s.ended_at) - Date.parse(s.started_at)) / 60_000)
        : null,
    })),
  };
}
