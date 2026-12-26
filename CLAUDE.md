# 말벗 (Malbeot): project guide

## What this is
A creature-collecting RPG for relearning Korean (A2 → high B1), for two players: Rob and his wife. Both are
native English speakers whose Korean has gone rusty. 1942, occupied Korea, real history plus magic: a spirit lives only
as long as someone says its name. Warm and funny most of the time, sad in a few places.

**The full design doc is not in this repo, on purpose.** The repo is public and the doc is full of story spoilers, which one of
the two players may want to avoid. Rob has it: if a plan leaves a design question open, ask him rather than guessing. If he
gives you a copy, keep it at `docs/DESIGN.md`, which git ignores, and never commit it. Never put story spoilers in commit
messages, PR titles, the README or the running game's menus.
The current job is always the lowest-numbered unfinished file in `docs/plans/`. **`docs/ROADMAP.md`** has the order of everything, the rules
all plans share and how the game teaches. Where it differs from the design doc, the roadmap wins.

## Pillars
1. Fun first. A battle must be good with the sound off, before any Korean is counted.
2. Nothing new to learn except Korean. If a rule needs explaining, simplify the rule.
3. Listening leads. Understanding helps; misunderstanding is never punished.
4. No timers on answers, no streaks, no scolding.

## Tech
- Vite + TypeScript + Phaser 3, Vitest. Plain DOM overlays are fine for text panels.
- Target: a laptop browser, 1280×720 canvas, keyboard and mouse. No phone support.
- Pixel art is drawn at 3× with nearest-neighbour scaling (`pixelArt: true`), so a battle screen is about 427×240 art pixels.
  Never scale a sprite by a fraction. Text uses Noto Sans KR (bundled, not from a CDN), never a pixel font.
- Rules live in plain TypeScript with no Phaser or DOM, take a random source as an argument, and are unit tested.
- **All Korean lives in `/content` as JSON, never in code.** Adding a spirit or a move must not need a code change.
- `npm run check` (tests + build) must pass before every push.
- Rob's other game, https://github.com/rgleic01/bladz-i-zgin (public), has working modules worth copying: synthesized
  sound effects (`src/audio/sfx.ts`), browser speech with a recorded-audio manifest (`src/audio/speech.ts`,
  `scripts/audio/`), scene and panel conventions, `docs/DEPLOY.md`. Its battle rules are different: do not copy those.

## Art
- `docs/ART_DIRECTION.md` first. Everything is generated: `python3 scripts/art/export.py` writes `public/assets`.
  Never edit the PNGs by hand, and don't restyle the art without asking Rob.
- Our own creatures only. Nothing that resembles an existing game's characters, names, screens or music.

## Korean
- Natural, modern, standard Korean. No Japanese to read or learn.
- The players can't always spot a mistake, and there is no native reader. Do not write or change Korean lines yourself:
  if one is missing, use `"ko": "TODO"` plus the English and list it in `docs/SESSION.md`. The content session writes it.
- Particles go through one helper ({A:이/가} and so on), tested against `particleTests` in `content/battle/script.json`.

## Working style
- Read `docs/SESSION.md` at the start and keep it current after every step.
- Small steps. Run the game and look at it (a screenshot, not just the tests) after each one.
- Commit after every working change with a clear message.
- Content and art arrive as PRs from `content/*` and `art/*` branches. Review and merge them.
- Keep this file short.
