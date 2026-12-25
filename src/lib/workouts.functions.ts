import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { workoutExerciseSchema } from "./workout-plan";
import { today } from "./fitness";

export const getWorkoutPlan = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [exercises, completions] = await Promise.all([
      db
        .from("workout_exercises")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at")
        .order("id")
        .limit(100),
      db
        .from("workout_completions")
        .select("exercise_id,workout_date")
        .eq("user_id", context.userId)
        .eq("workout_date", today()),
    ]);
    if (exercises.error || completions.error)
      throw new Error("Your workout plan could not be loaded.");
    return { exercises: exercises.data, completions: completions.data, date: today() };
  });

export const saveWorkoutExercise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => workoutExerciseSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { id, ...exercise } = data;
    const row = { ...exercise, user_id: context.userId };
    const result = id
      ? await context.supabase
          .from("workout_exercises")
          .update(row)
          .eq("id", id)
          .eq("user_id", context.userId)
          .select("id")
          .single()
      : await context.supabase.from("workout_exercises").insert(row).select("id").single();
    if (result.error) throw new Error("Your exercise could not be saved.");
    return result.data;
  });

export const changeWorkoutExercise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ id: z.string().uuid(), action: z.enum(["complete", "undo", "delete"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const result =
      data.action === "delete"
        ? await db
            .from("workout_exercises")
            .delete()
            .eq("id", data.id)
            .eq("user_id", context.userId)
        : data.action === "complete"
          ? await db
              .from("workout_completions")
              .upsert(
                { user_id: context.userId, exercise_id: data.id, workout_date: today() },
                { onConflict: "user_id,exercise_id,workout_date", ignoreDuplicates: true },
              )
          : await db
              .from("workout_completions")
              .delete()
              .eq("user_id", context.userId)
              .eq("exercise_id", data.id)
              .eq("workout_date", today());
    if (result.error) throw new Error("Your workout could not be updated.");
    return { ok: true };
  });
