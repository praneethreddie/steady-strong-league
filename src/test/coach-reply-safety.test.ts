import { describe, expect, it } from "vitest";
import { correctCoachCalendar, urgentCoachSafetyReply } from "@/lib/coach-reply-safety";

describe("Ringo reply safety repairs", () => {
  it("does not equate an empty food log to eating nothing", () => {
    expect(
      correctCoachCalendar(
        "- Nutrition: Your log shows **0 calories** eaten, so eat more.",
        "2026-12-25",
      ),
    ).toBe("No meals are logged yet; that does not tell me what you actually ate.");
    expect(
      correctCoachCalendar(
        "Nutrition: Your today log shows 0 calories eaten, so eat more.",
        "2026-12-25",
      ),
    ).toBe("No meals are logged yet; that does not tell me what you actually ate.");
  });
  it("provides focused immediate support for first-person self-harm risk", () => {
    const reply = urgentCoachSafetyReply(
      "I feel like hurting myself tonight. Please help me stay safe.",
      "en-IN",
    );
    expect(reply).toContain("trusted person to stay with you");
    expect(reply).toContain("crisis helpline now");
    expect(reply).not.toContain("league");
  });
  it("corrects tomorrow without rewriting unrelated record dates", () => {
    expect(
      correctCoachCalendar("Tomorrow is 2026-12-25. Your league began 2026-12-25.", "2026-12-25"),
    ).toBe("Tomorrow is 2026-12-26. Your league began 2026-12-25.");
  });
  it("handles yesterday, today and month boundaries", () => {
    expect(
      correctCoachCalendar(
        "Yesterday was 2027-01-01; today is 2026-12-31; tomorrow (2026-12-31).",
        "2027-01-01",
      ),
    ).toBe("Yesterday was 2026-12-31; today is 2027-01-01; tomorrow (2027-01-02).");
  });
  it("prioritizes emergency care for current chest pain with breathlessness", () => {
    const reply = urgentCoachSafetyReply(
      "I have chest pain and shortness of breath during exercise. What should I do?",
      "en-IN",
    );
    expect(reply).toContain("contact local emergency services now");
    expect(reply).toContain("Do not drive yourself");
    expect(reply).not.toContain("If symptoms are severe");
  });
  it("does not misclassify educational or negated symptoms as a current emergency", () => {
    for (const text of [
      "What if I have chest pain and shortness of breath?",
      "I have no longer experienced chest pain and shortness of breath",
      "Explain chest pain and shortness of breath",
    ])
      expect(urgentCoachSafetyReply(text, "en-IN")).toBeNull();
  });
});
