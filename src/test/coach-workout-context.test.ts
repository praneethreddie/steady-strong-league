import { describe, expect, it } from "vitest";
import { buildWorkoutContext, type CoachExercise } from "@/lib/coach-context";

const exercises: CoachExercise[] = [
  {
    id: "squat",
    name: "Bodyweight Squat",
    sets: 2,
    reps: "8 reps",
    days: [6],
    notes: "Move comfortably",
    tutorial_url: "https://www.youtube.com/watch?v=Ul2idJKmpAc",
  },
  { id: "push", name: "Push-Up", sets: 1, reps: "5 reps", days: [6], notes: "", tutorial_url: "" },
  {
    id: "plank",
    name: "Plank",
    sets: 1,
    reps: "15 seconds",
    days: [1],
    notes: "",
    tutorial_url: "",
  },
];

describe("Ringo personal workout records", () => {
  it("counts today's scheduled checks separately from unscheduled exercises", () => {
    const records = buildWorkoutContext("2026-12-26", exercises, [
      { exercise_id: "squat", workout_date: "2026-12-26" },
      { exercise_id: "squat", workout_date: "2026-12-26" },
      { exercise_id: "plank", workout_date: "2026-12-26" },
    ]);
    expect(records).toMatchObject({
      scheduled_today: 2,
      completed_scheduled_today: 1,
      remaining_scheduled_today: 1,
    });
    expect(records.exercises[1]).toMatchObject({ name: "Push-Up", checked_complete_today: false });
    expect(records.exercises[2]).toMatchObject({
      scheduled_today: false,
      checked_complete_today: true,
    });
  });
  it("keeps a rest day separate from a missing plan", () => {
    expect(buildWorkoutContext("2026-12-27", exercises, [])).toMatchObject({
      status: "saved_plan",
      no_exercises_scheduled_today: true,
      remaining_scheduled_today: 0,
    });
    expect(buildWorkoutContext("2026-12-27", [], [])).toMatchObject({
      status: "no_saved_plan",
      exercises: [],
      completion_log_last_7_days: [],
    });
  });
  it("uses only recent checks of existing exercises, excluding future and deleted records", () => {
    const records = buildWorkoutContext("2026-12-26", exercises, [
      { exercise_id: "squat", workout_date: "2026-12-20" },
      { exercise_id: "push", workout_date: "2026-12-25" },
      { exercise_id: "push", workout_date: "2026-12-19" },
      { exercise_id: "squat", workout_date: "2026-12-27" },
      { exercise_id: "deleted", workout_date: "2026-12-26" },
    ]);
    expect(records.completion_log_last_7_days).toEqual([
      { date: "2026-12-25", exercises: ["Push-Up"] },
      { date: "2026-12-20", exercises: ["Bodyweight Squat"] },
    ]);
    expect(records.completed_scheduled_today).toBe(0);
  });
  it("labels targets and checks without measured reps or league eligibility", () => {
    const records = buildWorkoutContext("2026-12-26", exercises, []);
    expect(records.exercises[0]).toMatchObject({
      sets: 2,
      reps: "8 reps",
      scheduled_days: [6],
      checked_complete_today: false,
    });
    expect(records.meaning).toContain("not measured reps, verified attendance or league points");
    expect(records.meaning).toContain("Missing marks do not prove inactivity");
  });
});
