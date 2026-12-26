// The forest's balance table (plan 02, "Numbers"). Plays wild fights, soup runs and 정호 at the shrine with the game's
// own rules (src/rules/engine.ts and src/rules/wild.ts). `npm run balance` runs it after the plan-01 tables.
import { counterpick, spirits, types } from "../src/rules/content.ts";
import { copyFighter, greedyMove, legalMoves, makeFighter, randomMove, round, seeded, shoutMove, RULES } from "../src/rules/engine.ts";
import { movesAt, addXp, catchChance, healAfterWin, maxHp, memberFighter, pickRustler, shareXp, wildFighter, xpFor } from "../src/rules/wild.ts";

const rnd = seeded(2024);
const greedy = (x, y) => greedyMove(x, y, rnd);
/** Short random playouts of each move against a greedy foe: the same simulated player as tools/duel.mjs. */
function smart(x, y, foe = greedy, n = 16) {
  let best = null, bv = -Infinity;
  for (const m of legalMoves(x)) {
    let w = 0;
    for (let i = 0; i < n; i++) {
      const a = copyFighter(x), b = copyFighter(y);
      round(a, b, m, foe(b, a), rnd);
      let t = 0;
      while (a.hp > 0 && b.hp > 0 && t++ < 30) round(a, b, greedy(a, b), foe(b, a), rnd);
      w += a.hp > 0 ? 1000 + a.hp : -b.hp;
    }
    if (w > bv) (bv = w), (best = m);
  }
  return best;
}
const wildBrain = (x) => randomMove(x, rnd);
const PATCH = { inn: [4, 5], bridge: [5, 6], top: [6, 7] };
const name = (id) => spirits[id].ko;
const K = ["norangi", "pulkwaengi", "godeungeo"];

/** One wild fight; the member's health carries. Returns { win, turns }. */
function wildFight(m, r) {
  const a = memberFighter(m), b = wildFighter(r);
  let t = 0;
  while (a.hp > 0 && b.hp > 0 && t < 60) {
    t++;
    round(a, b, smart(a, b, wildBrain), wildBrain(b), rnd);
  }
  m.hp = Math.max(0, a.hp);
  return { win: a.hp > 0, turns: t };
}

const pct = (n, d) => `${Math.round((100 * n) / d)}%`;
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

console.log("\n── The forest (plan 02) ──");

{
  const turns = [];
  for (const k of K) for (let i = 0; i < 200; i++) {
    const m = { id: k, level: 7, xp: 0, hp: maxHp({ id: k, level: 7 }), rare: false };
    turns.push(wildFight(m, pickRustler(PATCH.bridge, 0, rnd)).turns);
  }
  console.log(`\na wild fight, kitten at 7 (past the bridge)              ${avg(turns).toFixed(1)} turns   (plan: 3 to 4)`);
}

{
  let line = "";
  for (const k of K) {
    const runs = [];
    for (let i = 0; i < 150; i++) {
      const m = { id: k, level: 6, xp: 0, hp: maxHp({ id: k, level: 6 }), rare: false };
      let wins = 0;
      while (wins < 60) {
        const r = pickRustler(PATCH.inn, 0, rnd);
        if (!wildFight(m, r).win) break;
        wins++;
        shareXp([m], new Set([0]), r.level, 0);
        healAfterWin([m], new Set([0]));
      }
      runs.push(wins);
    }
    line += `  ${name(k)} ${avg(runs).toFixed(0)}`;
  }
  console.log(`wins in a row on one bowl of soup, kitten alone (inn)  ${line}   (plan: 13, 10, 6)`);
}

{
  const fights = (chainGrows) => {
    const out = [];
    for (let i = 0; i < 400; i++) {
      const m = { id: "norangi", level: 6, xp: 0, hp: 1, rare: false };
      let n = 0, chain = 0;
      while (m.level < 8) {
        const lv = PATCH.bridge[n % 2];
        addXp(m, xpFor(lv, m.level, chain));
        n++;
        if (chainGrows) chain++;
      }
      out.push(n);
    }
    return avg(out);
  };
  console.log(`level 6 to level 8 (foes at 5–6)                       ${fights(false).toFixed(0)} fights, ${fights(true).toFixed(0)} with a growing chain   (plan: 8, or 6)`);
}

{
  const ids = { often: "solbangul", sometimes: "mikkuraji", rarely: "mongdang" };
  const row = Object.entries(ids).map(([r, id]) => `${r} ${pct(catchChance(id, 0.25, false), 1)} → ${pct(catchChance(id, 0.25, true), 1)}`).join(", ");
  console.log(`charm at a quarter health, wrong name → right name    ${row}   (plan: 56→84, 40→60, 25→38)`);
}

/** 정호 at the shrine: 두꺼비 at 8 then his kitten at 9, both played properly, with shouts. Your team in order. */
function shrine(team, listen) {
  const mine = team.map(({ id, level }) => makeFighter(id, level, "player"));
  const his = [makeFighter("dukkeobi", 8, "rival", { moves: movesAt("dukkeobi", 8) }), makeFighter(counterpick[team[0].id], 9, "rival", { moves: movesAt(counterpick[team[0].id], 9) })];
  let me = 0, him = 0, turn = 0, guard = 0;
  /** Send whoever does best against his spirit: the type chart first, then level. */
  const pickMine = () => {
    const foe = his[him];
    const alive = mine.map((f, i) => [f, i]).filter(([f]) => f.hp > 0);
    const score = ([f]) => (types[f.type].strong.includes(foe.type) ? 2 : 0) - (types[foe.type].strong.includes(f.type) ? 1 : 0) + f.level / 100;
    alive.sort((a, b) => score(b) - score(a));
    return alive[0]?.[1] ?? -1;
  };
  me = pickMine();
  while (me >= 0 && him < his.length && guard++ < 200) {
    const a = mine[me], b = his[him];
    turn++;
    let mb = greedy(b, a);
    if (listen > 0 && turn % RULES.shoutEvery === 2) {
      mb = shoutMove(b) ?? mb;
      a.read = rnd() < listen;
    }
    round(a, b, smart(a, b), mb, rnd);
    if (b.hp <= 0) {
      him++;
      turn = 0;
      if (him < his.length) me = pickMine();
    }
    if (a.hp <= 0) me = pickMine();
  }
  return him >= his.length;
}

{
  const N = 200;
  let line = "";
  for (const k of K) {
    let w = 0;
    for (let i = 0; i < N; i++) w += shrine([{ id: k, level: 10 }], 0.0001);
    line += `  ${name(k)} ${pct(w, N)}`;
  }
  console.log(`\n정호, kitten alone at level 10, shouts ignored          ${line}   (plan: you never win)`);
  const GOOD = { norangi: "solbangul", pulkwaengi: "mikkuraji", godeungeo: "banditbul" };
  for (const [label, listen] of [["ignoring the shouts", 0.0001], ["reading two in three", 0.67]]) {
    let row = "";
    for (const k of K) {
      let w = 0;
      for (let i = 0; i < N; i++) w += shrine([{ id: k, level: 8 }, { id: GOOD[k], level: 7 }, { id: "dukkeobi", level: 6 }], listen);
      row += `  ${name(k)}+${name(GOOD[k])} ${pct(w, N)}`;
    }
    console.log(`정호, kitten 8 + good match 7 + 두꺼비 6, ${label.padEnd(20)}${row}   (plan: ${listen < 0.5 ? "58–99%" : "98%+"})`);
  }
}

/** As the game plays it: you open with your first spirit; when his spirit changes you may swap, which costs the turn;
 *  after a faint you choose for free. `swapPolicy` "never": you only change spirits when one faints. */
function shrineGame(team, listen, swapPolicy) {
  const mine = team.map(({ id, level }) => makeFighter(id, level, "player"));
  const his = [makeFighter("dukkeobi", 8, "rival", { moves: movesAt("dukkeobi", 8) }), makeFighter(counterpick[team[0].id], 9, "rival", { moves: movesAt(counterpick[team[0].id], 9) })];
  const score = (f, foe) => (types[f.type].strong.includes(foe.type) ? 2 : 0) - (types[foe.type].strong.includes(f.type) ? 1 : 0) + f.level / 100;
  const best = () => mine.map((f, i) => [f, i]).filter(([f]) => f.hp > 0).sort((a, b) => score(b[0], his[him]) - score(a[0], his[him]))[0]?.[1] ?? -1;
  let me = 0, him = 0, turn = 0, guard = 0;
  let checkSwap = swapPolicy !== "never";
  while (me >= 0 && him < his.length && guard++ < 300) {
    const b = his[him];
    turn++;
    let mb = greedy(b, mine[me]);
    if (listen > 0 && turn % RULES.shoutEvery === 2) { mb = shoutMove(b) ?? mb; mine[me].read = rnd() < listen; }
    let ma;
    if (checkSwap) {
      checkSwap = false;
      const k = best();
      if (k !== me && score(mine[k], b) > score(mine[me], b) + 1) { me = k; ma = null; }
    }
    const a = mine[me];
    round(a, b, ma === null ? null : smart(a, b), mb, rnd);
    if (b.hp <= 0) { him++; turn = 0; checkSwap = swapPolicy !== "never"; }
    if (a.hp <= 0) me = best();
  }
  return him >= his.length;
}
{
  const N = 200;
  const GOOD = { norangi: "solbangul", pulkwaengi: "mikkuraji", godeungeo: "banditbul" };
  for (const [policy, label] of [["swap", "swapping to the better match"], ["never", "never swapping by choice"]]) {
    for (const [listen, how] of [[0.0001, "ignoring the shouts"], [0.67, "reading two in three"]]) {
      let row = "";
      for (const k of K) {
        let w = 0;
        for (let i = 0; i < N; i++) w += shrineGame([{ id: k, level: 8 }, { id: GOOD[k], level: 7 }, { id: "dukkeobi", level: 6 }], listen, policy);
        row += `  ${name(k)} ${pct(w, N)}`;
      }
      console.log(`정호 as the game plays, ${label}, ${how}`.padEnd(64) + row);
    }
  }
}
