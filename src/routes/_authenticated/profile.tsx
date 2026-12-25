import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/fitstake-profile";
export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile · FitStake" },
      {
        name: "description",
        content: "Your Profile for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "Your Profile · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});
