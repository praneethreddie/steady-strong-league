CREATE TABLE public.workout_exercises (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
 sets integer NOT NULL CHECK (sets BETWEEN 1 AND 20),
 reps text NOT NULL CHECK (char_length(reps) BETWEEN 1 AND 50),
 days integer[] NOT NULL DEFAULT '{1,3,5}' CHECK (cardinality(days) BETWEEN 1 AND 7 AND days <@ ARRAY[0,1,2,3,4,5,6]),
 tutorial_url text NOT NULL DEFAULT '',
 notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (id,user_id)
);
CREATE INDEX workout_exercises_owner_idx ON public.workout_exercises(user_id,created_at,id);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.workout_exercises TO authenticated;
GRANT ALL ON public.workout_exercises TO service_role;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY workout_exercises_own ON public.workout_exercises FOR ALL TO authenticated USING (user_id=(SELECT auth.uid())) WITH CHECK (user_id=(SELECT auth.uid()));
CREATE TABLE public.workout_completions (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 exercise_id uuid NOT NULL,
 workout_date date NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id,exercise_id,workout_date),
 FOREIGN KEY (exercise_id,user_id) REFERENCES public.workout_exercises(id,user_id) ON DELETE CASCADE
);
CREATE INDEX workout_completions_exercise_idx ON public.workout_completions(exercise_id,user_id);
GRANT SELECT,INSERT,DELETE ON public.workout_completions TO authenticated;
GRANT ALL ON public.workout_completions TO service_role;
ALTER TABLE public.workout_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY workout_completions_read ON public.workout_completions FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()));
CREATE POLICY workout_completions_insert ON public.workout_completions FOR INSERT TO authenticated WITH CHECK (user_id=(SELECT auth.uid()));
CREATE POLICY workout_completions_delete ON public.workout_completions FOR DELETE TO authenticated USING (user_id=(SELECT auth.uid()));