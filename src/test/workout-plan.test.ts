import { describe, expect, it } from "vitest";
import { exerciseIdeas, workoutExerciseSchema, tutorialUrl } from "@/lib/workout-plan";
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
  it("accepts every supplied tutorial when added to a personal plan", () => {
    expect(exerciseIdeas).toHaveLength(40);
    for (const idea of exerciseIdeas) {
      expect(workoutExerciseSchema.safeParse({ ...idea, days: [1] }).success).toBe(true);
    }
  });
  it("limits direct videos to the supplied workout collection", () => {
    for (const url of [
      "https://cdn.jsdelivr.net/gh/other/repo@v2.2.0/media/video/push-up.mp4",
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/push-up.html",
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/push-up.mp4?redirect=evil",
      "https://cdn.jsdelivr.net.evil.test/gh/namnq/workout-free-videos@v2.2.0/media/video/push-up.mp4",
    ])
      expect(tutorialUrl.safeParse(url).success).toBe(false);
  });
});
