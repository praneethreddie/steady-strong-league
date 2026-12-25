import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/fitstake-gyms";
export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Gym Management · FitStake" },
      {
        name: "description",
        content: "Gym Management for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "Gym Management · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});
