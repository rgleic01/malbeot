# Session log

**Now:** plan 01 is built and played. All three kittens went from picking to the giants with the sound off; a short
sound-on run (with Rob's OK) confirmed effects and the ko-KR voice start. Waiting on Rob and his wife to play it and
answer the five questions at the end of the plan.

## Missing or doubtful Korean
(none yet)

## Questions for Rob
- **"One more" after the giants** goes back to a kitten rematch (the giants are one menu pick away again). Should it
  replay the giants instead?
- **The giants can't be won.** `npm run balance` at level 45, your final form against his counterpick, he plays properly:
  you win 0% ignoring the shouts and 0–3% even reading every one. The rules say "same rules", so it is built that way
  for now. Options: give the player a few levels, let shouts come more often in this fight, or let it be a glorious loss.

## Notes
(newest first)
- Ground shadows: the reference screens have a stepped oval of shade under every fighter, which my first screen-1
  comparison missed. Now drawn in code (no new image), matched to all three screens in size and colour.
- **Testing is silent.** `?mute` in the address turns off the effects and the voice for that visit: no audio context
  is made and speech is never started (headless Chrome can still use the Mac's own voices). M can't undo it and it
  isn't saved. `scripts/shot.mjs`, `play.mjs` and `record.mjs` always add it. Sound-on checks: ask Rob first, keep short.
- W is "up" in the menus (WASD) and the dodge stance on shout turns. In battle the move grid uses arrows, A/D, S
  and 1–4, so W only means the stance there. Worth a look if it trips anyone up.
- Turns play in 3.4–4.9 s (the plan's limit is 5); the move animation starts while its name is still typing.
- Dev URLs: `?dev` (any two spirits, levels, rare, brain, shouts, damage sums), `?test=<fx>` (one effect looping),
  `?slow=4` (quarter speed for recording).
- Can't-lose rule, read as: the first blow that would finish you leaves 1 health; after that his attacks do 1 but
  never take the last point.
- `npm run balance` runs `tools/duel.mjs` through tsx on `src/rules/engine.ts`. Its numbers match the table in
  BATTLE_RULES to within 2 points. It also prints a new line for the giants.
