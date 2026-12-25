import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { LeaguesPage } from "@/components/fitstake-leagues";
export const Route = createFileRoute("/leagues/")({
  validateSearch: z.object({
    filter: z.string().optional(),
    q: z.string().optional(),
    invite: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Leagues · FitStake" },
      {
        name: "description",
        content: "Find your community and make a simulated commitment to showing up.",
      },
      { property: "og:title", content: "Leagues · FitStake" },
      { property: "og:description", content: "A shared challenge. A stronger routine." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <LeaguesPage
      filter={search.filter ?? "all"}
      q={search.q ?? ""}
      inviteCode={search.invite ?? ""}
      onFilter={(filter) => void navigate({ to: ".", search: (prev) => ({ ...prev, filter }) })}
      onSearch={(q) => void navigate({ to: ".", search: (prev) => ({ ...prev, q }) })}
    />
  );
}
