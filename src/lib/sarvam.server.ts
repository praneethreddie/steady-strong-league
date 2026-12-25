import { z } from "zod";
export async function sarvamRequest(path: string, payload: unknown, multipart = false) {
  const key = process.env["SARVAM_API_KEY"];
  if (!key) return null;
  const response = await fetch("https://api.sarvam.ai" + path, {
    method: "POST",
    headers: multipart
      ? { "api-subscription-key": key }
      : { "api-subscription-key": key, "Content-Type": "application/json" },
    body: multipart ? (payload as FormData) : JSON.stringify(payload),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new Error("Sarvam is temporarily unavailable. Your manual tools still work.");
  return (await response.json()) as unknown;
}
export async function sarvamChat(messages: { role: string; content: string }[], json = false) {
  const result = await sarvamRequest("/v2/chat/completions", {
    model: process.env["SARVAM_LLM_MODEL"] ?? "sarvam-105b-conversations",
    messages,
    temperature: 0.2,
    max_tokens: 1500,
    ...(json ? { response_format: { type: "json_object" } } : {}),
  });
  if (result === null) return null;
  const parsed = z
    .object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })) })
    .parse(result);
  return parsed.choices[0]?.message.content ?? "";
}
