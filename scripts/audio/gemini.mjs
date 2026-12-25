// Gemini text-to-speech, for Node only: the key comes from .env and must never reach browser code,
// a log line or git. Docs: https://aistudio.google.com/docs/speech-generation
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const root = join(import.meta.dirname, "..", "..");
export const TTS_MODEL = "gemini-3.8-flash-tts";
const INTERACTIONS = "https://generativelanguage.googleapis.com/v1beta/interactions";

/** Reads KEY=value lines from .env (git ignores it). */
export function loadEnv() {
  const path = join(root, ".env");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}

export function apiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.error("GEMINI_API_KEY is empty. Paste it into .env after GEMINI_API_KEY= and save.");
    process.exit(1);
  }
  return key;
}

/** Any text that might be shown, with the key cut out. */
export function scrub(text) {
  const key = process.env.GEMINI_API_KEY;
  return key ? String(text).split(key).join("<key>") : String(text);
}

export class QuotaError extends Error {}

export async function post(url, body) {
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey() },
        body: JSON.stringify(body),
      });
    } catch (error) {
      // A dropped connection: try again a little later.
      if (attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
        continue;
      }
      throw error;
    }
    if (response.ok) return response.json();
    const message = await response.text();
    // A daily quota won't come back by retrying: stop at once instead of spending more requests.
    if (response.status === 429 && /per day/i.test(message)) throw new QuotaError(`Gemini daily limit reached: ${scrub(message).slice(0, 300)}`);
    // Per-minute limits (Tier 1: 10 a minute) need waits that add up to more than a minute.
    if ((response.status === 429 || response.status >= 500) && attempt < 6) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(30000, 2500 * 2 ** attempt)));
      continue;
    }
    throw new Error(`Gemini ${response.status}: ${scrub(message).slice(0, 600)}`);
  }
}

/**
 * One line as WAV (24 kHz, mono, 16-bit). The text is read verbatim; how to say it goes only
 * in `style`, never in the text, or it would be read aloud.
 */
export async function speakLine(text, voice, style) {
  const result = await post(INTERACTIONS, {
    model: TTS_MODEL,
    input: [{ type: "user_input", content: [{ type: "text", text, annotations: style ? [{ type: "speech_metadata", style }] : [] }] }],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice }] },
  });
  const audio = (result.steps ?? [])
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .filter((item) => item.type === "audio")
    .at(-1);
  if (!audio?.data) throw new Error(`No audio in the reply: ${scrub(JSON.stringify(result)).slice(0, 400)}`);
  return Buffer.from(audio.data, "base64");
}

/** Runs tasks with at most `limit` in flight. */
export async function pool(items, limit, task) {
  let next = 0;
  let stopped = false;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length && !stopped) {
      const item = items[next++];
      try {
        await task(item);
      } catch (error) {
        if (error instanceof QuotaError) stopped = true;
        throw error;
      }
    }
  }));
}
