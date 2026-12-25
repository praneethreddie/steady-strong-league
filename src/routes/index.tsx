import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/fitstake-home";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home · FitStake" },
      {
        name: "description",
        content: "Your fitness consistency, verified attendance and nutrition in one place.",
      },
      { property: "og:title", content: "FitStake — Your next chapter starts here" },
      { property: "og:description", content: "Show up together. Build stronger habits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});
