// Voice audition: renders a few lines from content/battle in several Gemini voices to
// audio-audition/ (git ignores it) with a page of play buttons. No new Korean: every line is
// looked up in content by key. Delivery notes go in `style` only.
//
//   node scripts/audio/audition.mjs            render what's missing, then write the page
//   node scripts/audio/audition.mjs --redo     render everything again
//   node scripts/audio/audition.mjs --dry-run  list what would be rendered
//   node scripts/audio/audition.mjs --limit 3  render at most 3 (the free tier allows 10 a day)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnv, pool, QuotaError, root, scrub, speakLine, TTS_MODEL } from "./gemini.mjs";

const outDir = join(root, "audio-audition");
const args = process.argv.slice(2);
const read = (file) => JSON.parse(readFileSync(join(root, "content", "battle", file), "utf8"));
const script = read("script.json");
const spirits = read("spirits.json").spirits;
const movesJson = read("moves.json");
const moves = movesJson.moves ?? movesJson;
const allShouts = script.shouts ?? script.rival.shouts;
// One shout per stance, so each kind of call is heard.
const shouts = ["dodge", "block", "counter"].map((stance) => allShouts.find((s) => s.stance === stance));

const JEONGHO = "Jeongho, a 14-year-old Korean boy: cocky, excited, full of energy";
const forest = (file) => JSON.parse(readFileSync(join(root, "content", "forest", file), "utf8"));
const forestScript = forest("script.json");
const clues = forest("clues.json");
const voices = JSON.parse(readFileSync(join(root, "content", "voices.json"), "utf8")).voices;
const groups = [
  {
    id: "aloy", title: `${forestScript.aloy.name.ko} (Aloy)`, note: "bossy calico innkeeper, dry and funny", voices: ["Leda", "Aoede", "Despina", "Kore"],
    lines: [
      { id: "first", line: forestScript.aloy.first[0], style: voices.aloy.style },
      { id: "greet", line: forestScript.aloy.greet[3], style: voices.aloy.style },
      { id: "order", line: forestScript.aloy.order[0], style: `${voices.aloy.style} Here she is calling an order to the kitchen, loud and imperious.` },
    ],
  },
  {
    id: "clue", title: "Clues (and spirit names in the catch)", note: "hushed, warm, playful", voices: ["Achernar", "Vindemiatrix", "Iapetus", "Gacrux"],
    lines: [
      { id: "where", line: clues.where.rock[1], style: voices.clue.style },
      { id: "who", line: clues.who.solbangul[1], style: voices.clue.style },
      { id: "name", line: { ko: spirits.mongdang.ko, en: "the old broom's name" }, style: `${voices.clue.style} Saying just a name, slowly and clearly, once.` },
    ],
  },
  {
    id: "jeongho", title: `${script.rival.name.ko} (${script.rival.name.en})`, note: "14, cocky and excited", voices: ["Puck", "Fenrir", "Leda", "Zephyr"],
    lines: [
      { id: "intro1", line: script.rival.intro[0], style: `${JEONGHO}. He has just recognised an old friend he hasn't seen in six years: delighted, loud, grinning.` },
      { id: "intro2", line: script.rival.intro[1], style: `${JEONGHO}. Teasing his friend, half laughing, a little puzzled.` },
      ...shouts.map((s, i) => ({ id: `shout${i + 1}`, line: s, style: `${JEONGHO}. Yelling a command to his creature across a forest clearing in the middle of a battle: loud, sharp, urgent, projected far.` })),
    ],
  },
  {
    id: "moves", title: "Move names", note: "called out with energy", voices: ["Sulafat", "Achird", "Laomedeia"],
    lines: ["apbal", "bulssi", "mulbyeorak", "pullipkal"].map((id) => ({
      id, line: moves[id], style: "Calling out the name of an attack in a playful creature battle: bright, energetic, punchy, like an excited announcer. Short and clear.",
    })),
  },
  {
    id: "norangi", title: `${spirits.norangi.ko} (Norangi)`, note: "tiny, thinks he's a lion", voices: ["Fenrir", "Puck"],
    lines: [{ id: "first", line: spirits.norangi.firstWord, style: "A tiny kitten who thinks he is a lion: a small, high voice trying hard to sound big, gruff and fierce. One word, very proud of it." }],
  },
  {
    id: "pulkwaengi", title: `${spirits.pulkwaengi.ko} (Pulkwaengi)`, note: "quiet, dangerous", voices: ["Kore", "Enceladus"],
    lines: [{ id: "first", line: spirits.pulkwaengi.firstWord, style: "A quiet, dangerous wild cat: low, calm, flat, almost a whisper. Says very little and means it." }],
  },
  {
    id: "godeungeo", title: `${spirits.godeungeo.ko} (Godeungeo)`, note: "sleepy, thinking about lunch", voices: ["Algieba", "Umbriel"],
    lines: [{ id: "first", line: spirits.godeungeo.firstWord, style: "A sleepy, round cat who is thinking about lunch: slow, drowsy, soft and polite, a little mumbled, with a small yawn in the voice." }],
  },
  // Plan 03: the four people on the road (try lists in content/voices.json), and the book.
  ...Object.entries(forest("people.json").people).map(([id, p]) => ({
    id, title: `${p.name.ko} (${p.name.en})`, note: voices[id].style.split(":")[0], voices: voices[id].try,
    lines: [
      { id: "call", line: p.call, style: voices[id].style },
      { id: "ask", line: p.ask, style: voices[id].style },
      { id: "shout", line: p.shouts[0], style: `${voices[id].style} ${voices[id].styles?.shout ?? ""}`.trim() },
    ],
  })),
  {
    id: "book", title: "The book (책)", note: "reads each spirit's page: the game's own voice, shared with nobody",
    voices: ["Aoede", "Erinome", "Schedar", "Iapetus"],
    lines: ["bamsongi", "bueongi", "solbangul"].map((k) => ({
      id: k, line: { ko: `${spirits[k].ko}. ${spirits[k].page.ko}`, en: `${spirits[k].en}. ${spirits[k].page.en}` },
      style: "Reading one page of an old, much-loved picture book aloud to a child at bedtime: warm, calm, unhurried and a little wondering, every syllable clear. The name first, a small pause, then the page.",
    })),
  },
];

const jobs = groups.flatMap((g) => g.lines.flatMap((l) => g.voices.map((voice) => ({
  group: g.id, voice, text: l.line.ko, en: l.line.en, style: l.style, file: join(g.id, `${l.id}-${voice}.wav`),
}))));

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function writePage() {
  const checkPath = join(outDir, "check.json");
  const marks = existsSync(checkPath) ? JSON.parse(readFileSync(checkPath, "utf8")) : {};
  writeFileSync(join(outDir, "clips.json"), JSON.stringify(jobs.map(({ file, text, en, voice }) => ({ file, text, en, voice })), null, 1));
  const section = (g) => `
  <section>
    <h2>${escapeHtml(g.title)} <small>${escapeHtml(g.note)}</small></h2>
    <table>
      <tr><th></th>${g.voices.map((v) => `<th>${v}</th>`).join("")}</tr>
      ${g.lines.map((l) => `<tr>
        <td class="line"><span class="ko">${escapeHtml(l.line.ko)}</span><span class="en">${escapeHtml(l.line.en)}</span></td>
        ${g.voices.map((v) => {
          const file = `${g.id}/${l.id}-${v}.wav`;
          const mark = marks[file];
          const note = !mark ? "" : mark.ok === false
            ? `<span class="flag bad" title="Both transcribers heard something else">⚠ heard “${escapeHtml(mark.heard)}” / “${escapeHtml(mark.second ?? "")}”</span>`
            : mark.ok === "probably" ? `<span class="flag" title="One transcriber misheard; the second heard it right">? heard “${escapeHtml(mark.heard)}”</span>` : "";
          return existsSync(join(outDir, file)) ? `<td><button data-src="${file}">▶ ${v}</button>${note}</td>` : `<td class="missing">—</td>`;
        }).join("")}
      </tr>`).join("")}
    </table>
    <p class="style">Delivery notes: ${[...new Set(g.lines.map((l) => escapeHtml(l.style)))].join("<br>")}</p>
  </section>`;
  writeFileSync(join(outDir, "index.html"), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Malbeot voice audition</title>
<style>
  body { font: 16px/1.4 system-ui, sans-serif; background: #f5ecd6; color: #33252b; margin: 32px auto; max-width: 980px; padding: 0 16px; }
  h1 { margin: 0 0 4px; } h2 { margin: 32px 0 8px; } h2 small { font-weight: 400; color: #7a6060; font-size: 15px; }
  table { border-collapse: collapse; } td, th { padding: 6px 10px; text-align: left; border-bottom: 1px solid #c8a878; }
  .line .ko { display: block; font-size: 20px; font-weight: 700; } .line .en { display: block; font-size: 13px; color: #7a6060; }
  button { white-space: nowrap; font: inherit; padding: 6px 12px; border: 2px solid #b0642c; background: #fffaf0; border-radius: 8px; cursor: pointer; }
  button.playing { background: #ecd3a0; }
  .flag { display: block; font-size: 12px; color: #8a7060; margin-top: 3px; max-width: 190px; } .flag.bad { color: #b0342c; font-weight: 600; } .missing { color: #b0a090; } .style { font-size: 13px; color: #7a6060; max-width: 760px; }
</style></head><body>
<h1>Malbeot voice audition</h1>
<p>Model: ${TTS_MODEL}. Click to play; the same voice name in two groups is the same voice with different delivery notes.</p>
<p class="style">Each clip was transcribed by gemini-3.8-flash without seeing the script. <b style="color:#b0342c">⚠</b> = both it and gemini-3.1-pro-preview heard something other than the script: listen closely. ? = only the first one misheard. Transcription varies a little between runs, so these are hints, not verdicts.</p>
${groups.map(section).join("")}
<script>
  let current;
  for (const b of document.querySelectorAll("button[data-src]")) {
    b.addEventListener("click", () => {
      if (current) { current.audio.pause(); current.button.classList.remove("playing"); }
      const audio = new Audio(b.dataset.src);
      current = { audio, button: b };
      b.classList.add("playing");
      audio.onended = () => b.classList.remove("playing");
      audio.play();
    });
  }
</script>
</body></html>
`);
}

async function main() {
  loadEnv();
  const at = args.indexOf("--limit");
  const limit = at >= 0 ? Number(args[at + 1]) : Infinity;
  const todo = jobs.filter((j) => args.includes("--redo") || !existsSync(join(outDir, j.file))).slice(0, limit);
  console.log(`${jobs.length} clips, ${todo.length} to render.`);
  if (args.includes("--dry-run")) {
    for (const j of todo) console.log(`  ${j.file}`);
    return;
  }
  for (const g of groups) mkdirSync(join(outDir, g.id), { recursive: true });
  let done = 0;
  const failed = [];
  await pool(todo, 3, async (j) => {
    try {
      writeFileSync(join(outDir, j.file), await speakLine(j.text, j.voice, j.style));
    } catch (error) {
      failed.push(`${j.file}: ${scrub(error.message)}`);
      if (error instanceof QuotaError) throw error;
    }
    done += 1;
    if (done % 5 === 0 || done === todo.length) console.log(`  ${done}/${todo.length}`);
  }).catch((error) => {
    if (!(error instanceof QuotaError)) throw error;
    console.log("Stopped: the daily limit is reached. Run it again tomorrow, or after moving the key to a paid tier.");
  });
  writePage();
  if (failed.length) console.log(`Failed:\n  ${failed.join("\n  ")}`);
  console.log(`Page: ${join(outDir, "index.html")}`);
}

main().catch((error) => {
  console.error(scrub(error.message));
  process.exit(1);
});
