import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useFitStake } from "@/components/fitstake-provider";
import { Panel, Empty } from "@/components/fitstake-ui";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Join FitStake" },
      { name: "description", content: "Create your fitness accountability account." },
      { property: "og:title", content: "Join FitStake" },
      { property: "og:description", content: "Your consistency starts here." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  const ws = useFitStake();
  const navigate = Route.useNavigate();
  useEffect(() => {
    if (ws.ready && ws.user) void navigate({ to: "/profile", replace: true });
    else if (ws.ready) ws.setAuthOpen(true);
  }, [ws.user, ws.ready]);
  return (
    <Panel>
      <Empty
        title="Your consistency starts here"
        body="Sign in to keep your private profile, gym visits and simulated wallet together."
        action={<Button onClick={() => ws.setAuthOpen(true)}>Sign in or create account</Button>}
      />
    </Panel>
  );
}
