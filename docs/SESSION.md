# Session log

**Now:** plan 01 is built and played. All three kittens went from picking to the giants with the sound off; a short
sound-on run (with Rob's OK) confirmed effects and the ko-KR voice start. Waiting on Rob and his wife to play it and
answer the five questions at the end of the plan. All 40 spoken lines are now recorded with Gemini voices (T shows
English under the Korean).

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
- **Recorded voices.** Cast in `content/voices.json` (Rob liked every audition voice and left the casting to me):
  정호 Puck (the one young male voice of the four), move names Sulafat (the steadiest in the audition check),
  노랑이 Fenrir, 풀쾡이 Enceladus, 고등어 Umbriel. `npm run audio` renders anything new or changed to
  `public/audio` (48 kbps mono MP3, 40 files, 444 KB) and writes the manifest. A line with no recording, or a voice
  set to null, falls back to the browser voice. Checked silently: a played battle fetched the first word, 정호's lines
  and the move names from the manifest, and the browser voice was never used.
- **Transcription check (`npm run audio:check`):** gemini-3.8-flash writes down each clip without seeing the
  script, and gemini-3.1-pro-preview listens again to any mismatch. **Final result: all 40 match; no mismatches.**
  Getting there: the first take had 5 lines both models heard wrong (밥., 저기요., 덤불 덮치기, 물공 던지기,
  풀잎칼), plus 꽃보라 heard right by one only. Re-recording those fixed all but 밥., which came out as 파 / 팝 / 뺩
  in six takes with the "gruff and fierce" note. Changing 노랑이's note to "firm and clear rather than growled" fixed
  it first time. 고등어's note also asks that no syllable be swallowed (the audition's 저기요 lost its 요). The
  transcribers vary from run to run: in the last few runs 으스대기, 불씨, 깨물기 and the first intro line were each
  misheard once by the first model, and the second model always heard them right. Re-run the check after any
  re-record. To re-roll one bad clip, delete its mp3 (the manifest names it) and run `npm run audio`.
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
