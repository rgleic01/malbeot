# Session log

**Now:** plan 01, the battle prototype. Rules engine done and tested; next, the static battle screen.

## Missing or doubtful Korean
(none yet)

## Questions for Rob
- **The giants can't be won.** `npm run balance` at level 45, your final form against his counterpick, he plays properly:
  you win 0% ignoring the shouts and 0–3% even reading every one. The rules say "same rules", so it is built that way
  for now. Options: give the player a few levels, let shouts come more often in this fight, or let it be a glorious loss.

## Notes
(newest first)
- Can't-lose rule, read as: the first blow that would finish you leaves 1 health; after that his attacks do 1 but
  never take the last point.
- `npm run balance` runs `tools/duel.mjs` through tsx on `src/rules/engine.ts`. Its numbers match the table in
  BATTLE_RULES to within 2 points. It also prints a new line for the giants.
