// Renders every spoken line in /content to public/audio/*.mp3 with Gemini TTS, and writes
// public/audio/manifest.json ("voice|text" → file), which the game uses to find a recording.
// Lines whose voice isn't cast yet (null in content/voices.json) are left to the browser voice.
// Modelled on the Polish game's scripts/audio. Needs GEMINI_API_KEY in .env and ffmpeg.
//
//   npm run audio                      render what's missing, remove unused files
//   npm run audio -- --dry-run         show what would happen; no requests, no changes
//   npm run audio -- --limit 5         render at most 5 new files
//   npm run audio -- --voice jeongho   only lines in that voice
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnv, pool, QuotaError, root, scrub, speakLine } from "./gemini.mjs";
import { AUDIO_FORMAT, audioFileName, castFor, collectLines } from "./lines.mjs";

const outDir = join(root, "public", "audio");
const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};

/** WAV from Gemini → a small mono MP3, with the silence at each end trimmed so lines start on cue. */
export function compress(wav, out) {
  const tmp = join(tmpdir(), `malbeot-${process.pid}-${Math.random().toString(36).slice(2)}.wav`);
  writeFileSync(tmp, wav);
  try {
    const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03";
    execFileSync("ffmpeg", [
      "-v", "error", "-y", "-i", tmp,
      "-af", `${trim},areverse,${trim},areverse,apad=pad_dur=0.08`,
      "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", out,
    ]);
  } finally {
    rmSync(tmp, { force: true });
  }
}

async function main() {
  loadEnv();
  const config = JSON.parse(readFileSync(join(root, "content", "voices.json"), "utf8"));
  const lines = collectLines(join(root, "content"));
  const unknown = [...new Set(lines.map((l) => l.voice))].filter((v) => !config.voices[v]);
  if (unknown.length) throw new Error(`Voices missing from content/voices.json: ${unknown.join(", ")}`);

  const planned = lines.map((line) => {
    const cast = castFor(line, config);
    return { ...line, cast, file: cast.voice ? audioFileName(line, cast, config.model) : undefined };
  });
  const uncast = planned.filter((l) => !l.file);
  const onlyVoice = option("--voice");
  const ready = planned.filter((l) => l.file && existsSync(join(outDir, l.file)));
  const missing = planned.filter((l) => l.file && !existsSync(join(outDir, l.file)) && (!onlyVoice || l.voice === onlyVoice));
  const toMake = missing.slice(0, option("--limit") ? Number(option("--limit")) : Infinity);
  console.log(`${lines.length} spoken lines: ${ready.length} rendered, ${toMake.length} to render now, ${uncast.length} not cast yet (browser voice).`);
  if (uncast.length) console.log(`  Not cast: ${[...new Set(uncast.map((l) => l.voice))].join(", ")}`);

  if (args.includes("--dry-run")) {
    for (const l of toMake) console.log(`  + ${l.file}  (${l.cast.voice}, ${l.kind})  ${l.en}`);
    return;
  }

  mkdirSync(outDir, { recursive: true });
  let done = 0;
  const failed = [];
  await pool(toMake, 3, async (l) => {
    try {
      compress(await speakLine(l.text, l.cast.voice, l.cast.style), join(outDir, l.file));
    } catch (error) {
      failed.push(`${l.key}: ${scrub(error.message)}`);
      if (error instanceof QuotaError) throw error;
    }
    done += 1;
    if (done % 10 === 0 || done === toMake.length) console.log(`  ${done}/${toMake.length}`);
  }).catch((error) => {
    if (!(error instanceof QuotaError)) throw error;
    console.log("Stopped: the daily limit is reached.");
  });

  // The manifest lists only lines whose file exists, so a partial run is still consistent.
  const files = {};
  for (const l of planned) if (l.file && existsSync(join(outDir, l.file))) files[l.key] = l.file;
  writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify({ format: AUDIO_FORMAT, files }, null, 1)}\n`);
  const used = new Set(Object.values(files));
  const unused = readdirSync(outDir).filter((name) => name.endsWith(".mp3") && !used.has(name));
  for (const name of unused) rmSync(join(outDir, name));
  console.log(`Manifest: ${Object.keys(files).length} of ${lines.length} lines. Removed ${unused.length} unused files.`);
  if (failed.length) {
    console.log(`Failed:\n  ${failed.join("\n  ")}`);
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(scrub(error.message));
    process.exit(1);
  });
}
