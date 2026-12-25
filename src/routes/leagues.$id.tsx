import { createFileRoute } from "@tanstack/react-router";
import { LeagueDetail } from "@/components/fitstake-leagues";
export const Route = createFileRoute("/leagues/$id")({
  head: () => ({
    meta: [
      { title: "League details · FitStake" },
      {
        name: "description",
        content: "Review your challenge, commitment and consistency leaderboard.",
      },
      { property: "og:title", content: "Your league · FitStake" },
      { property: "og:description", content: "Show up, together." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <LeagueDetail id={id} />;
}
