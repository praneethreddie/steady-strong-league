import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/fitstake-profile";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password · FitStake" },
      {
        name: "description",
        content: "Reset Password for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "Reset Password · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});
