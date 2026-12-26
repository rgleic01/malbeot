// Plan 03's balance table ("Numbers"). The real engine with a simple player who uses his strongest attack and doesn't swap.
// Rows that need later steps (night grass, the four people) print "later" until those steps are built.
import { moves, personalities, spirits } from "../src/rules/content.ts";
import { randomMove, legalMoves, makeFighter, round, seeded, strongestMove } from "../src/rules/engine.ts";
import { addXp, healAfterWin, maxHp, memberFighter, pickRustler, settle, shareXp, wildFighter, xpFor } from "../src/rules/wild.ts";
import { fullBreath } from "../src/rules/engine.ts";

const rnd = seeded(2027);
const K = ["norangi", "pulkwaengi", "godeungeo"];
const name = (id) => spirits[id].ko;
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const pct = (n, d) => `${Math.round((100 * n) / d)}%`;
/** The simple player: his strongest attack, else whatever he has. */
const simple = (x, y) => strongestMove(x, y) ?? legalMoves(x)[0];
// Wild spirits pick at random, as in the game (WildScene: brain "random").
const wild = (x) => randomMove(x, rnd);
const member = (id, level) => ({ id, level, xp: 0, hp: maxHp({ id, level }), rare: false, breath: fullBreath(id), trouble: null });
const row = (label, value, plan) => console.log(`${label.padEnd(64)}${value}   (plan: ${plan})`);

/** One wild fight; health, breath and trouble carry. */
function fight(m, r) {
  const a = memberFighter(m), b = wildFighter(r);
  let t = 0;
  while (a.hp > 0 && b.hp > 0 && t++ < 80) round(a, b, simple(a, b), wild(b, a), rnd);
  settle(m, a);
  return a.hp > 0;
}
const typedOut = (m) => Object.entries(m.breath).some(([id, n]) => moves[id].power && n <= 0);

console.log("\n── A team worth raising (plan 03) ──\n");

{
  // First trip out: kitten alone at 6 in the evening grass by the inn, XP on. Until a quarter health or worn out.
  let line = "";
  for (const k of K) {
    const runs = [];
    for (let i = 0; i < 300; i++) {
      const m = member(k, 6);
      let n = 0;
      while (n < 60) {
        const r = pickRustler([4, 5], 0, rnd);
        n++;
        if (!fight(m, r)) break;
        shareXp([m], new Set([0]), r.level, 0);
        healAfterWin([m], new Set([0]));
        if (m.hp <= maxHp(m) / 4 || typedOut(m)) break;
      }
      runs.push(n);
    }
    line += `  ${name(k)} ${avg(runs).toFixed(1)}`;
  }
  row("first trip, kitten alone at 6, grass by the inn, XP on", line, "4 to 8 fights");
}

/** Three friends at `level` on one bowl, grass one or two levels below, XP off; the front one fights until it's at a quarter. */
function bowl(level, stop = 0.25) {
  const runs = [], outs = [];
  const teams = [["norangi", "solbangul", "dukkeobi"], ["pulkwaengi", "mikkuraji", "solbangul"], ["godeungeo", "banditbul", "dukkeobi"]];
  for (let i = 0; i < 300; i++) {
    const team = teams[i % 3].map((id) => member(id, level));
    let n = 0, out = false;
    for (;;) {
      const front = team.findIndex((m) => m.hp > maxHp(m) * stop);
      if (front < 0 || n > 200) break;
      const r = pickRustler([level - 2, level - 1], 0, rnd);
      n++;
      fight(team[front], r);
      if (team[front].hp > 0) healAfterWin(team, new Set([front]));
      out ||= team.some(typedOut);
    }
    runs.push(n);
    outs.push(out ? 1 : 0);
  }
  return `${avg(runs).toFixed(0)} fights, a move out of breath in ${pct(outs.reduce((s, x) => s + x, 0), outs.length)}`;
}
row("three friends at 8 on one bowl, grass 1–2 below, XP off", bowl(8), "about 17, and one move out of breath");
row("the same at 14", bowl(14), "about 13");
row("  (at 8, each fights until worn out)", bowl(8, 0), "");
row("  (at 14, each fights until worn out)", bowl(14, 0), "");

{
  const out = [];
  for (let i = 0; i < 400; i++) {
    const m = member("norangi", 6);
    let n = 0;
    while (m.level < 8) {
      addXp(m, xpFor([5, 6][n % 2], m.level, 0));
      n++;
    }
    out.push(n);
  }
  row("level 6 to level 8 (foes at 5–6)", `${avg(out).toFixed(0)} fights`, "8");
}
row("night grass from level 9 to 14", "later (step 6)", "28, or 14 with a chain of about five");

{
  // An opening trick that causes each trouble, then both use their strongest attack: twins at level 10.
  let line = "";
  for (const trouble of ["sleepy", "stomach", "numb", "burn"]) {
    moves["__open"] = { ko: "", en: "", type: null, fx: "swat", trouble };
    let w = 0;
    const N = 1500;
    for (let i = 0; i < N; i++) {
      const k = K[i % 3];
      const a = makeFighter(k, 10, "player"), b = makeFighter(k, 10, "rival");
      round(a, b, "__open", simple(b, a), rnd);
      let t = 0;
      while (a.hp > 0 && b.hp > 0 && t++ < 80) round(a, b, simple(a, b), simple(b, a), rnd);
      w += a.hp > 0 ? 1 : 0;
    }
    delete moves["__open"];
    line += `  ${trouble} ${pct(w, N)}`;
  }
  row("a trouble as the opening move against an equal", line, "wins 65–85%");
}

{
  let line = "";
  for (const p of Object.keys(personalities)) {
    let w = 0;
    const N = 1500;
    for (let i = 0; i < N; i++) {
      const k = K[i % 3];
      const a = makeFighter(k, 10, "player", { personality: p }), b = makeFighter(k, 10, "rival");
      let t = 0;
      while (a.hp > 0 && b.hp > 0 && t++ < 80) round(a, b, simple(a, b), simple(b, a), rnd);
      w += a.hp > 0 ? 1 : 0;
    }
    line += `  ${p} ${pct(w, N)}`;
  }
  row("a personality against its plain twin", line, "wins 45–55%");
}
row("the child, the herb woman, the taffy seller", "later (step 5)", "see the plan");
