import { createFileRoute } from "@tanstack/react-router";
import { WorkoutPlanPage } from "@/components/fitstake-workouts";
export const Route = createFileRoute("/workouts")({
  head: () => ({
    meta: [
      { title: "Workout plan · FitStake" },
      {
        name: "description",
        content:
          "Edit your personal workout plan, follow free exercise tutorials and check off completed exercises.",
      },
      { property: "og:title", content: "Workout plan · FitStake" },
      {
        property: "og:description",
        content: "Build a comfortable workout routine, one exercise at a time.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkoutPlanPage,
});
