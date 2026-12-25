import { createFileRoute } from "@tanstack/react-router";
import { GymsPage } from "@/components/fitstake-gyms";
export const Route = createFileRoute("/gyms")({
  head: () => ({
    meta: [
      { title: "Gyms · FitStake" },
      { name: "description", content: "Gyms for your FitStake fitness accountability journey." },
      { property: "og:title", content: "Gyms · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GymsPage,
});
