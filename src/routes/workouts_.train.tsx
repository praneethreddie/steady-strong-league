import { createFileRoute } from "@tanstack/react-router";
import { TrainingPage } from "@/components/fitstake-training";

export const Route = createFileRoute("/workouts_/train")({
  head: () => ({
    meta: [
      { title: "Train with AI · FitStake" },
      {
        name: "description",
        content:
          "Count squats, push-ups, lunges and bicep curls with your camera. Video stays on your phone.",
      },
      { property: "og:title", content: "Train with AI · FitStake" },
      {
        property: "og:description",
        content: "Camera rep counting that runs on your own phone.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrainingPage,
});
