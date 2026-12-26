import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Camera, ExternalLink, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Panel, PageHeading, Sticker } from "./fitstake-ui";
import { stickers, tutorialStickers } from "@/lib/stickers";
import {
  getWorkoutPlan,
  saveWorkoutExercise,
  changeWorkoutExercise,
} from "@/lib/workouts.functions";
import { exerciseIdeas, workoutDays, workoutExerciseSchema } from "@/lib/workout-plan";

const blank = () => ({
  name: "",
  sets: 1,
  reps: "5 reps",
  days: [1, 3, 5],
  tutorial_url: "",
  notes: "",
});
type Draft = ReturnType<typeof blank> & { id?: string };
export function WorkoutPlanPage() {
  const ws = useFitStake();
  const client = useQueryClient();
  const get = useServerFn(getWorkoutPlan);
  const save = useServerFn(saveWorkoutExercise);
  const change = useServerFn(changeWorkoutExercise);
  const plan = useQuery({
    queryKey: ["workout-plan", ws.user?.id],
    queryFn: () => get(),
    enabled: !!ws.user,
  });
  const [open, setOpen] = useState(false);
  const [showAllTutorials, setShowAllTutorials] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank);
  const refresh = () => client.invalidateQueries({ queryKey: ["workout-plan"] });
  const saving = useMutation({
    mutationFn: (exercise: Draft) => save({ data: workoutExerciseSchema.parse(exercise) }),
    onSuccess: async () => {
      await refresh();
      setOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });
  const changing = useMutation({
    mutationFn: (data: { id: string; action: "complete" | "undo" | "delete" }) => change({ data }),
    onSuccess: async () => {
      await refresh();
      toast.success("Workout updated");
    },
    onError: (e) => toast.error(e.message),
  });
  const date = plan.data?.date;
  const weekday = date ? new Date(date + "T00:00:00Z").getUTCDay() : -1;
  const exercises = plan.data?.exercises ?? [];
  const completed = new Set(plan.data?.completions.map((c) => c.exercise_id));
  const scheduled = exercises.filter((e) => e.days.includes(weekday));
  const add = (idea?: (typeof exerciseIdeas)[number]) => {
    if (!ws.requireAccount()) return;
    setDraft(
      idea
        ? {
            ...blank(),
            name: idea.name,
            sets: idea.sets,
            reps: idea.reps,
            tutorial_url: idea.tutorial_url,
            notes: idea.notes,
          }
        : blank(),
    );
    setOpen(true);
  };
  return (
    <div className="space-y-5">
      <PageHeading
        title="Workout plan"
        sub="Make it yours. Move comfortably. Rest when you need to."
      />
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Today’s checklist</h2>
            <p className="text-sm text-muted-foreground">
              {scheduled.filter((e) => completed.has(e.id)).length} of {scheduled.length} scheduled
              exercises completed · {date ?? "Sign in to save your plan"}
            </p>
          </div>
          <Button onClick={() => add()}>
            <Plus size={16} /> Add exercise
          </Button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          These are personal checks, not verified gym attendance or league points. Rest days are
          part of your routine.
        </p>
      </Panel>
      <Panel className="tone-lavender flex items-center gap-2 p-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">Train with AI</h2>
          <p className="mb-4 mt-1 text-sm">
            Your camera counts squats, push-ups, lunges and bicep curls. Early version.
          </p>
          <Button asChild>
            <Link to="/workouts/train">
              <Camera size={16} /> Start training
            </Link>
          </Button>
        </div>
        <Sticker src={stickers.sideStretch} className="size-28 sm:size-40" />
      </Panel>
      {plan.isError && (
        <Panel className="p-5">
          <p>Your plan could not be loaded.</p>
          <Button onClick={() => void plan.refetch()}>Try again</Button>
        </Panel>
      )}
      {plan.isLoading && <p>Loading your plan…</p>}
      {!exercises.length && (
        <Panel className="flex items-center gap-3 p-5">
          <Sticker src={stickers.calm} className="size-24 sm:size-32" />
          <div className="min-w-0">
            <h2 className="font-semibold">Start with a comfortable routine</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The ideas below are optional examples, not a personalized prescription. Add them or
              create your own.
            </p>
          </div>
        </Panel>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {exercises.map((e) => (
          <Panel
            key={e.id}
            className={`p-5 transition-colors duration-150 ${completed.has(e.id) ? "border-primary" : ""}`}
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-primary cursor-pointer"
                aria-label={`Complete ${e.name} today`}
                checked={completed.has(e.id)}
                disabled={changing.isPending}
                onChange={() =>
                  changing.mutate({ id: e.id, action: completed.has(e.id) ? "undo" : "complete" })
                }
              />
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-semibold">{e.name}</h2>
                {completed.has(e.id) && (
                  <p className="text-xs font-semibold text-primary">Completed today</p>
                )}
                <p className="text-sm text-muted-foreground">
                  {e.sets} sets · {e.reps}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {e.days.map((d) => workoutDays[d]).join(" · ")}{" "}
                  {e.days.includes(weekday) ? "· Today" : "· Not scheduled today"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${e.name}`}
                onClick={() => {
                  setDraft({
                    id: e.id,
                    name: e.name,
                    sets: e.sets,
                    reps: e.reps,
                    days: e.days,
                    notes: e.notes,
                    tutorial_url: e.tutorial_url,
                  });
                  setOpen(true);
                }}
              >
                <Pencil size={16} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${e.name}`}
                disabled={changing.isPending}
                onClick={() => changing.mutate({ id: e.id, action: "delete" })}
              >
                <Trash2 size={16} />
              </Button>
            </div>
            {e.notes && <p className="mt-3 break-words text-sm text-muted-foreground">{e.notes}</p>}
            {e.tutorial_url && (
              <a
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary"
                href={e.tutorial_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Watch free tutorial for ${e.name}`}
              >
                Watch free tutorial <ExternalLink size={14} />
              </a>
            )}
          </Panel>
        ))}
      </div>
      <section>
        <h2 className="text-lg font-semibold">Free workout tutorials</h2>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">
          Explore {exerciseIdeas.length} exercises. Choose what suits your equipment and experience.
        </p>
        <div id="workout-tutorials" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(showAllTutorials ? exerciseIdeas : exerciseIdeas.slice(0, 6)).map((idea) => (
            <Panel key={idea.name} className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <Sticker
                  src={tutorialStickers[idea.name] ?? stickers.curl}
                  className="size-12 object-contain"
                />
                <div className="min-w-0">
                  <h3 className="break-words font-semibold">{idea.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{idea.equipment}</p>
                </div>
              </div>
              <a
                className="mt-4 inline-flex items-center gap-2 text-sm text-primary"
                href={idea.tutorial_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Watch free tutorial for ${idea.name}`}
              >
                <Play size={14} aria-hidden="true" /> Watch tutorial{" "}
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <div className="mt-auto pt-3">
                <Button
                  className="w-full"
                  variant="secondary"
                  aria-label={`Add ${idea.name}`}
                  onClick={() => add(idea)}
                >
                  <Plus size={14} aria-hidden="true" /> Add to plan
                </Button>
              </div>
            </Panel>
          ))}
        </div>
        <Button
          className="mt-3"
          variant="ghost"
          aria-expanded={showAllTutorials}
          aria-controls="workout-tutorials"
          onClick={() => setShowAllTutorials(!showAllTutorials)}
        >
          {showAllTutorials ? "Show fewer tutorials" : `View all ${exerciseIdeas.length} tutorials`}
        </Button>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Equipment illustrations by{" "}
          <a
            href="https://www.flaticon.com/authors/edtim"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            edt.im
          </a>{" "}
          —{" "}
          <a
            href="https://www.flaticon.com/packs/workout-10"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            Flaticon
          </a>
        </p>
      </section>
      <p className="text-sm text-muted-foreground">
        Stop if you feel pain or become unwell. If you have an injury, health condition or
        uncertainty about suitability, get professional advice before trying an exercise. Videos
        open externally; playback and availability depend on the provider.
      </p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft.id ? "Edit exercise" : "Add exercise"}</DialogTitle>
            <DialogDescription>
              Choose comfortable targets and leave rest days. Completion checks are saved for today
              only.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saving.mutate(draft);
            }}
          >
            <label className="block text-sm">
              Exercise name
              <Input
                required
                value={draft.name}
                maxLength={100}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                Sets
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={draft.sets}
                  onChange={(e) => setDraft({ ...draft, sets: Number(e.target.value) })}
                />
              </label>
              <label className="text-sm">
                Reps or duration
                <Input
                  required
                  value={draft.reps}
                  maxLength={50}
                  onChange={(e) => setDraft({ ...draft, reps: e.target.value })}
                />
              </label>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm">Scheduled days</legend>
              <div className="flex flex-wrap gap-3">
                {workoutDays.map((day, index) => (
                  <label key={day} className="flex items-center gap-1 text-sm">
                    <input
                      type="checkbox"
                      checked={draft.days.includes(index)}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          days: e.target.checked
                            ? [...draft.days, index]
                            : draft.days.filter((d) => d !== index),
                        })
                      }
                    />
                    {day}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block text-sm">
              Free tutorial link (YouTube, NHS or workout video)
              <Input
                value={draft.tutorial_url}
                placeholder="https://www.youtube.com/watch…"
                onChange={(e) => setDraft({ ...draft, tutorial_url: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              Notes
              <Textarea
                value={draft.notes}
                maxLength={500}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </label>
            <Button type="submit" disabled={saving.isPending || !draft.days.length}>
              {saving.isPending ? "Saving…" : "Save exercise"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
