import { createFileRoute } from "@tanstack/react-router";
import { NutritionPage } from "@/components/fitstake-nutrition";
export const Route = createFileRoute("/nutrition")({
  head: () => ({
    meta: [
      { title: "Nutrition · FitStake" },
      {
        name: "description",
        content: "Nutrition for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "Nutrition · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NutritionPage,
});
