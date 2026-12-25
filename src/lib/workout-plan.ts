import { z } from "zod";

export const tutorialUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        ["www.youtube.com", "youtube.com", "youtu.be", "www.nhs.uk"].includes(url.hostname)
      );
    } catch {
      return false;
    }
  }, "Use an HTTPS YouTube or NHS tutorial link.");
export const workoutExerciseSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(100),
  sets: z.number().int().min(1).max(20),
  reps: z.string().trim().min(1).max(50),
  days: z
    .array(z.number().int().min(0).max(6))
    .min(1)
    .max(7)
    .transform((days) => [...new Set(days)].sort()),
  tutorial_url: tutorialUrl,
  notes: z.string().trim().max(500),
});
export const workoutDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const exerciseIdeas = [
  {
    name: "Wall press-up",
    sets: 1,
    reps: "5 slow reps",
    tutorial_url: "https://www.youtube.com/watch?v=94OadxOIWgc&t=54s",
    notes: "Hands shoulder-width apart. Move slowly and stay comfortable.",
  },
  {
    name: "Sit-to-stand",
    sets: 1,
    reps: "5 slow reps",
    tutorial_url: "https://www.youtube.com/watch?v=94OadxOIWgc&t=133s",
    notes: "Use a stable chair without wheels; stand and sit slowly.",
  },
  {
    name: "Glute bridge",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url: "https://www.youtube.com/watch?v=94OadxOIWgc&t=16s",
    notes: "Keep the movement controlled; do not push through pain.",
  },
];
