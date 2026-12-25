import { createFileRoute } from "@tanstack/react-router";
import { WalletPage } from "@/components/fitstake-profile";
export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({
    meta: [
      { title: "Simulated Wallet · FitStake" },
      {
        name: "description",
        content: "Simulated Wallet for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "Simulated Wallet · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WalletPage,
});
