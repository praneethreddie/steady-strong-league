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
        (["www.youtube.com", "youtube.com", "youtu.be", "www.nhs.uk"].includes(url.hostname) ||
          (url.hostname === "cdn.jsdelivr.net" &&
            /^\/gh\/namnq\/workout-free-videos@v2\.2\.0\/media\/video\/[a-z0-9-]+\.mp4$/.test(
              url.pathname,
            ) &&
            !url.search &&
            !url.hash))
      );
    } catch {
      return false;
    }
  }, "Use an HTTPS YouTube, NHS or supported workout video link.");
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
// Tutorial catalogue supplied by the FitStake owner. Targets are editable examples.
export const exerciseIdeas = [
  {
    name: "Push-Up",
    equipment: "Bodyweight",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/push-up.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Bodyweight Squat",
    equipment: "Bodyweight",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url: "https://www.youtube.com/watch?v=Ul2idJKmpAc",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Forward Lunge",
    equipment: "Bodyweight",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url: "https://www.youtube.com/watch?v=M6DZ0Dca17w",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Plank",
    equipment: "Bodyweight",
    sets: 1,
    reps: "15 seconds",
    tutorial_url: "https://www.youtube.com/watch?v=mwlp75MS6Rg",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Sit-Up",
    equipment: "Bodyweight",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/sit-up.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Lying Leg Raise",
    equipment: "Bodyweight",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/lying-floor-leg-raise.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Glute Bridge",
    equipment: "Bodyweight",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/bodyweight-glute-bridge.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Pull-Up",
    equipment: "Pull-Up Bar",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/wide-grip-pull-up.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Chin-Up",
    equipment: "Pull-Up Bar",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/chin-up.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Bench Press",
    equipment: "Dumbbells and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/dumbbell-bench-press.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Incline Dumbbell Press",
    equipment: "Dumbbells and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/incline-dumbbell-bench-press.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Fly",
    equipment: "Dumbbells and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/dumbbell-flys.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Bicep Curl",
    equipment: "Dumbbells",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/alternating-standing-dumbbell-curl.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Hammer Curl",
    equipment: "Dumbbells",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/standing-hammer-curl.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Concentration Curl",
    equipment: "Dumbbell and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/concentration-curl.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Overhead Dumbbell Tricep Extension",
    equipment: "Dumbbell and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/two-arm-dumbbell-extension.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Lateral Raise",
    equipment: "Dumbbells",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/dumbbell-lateral-raise.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Front Raise",
    equipment: "Dumbbells",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/dumbbell-front-raise.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Shoulder Press",
    equipment: "Dumbbells and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/seated-dumbbell-press.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Single-Arm Dumbbell Row",
    equipment: "Dumbbell and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/tripod-dumbbell-row.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Goblet Squat",
    equipment: "Dumbbell",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/dumbbell-goblet-squat.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Dumbbell Romanian Deadlift",
    equipment: "Dumbbells",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/dumbbell-romanian-deadlift.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Bulgarian Split Squat",
    equipment: "Dumbbells and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/bulgarian-split-squat.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Bench Press",
    equipment: "Barbell and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/barbell-bench-press.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Back Squat",
    equipment: "Barbell",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/barbell-back-squat.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Deadlift",
    equipment: "Barbell",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/deadlifts.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Bent-Over Row",
    equipment: "Barbell",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/bent-over-row.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Bicep Curl",
    equipment: "Barbell",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/standing-barbell-curl.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Overhead Press",
    equipment: "Barbell",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/military-press.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Barbell Hip Thrust",
    equipment: "Barbell and Bench",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/barbell-hip-thrust.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Leg Press",
    equipment: "Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/leg-press.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Leg Extension",
    equipment: "Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/leg-extension.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Seated Leg Curl",
    equipment: "Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/seated-leg-curl.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Pec Deck Fly",
    equipment: "Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/pec-dec.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Lat Pulldown",
    equipment: "Cable Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/lat-pull-down.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Seated Cable Row",
    equipment: "Cable Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/seated-cable-row.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Cable Tricep Pushdown",
    equipment: "Cable Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/cable-tricep-extension-with-v-bar.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Cable Crossover",
    equipment: "Cable Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/cable-crossovers-bent-over.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Cable Face Pull",
    equipment: "Cable Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/cable-face-pull.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
  {
    name: "Rowing Machine",
    equipment: "Cardio Machine",
    sets: 1,
    reps: "5 comfortable reps",
    tutorial_url:
      "https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.2.0/media/video/concept-2-rowing-machine.mp4",
    notes: "Keep the movement controlled; stop if you feel pain.",
  },
];
