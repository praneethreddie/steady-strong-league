import { describe, expect, it } from "vitest";
import { buildCoachContext } from "@/lib/coach-context";

const eggs = {
  name: "Boiled eggs",
  serving_label: "2 eggs",
  protein: 12,
  carbs: 1,
  fat: 10,
  calories: 140,
};
const context = buildCoachContext({
  today: "2026-12-25",
  profile: null,
  wallet: { balance_paise: 200000, locked_paise: 50000, rewards_paise: 0 },
  goals: null,
  leagues: [
    {
      name: "Club",
      status: "active",
      start_date: "2026-12-20",
      end_date: "2027-01-18",
      workouts_per_week: 4,
      schedule_days: [],
      min_minutes: 30,
      deposit_paise: 50000,
      visitDates: ["2026-12-21", "2026-12-23"],
      progress: null,
    },
  ],
  meals: [
    { log_date: "2026-12-25", meal: "Breakfast", servings: 2, food: eggs },
    { log_date: "2026-12-24", meal: "Dinner", servings: 1, food: eggs },
  ],
  sessions: [],
});

const league = Array.isArray(context.leagues_joined) ? context.leagues_joined[0] : undefined;

describe("coach knows the member's past data", () => {
  it("provides explicit calendar dates for relative-day questions", () => {
    expect(context.today).toBe("2026-12-25");
    expect(context.yesterday).toBe("2026-12-24");
    expect(context.tomorrow).toBe("2026-12-26");
  });
  it("counts how many days and workouts are left", () => {
    expect(league?.days_left_including_today).toBe(25);
    expect(league?.this_week).toMatchObject({
      done: 2,
      remaining: 2,
      days_left_including_today: 2,
    });
  });

  it("knows the food taken today and on earlier days", () => {
    expect(context.food_today.eaten.protein).toBe(24);
    expect(context.food_log_last_7_days.map((d) => [d.date, d.totals.protein])).toEqual([
      ["2026-12-25", 24],
      ["2026-12-24", 12],
    ]);
  });
});
