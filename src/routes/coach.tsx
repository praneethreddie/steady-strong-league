import { createFileRoute } from "@tanstack/react-router";
import { CoachPage } from "@/components/fitstake-coach";
export const Route = createFileRoute("/coach")({
  head: () => ({
    meta: [
      { title: "AI Coach · FitStake" },
      {
        name: "description",
        content: "AI Coach for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "AI Coach · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CoachPage,
});
