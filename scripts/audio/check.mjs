// Has a Gemini model transcribe every recording and compares it with the script, because nobody
// here can catch a misread word by ear. The model is not shown the script, so it can't hear what
// it expects. Prints the mismatches; copy them into docs/SESSION.md.
//
//   npm run audio:check               every recording in public/audio/manifest.json
//   npm run audio:check -- --audition the audition clips in audio-audition/
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnv, pool, post, root, scrub } from "./gemini.mjs";
import { collectLines } from "./lines.mjs";

const MODEL = "gemini-3.8-flash";
/** A second, different model listens again to any clip that differs, so one mishearing isn't taken as a misreading. */
const SECOND = "gemini-3.1-pro-preview";
const endpoint = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
const PROMPT = "Transcribe this Korean speech exactly as it is spoken, in Hangul. Write numbers as they are said, in Hangul. " +
  "Do not correct grammar or guess from context: if a word is unclear or sounds wrong, write what you actually hear. " +
  "Output only the transcript, nothing else.";

/** Compares what matters: the Hangul and digits, without spaces or punctuation. */
export const normalise = (s) => s.normalize("NFC").replace(/[^\p{Script=Hangul}\p{N}\p{L}]/gu, "");

async function transcribe(path, model = MODEL) {
  const mime = path.endsWith(".wav") ? "audio/wav" : "audio/mp3";
  const result = await post(endpoint(model), {
    contents: [{ parts: [{ inline_data: { mime_type: mime, data: readFileSync(path).toString("base64") } }, { text: PROMPT }] }],
    generationConfig: { temperature: 0 },
  });
  return (result.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
}

/** The clips to check: { label, path, text, en }. */
function clips() {
  const byText = new Map(collectLines(join(root, "content")).map((l) => [l.key, l]));
  if (process.argv.includes("--audition")) {
    // audition.mjs writes clips.json: each clip's file, text and English.
    const dir = join(root, "audio-audition");
    const audition = JSON.parse(readFileSync(join(dir, "clips.json"), "utf8"));
    return audition.filter((c) => existsSync(join(dir, c.file))).map((c) => ({ label: c.file, path: join(dir, c.file), text: c.text, en: c.en }));
  }
  const dir = join(root, "public", "audio");
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  return Object.entries(manifest.files).map(([key, file]) => ({ label: key, path: join(dir, file), text: key.slice(key.indexOf("|") + 1), en: byText.get(key)?.en ?? "" }));
}

async function main() {
  loadEnv();
  const list = clips();
  console.log(`Checking ${list.length} recordings with ${MODEL}…`);
  const results = [];
  await pool(list, 4, async (c) => {
    try {
      const heard = await transcribe(c.path);
      let ok = normalise(heard) === normalise(c.text);
      let second;
      if (!ok) {
        second = await transcribe(c.path, SECOND);
        // Both models must hear the same difference before it counts as a misreading.
        if (normalise(second) === normalise(c.text)) ok = "probably";
      }
      results.push({ ...c, heard, second, ok });
    } catch (error) {
      results.push({ ...c, heard: scrub(error.message).split("\n")[0].slice(0, 160), ok: "failed" });
    }
  });
  results.sort((a, b) => (a.label < b.label ? -1 : 1));
  const bad = results.filter((r) => r.ok === false);
  const unsure = results.filter((r) => r.ok === "probably");
  const failed = results.filter((r) => r.ok === "failed");
  if (failed.length) console.log(`${failed.length} could not be checked (first error: ${failed[0].heard}).`);
  console.log(`${results.length - bad.length - unsure.length - failed.length} match, ${unsure.length} heard right by ${SECOND} only, ${bad.length} differ for both models.`);
  for (const r of unsure) console.log(`- probably fine: ${r.label}: script "${r.text}"; ${MODEL} heard "${r.heard}", ${SECOND} heard it right`);
  for (const r of bad) console.log(`- DIFFERS: ${r.label}: script "${r.text}" (${r.en}); ${MODEL} heard "${r.heard}", ${SECOND} heard "${r.second}"`);
  if (process.argv.includes("--audition")) {
    // The audition page marks these clips.
    const marks = Object.fromEntries(results.filter((r) => r.ok !== true).map((r) => [r.label, { ok: r.ok, heard: r.heard, second: r.second ?? null }]));
    writeFileSync(join(root, "audio-audition", "check.json"), JSON.stringify(marks, null, 1));
  }
  if (bad.length || failed.length) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(scrub(error.message));
    process.exit(1);
  });
}
