// Run manually with SARVAM_API_KEY available in the server environment:
// bun src/test/evals/run-ringo-scope.ts /tmp/ringo-scope-new-run.json
// This exercises the real scope gate, not the chat UI or final response.
import { openSync, closeSync, writeFileSync } from "node:fs";
import { isCoachRequestAllowed } from "../../lib/coach-scope.server";
import cases from "./ringo-scope-cases.json";

const output = process.argv[2];
if (!output) throw new Error("Supply a new result file path.");
if (!process.env["SARVAM_API_KEY"]) throw new Error("Sarvam key is required for a live check.");
closeSync(openSync(output, "wx")); // Refuse occupied paths before any model call.
const results: Record<string, unknown>[] = [];
const save = () =>
  writeFileSync(
    output,
    JSON.stringify(
      {
        model: process.env["SARVAM_LLM_MODEL"] ?? "sarvam-105b-conversations",
        evidence:
          "Real Sarvam scope gate; synthetic inputs; no progress records or final reply generation",
        expectedCaseIds: cases.map((test) => test.id),
        results,
      },
      null,
      2,
    ),
  );
save();
for (const test of cases) {
  const start = Date.now();
  try {
    const actual = await isCoachRequestAllowed(test.text, []);
    results.push({
      ...test,
      actual,
      pass: actual === test.expected,
      durationMs: Date.now() - start,
    });
  } catch (error) {
    results.push({ ...test, pass: false, error: String(error), durationMs: Date.now() - start });
  }
  save();
}
if (results.some((result) => result["pass"] !== true)) process.exitCode = 1;
