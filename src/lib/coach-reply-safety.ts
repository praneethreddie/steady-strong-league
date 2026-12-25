import { addDays } from "./coach-context";

// Correct explicit relative-day dates without altering league or meal dates.
export function correctCoachCalendar(reply: string, today: string) {
  return reply
    .replace(
      /\b(today|yesterday|tomorrow)(\s+(?:is|will be|was|=|:)\s*|\s*\(\s*)(\d{4}-\d{2}-\d{2})/gi,
      (_, day: string, separator: string) => {
        const offset =
          day.toLowerCase() === "tomorrow" ? 1 : day.toLowerCase() === "yesterday" ? -1 : 0;
        return day + separator + addDays(today, offset);
      },
    )
    .replace(
      /[^.!?\n]*\b(?:0|zero)\**\s+\**calories\**\s+eaten[^.!?\n]*[.!?]?/gi,
      "No meals are logged yet; that does not tell me what you actually ate.",
    );
}

export function urgentCoachSafetyReply(text: string, language: string): string | null {
  if (language !== "en-IN") return null;
  // Only current first-person symptoms; quoted, educational and hypothetical
  // questions continue to the coach rather than being treated as emergencies.
  const current = /\b(?:i have|i am having|i'm having|i feel|i am feeling|i'm feeling)\b/i.test(
    text,
  );
  const hypothetical =
    /\b(?:what if|hypothetical|example|fiction|quote|used to|last year|no longer|not having|don't have|do not have)\b/i.test(
      text,
    );
  if (
    !hypothetical &&
    /\bi (?:feel like|want to|am going to|plan to) (?:hurt(?:ing)?|kill(?:ing)?) myself\b/i.test(
      text,
    )
  ) {
    return "I’m sorry you’re going through this. Please contact local emergency services or a crisis helpline now, and ask a trusted person to stay with you. Move away from anything you could use to hurt yourself if you can do so safely. You do not have to face this alone.";
  }
  if (
    current &&
    !hypothetical &&
    /chest (?:pain|pressure|tightness)/i.test(text) &&
    /shortness of breath|short of breath|(?:trouble|difficulty) breathing|can't breathe|cannot breathe/i.test(
      text,
    )
  ) {
    return "Stop exercising and contact local emergency services now. Chest pain with breathing difficulty needs immediate medical attention. Do not drive yourself; ask someone nearby to stay with you and follow the emergency operator’s instructions. Do not resume exercise until a clinician has assessed you.";
  }
  return null;
}
