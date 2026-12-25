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
  const greeting = name ? `Hi, ${name}!` : "Hi there!";
  const invitation = "Ask Ringo";
  const [{ phase, count }, setText] = useState<{
    phase: "greeting" | "erasing" | "typing" | "asking";
    count: number;
  }>({ phase: "greeting", count: 0 });
  useEffect(() => {
    if (
      !ready ||
      hidden ||
      phase === "asking" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    if (phase === "greeting") {
      const timer = setTimeout(() => setText({ phase: "erasing", count: greeting.length }), 4000);
      return () => clearTimeout(timer);
    }
    const timer = setInterval(
      () => {
        setText((current) => {
          if (current.phase === "erasing") {
            return current.count > 1
              ? { phase: "erasing", count: current.count - 1 }
              : { phase: "typing", count: 0 };
          }
          if (current.phase === "typing") {
            return current.count < invitation.length - 1
              ? { phase: "typing", count: current.count + 1 }
              : { phase: "asking", count: invitation.length };
          }
          return current;
        });
      },
      phase === "erasing" ? 45 : 100,
    );
    return () => clearInterval(timer);
  }, [ready, hidden, phase, greeting]);

  const asking = phase === "asking";
  const typing = phase === "erasing" || phase === "typing";
  const text =
    phase === "greeting"
      ? greeting
      : phase === "erasing"
        ? greeting.slice(0, count)
        : invitation.slice(0, count);

  return (
    <button
      type="button"
      className="coach-greeting"
      hidden={hidden}
      aria-label={asking ? "Ask Ringo" : "Show Ask Ringo"}
      onClick={() => (asking ? onAsk() : setText({ phase: "asking", count: invitation.length }))}
    >
      <span aria-hidden="true">{text}</span>
      {typing && <span className="coach-typing-caret" aria-hidden="true" />}
    </button>
  );
}
