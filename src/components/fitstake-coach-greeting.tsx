import { useEffect, useState } from "react";

export function CoachGreeting({
  name,
  ready,
  hidden,
  onAsk,
}: {
  name: string | undefined;
  ready: boolean;
  hidden: boolean;
  onAsk: () => void;
}) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!ready || asking || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setAsking(true), 4000);
    return () => clearTimeout(timer);
  }, [ready, asking]);

  return (
    <button
      type="button"
      className="coach-greeting"
      hidden={hidden}
      aria-label={asking ? "Ask Ringo" : "Show Ask Ringo"}
      onClick={() => (asking ? onAsk() : setAsking(true))}
    >
      {asking ? "Ask Ringo" : name ? `Hi, ${name}!` : "Hi there!"}
    </button>
  );
}
