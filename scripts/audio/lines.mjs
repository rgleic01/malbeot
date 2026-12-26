// Finds every line the game speaks aloud, and names its recording. Shared by generate.mjs,
// check.mjs and the tests. Plain JS so Node runs it without a build step.
// The game looks a recording up by "voice|text" (src/audio/speech.ts), so the voice names here
// must match the ones the game passes to speak(): "jeongho", "move", and each spirit's id.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Bump to render every file again (e.g. after changing how audio is requested or compressed). */
export const AUDIO_FORMAT = 1;

const readJson = (dir, file) => JSON.parse(readFileSync(join(dir, file), "utf8"));

/** A line is spoken only if it has real Korean (not a TODO) and no {placeholders} to fill in. */
const speakable = (ko) => typeof ko === "string" && ko.trim() !== "" && !ko.includes("TODO") && !/\{[A-Z]+\}/.test(ko);

/**
 * Every distinct spoken line in content/battle: { key, voice, kind, text, en, source }, sorted by key.
 * kind picks the delivery notes in content/voices.json ("line", "shout", "move", "firstWord").
 */
export function collectLines(contentDir) {
  const dir = join(contentDir, "battle");
  const script = readJson(dir, "script.json");
  const moves = readJson(dir, "moves.json");
  const spirits = readJson(dir, "spirits.json").spirits;
  const found = [];
  const add = (voice, kind, line, source) => {
    if (line && speakable(line.ko)) found.push({ voice, kind, text: line.ko, en: line.en, source });
  };

  // 정호: every line under "rival" except his name, and the shouts.
  for (const [key, value] of Object.entries(script.rival)) {
    if (key === "name" || key.startsWith("$")) continue;
    if (Array.isArray(value)) value.forEach((line, i) => add("jeongho", "line", line, `script.rival.${key}[${i}]`));
    else if (value && typeof value.ko === "string") add("jeongho", "line", value, `script.rival.${key}`);
    else if (value && typeof value === "object") for (const [k, line] of Object.entries(value)) add("jeongho", "line", line, `script.rival.${key}.${k}`);
  }
  (script.shouts ?? []).forEach((line, i) => add("jeongho", "shout", line, `script.shouts[${i}]`));
  (script.longShouts ?? []).forEach((line, i) => add("jeongho", "shout", line, `script.longShouts[${i}]`));

  // Move names, called out when a move is used.
  for (const [id, move] of Object.entries(moves.moves ?? moves)) if (!id.startsWith("$")) add("move", "move", move, `moves.${id}`);

  // A spirit's first word, in its own voice.
  for (const [id, spirit] of Object.entries(spirits)) if (spirit.firstWord) add(id, "firstWord", spirit.firstWord, `spirits.${id}.firstWord`);

  // The forest (plan 02).
  const forestDir = join(contentDir, "forest");
  const forest = readJson(forestDir, "script.json");
  const clues = readJson(forestDir, "clues.json");
  const each = (voice, kind, value, source) => {
    if (Array.isArray(value)) value.forEach((line, i) => add(voice, kind, line, `${source}[${i}]`));
    else if (value && typeof value.ko === "string") add(voice, kind, value, source);
  };
  // 정호 and 에일로이 speak; everything else in the forest script is only written.
  for (const who of ["jeongho", "aloy"]) {
    for (const [key, value] of Object.entries(forest[who] ?? {})) if (key !== "name" && !key.startsWith("$")) each(who, "line", value, `forest.${who}.${key}`);
  }
  // The clues, in the clue voice; the same voice says a spirit's name in the catch and its sound word in the grass.
  for (const part of ["where", "who"]) {
    for (const [k, list] of Object.entries(clues[part] ?? {})) each("clue", "clue", list, `clues.${part}.${k}`);
  }
  for (const [id, spirit] of Object.entries(spirits)) {
    if (!spirit.rarity || spirit.rarity === "only") continue;
    add("clue", "name", { ko: spirit.ko, en: spirit.en }, `spirits.${id}.ko`);
    add("clue", "sound", spirit.sound, `spirits.${id}.sound`);
  }
  // The people on the road (plan 03), each in their own voice: everything but their name and your two answers.
  const people = readJson(forestDir, "people.json");
  for (const [id, person] of Object.entries(people.people ?? {})) {
    for (const [key, value] of Object.entries(person)) {
      if (["name", "now", "later", "shouts"].includes(key)) continue;
      each(id, "line", value, `people.${id}.${key}`);
    }
    (person.shouts ?? []).forEach((line, i) => add(id, "shout", line, `people.${id}.shouts[${i}]`));
  }
  for (const [patch, line] of Object.entries(people.rumours ?? {})) add("yakcho", "line", line, `people.rumours.${patch}`);
  // A book page is read aloud as "name. page".
  for (const [id, spirit] of Object.entries(spirits)) {
    if (spirit.page) add("book", "page", { ko: `${spirit.ko}. ${spirit.page.ko}`, en: spirit.page.en }, `spirits.${id}.page`);
  }

  const byKey = new Map();
  for (const line of found) {
    const key = lineKey(line.voice, line.text);
    if (!byKey.has(key)) byKey.set(key, { key, ...line });
  }
  return [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** The manifest key the game looks a line up by. */
export function lineKey(voice, text) {
  return `${voice}|${text}`;
}

/** The voice and delivery notes for a line, from content/voices.json. */
export function castFor(line, config) {
  const cast = config.voices[line.voice];
  if (!cast) return undefined;
  return { voice: cast.voice, style: cast.styles?.[line.kind] ?? cast.style };
}

/**
 * File name: a hash of everything that shapes the sound (model, voice, notes, text, format).
 * Change any of them and the line is rendered again under a new name; the old file is removed.
 */
export function audioFileName(line, cast, model) {
  const hash = createHash("sha256").update(JSON.stringify([AUDIO_FORMAT, model, cast.voice, cast.style, line.text])).digest("hex");
  return `${line.voice}-${hash.slice(0, 16)}.mp3`;
}
