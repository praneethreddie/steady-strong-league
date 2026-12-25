import { describe, expect, it } from "vitest";
import { workoutExerciseSchema, tutorialUrl } from "@/lib/workout-plan";
describe("personal workout plan", () => {
  it("normalizes days and preserves rest days", () => {
    expect(
      workoutExerciseSchema.parse({
        name: "Squat",
        sets: 2,
        reps: "5 reps",
        days: [5, 1, 1, 3],
        tutorial_url: "",
        notes: "",
      }).days,
    ).toEqual([1, 3, 5]);
  });
  it("rejects unsafe or unrelated tutorial URLs", () => {
    for (const url of [
      "javascript:alert(1)",
      "https://evil.test/video",
      "https://youtube.com.evil.test/",
      "http://youtube.com/watch",
      "https://user:pass@youtube.com/watch",
    ])
      expect(tutorialUrl.safeParse(url).success).toBe(false);
    expect(tutorialUrl.safeParse("https://www.youtube.com/watch?v=94OadxOIWgc&t=54s").success).toBe(
      true,
    );
  });
  it("requires at least one scheduled day and a sensible positive set count", () => {
    const row = { name: "Squat", sets: 1, reps: "5 reps", days: [1], tutorial_url: "", notes: "" };
    expect(workoutExerciseSchema.safeParse({ ...row, days: [] }).success).toBe(false);
    expect(workoutExerciseSchema.safeParse({ ...row, sets: 0 }).success).toBe(false);
  });
});
