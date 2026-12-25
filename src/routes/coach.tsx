import { createFileRoute } from "@tanstack/react-router";
import { CoachPage } from "@/components/fitstake-coach";
export const Route = createFileRoute("/coach")({
  head: () => ({
    meta: [
      { title: "Ringo · FitStake AI Coach" },
      {
        name: "description",
        content: "Meet Ringo, your AI fitness companion for stronger habits with FitStake.",
      },
      { property: "og:title", content: "Ringo · FitStake AI Coach" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CoachPage,
});
