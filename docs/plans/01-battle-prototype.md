# 01. A bare battle between two kittens

**The question this answers: is one battle fun enough that you want another straight away?** Nothing else gets built
until the answer is yes. There is no map, no catching and no saving here.

Look at `docs/reference/` first: `screen-1..3` are the target layout (1280×720), and the two clips show the feel. The clips
are older and smaller, so where they differ (names of moves, sizes), the screens and `content/` win.

## What to build
1. **Pick a kitten.** The three stand side by side, idling. Moving to one makes it hop and shows its line from `choose`.
   Confirm, and 정호's `intro`, his pick and `start` play. Kittens speak their `firstWord` when picked (use the `talk` frame).
2. **First fight**, as in BATTLE_RULES.
3. **The learning moment.** Your kitten reaches level 6 and learns its typed move, with a small flourish.
4. **Rematch**, with shouts. Then "one more" forever, or pick another cat.
5. **All grown up** (`grownUp`), unlocked after one rematch: the final form of your kitten against the final form of his.
   Screen shake on every step the giants take. This is the reward, so make it huge.

## The screen
- Backdrop: four layers in `public/assets/battle/forest-dusk` (428×240, drawn at 3×), from back to front: back, middle,
  ground, front. Give them a slight parallax when the camera shakes or pushes in. Fighters stand between ground and front.
- Sprites: `public/assets/spirits/<id>/normal.png` (and `rare.png`), one row of frames described in `sheets.json`. All face
  left, so mirror the player's. Player's feet at (106, 187), rival's at (318, 179), in art pixels.
- Idle: frames 0–3 at `idleMs`, blinking now and then with the matching `blink` frame. Start the two on different beats.
- Your status and moves share the bottom panel; the rival's plate is top right. Copy the reference layout and colours.

## Feel
This is the part that decides the prototype. An attack should read as: wind-up, lunge, **stop**, hit, settle.
- Wind-up about 120 ms back, lunge about 90 ms, a freeze of about 70 ms on contact, white flash for two frames, knock-back,
  camera shake scaled to damage, then the health bar drains over about 350 ms.
- Strong hits freeze longer and shake more. Weak ones get a dull thud and no shake.
- Each `fx` in `moves.json` has its own small effect made from particles and tweens: swat, ember, puff-up, shout, bite,
  leaves, crouch, glare, bump, splash, sleep, daydream, wildfire, blossoms, wave. No new image files needed. Make them funny:
  puff-up inflates 노랑이, bump squashes 고등어 flat, daydream floats a fish over his head.
- When a spirit is worn out it sits down slowly and droops. It never dies or vanishes.
- A whole turn should take under 5 seconds, and holding Space plays it at triple speed.
- Sound effects are synthesized. The fight must still be good with the sound off: test it that way.

## Korean
- All lines come from `content/battle/script.json`. Text is Korean; T shows or hides the English under it.
- Speak move names, 정호's lines and the shouts with the browser's ko-KR voice, behind the same interface the Polish game
  uses, so recordings can replace it later. If the browser has no Korean voice, say so once and carry on with text.
- For a shout, the voice comes first and the words appear a second later. H keeps the words hidden until you ask, for a
  harder game. R plays it again.
- After the turn, show the shout's English quietly in the message log, whatever the player chose.

## Controls
Arrows or WASD and Enter/Space, or the mouse. 1–4 pick moves, Q W E pick the stance, T English, H hide words, R hear again,
M mute, Esc back to the kittens. Show these on one small line at the bottom of the pick screen.

## Developer panel (`?dev`)
Pick any two spirits from `spirits.json`, their levels, `rare` colours, the rival's brain (random or proper), and shouts on
or off. Restart instantly. Show the damage sums in a corner.

## Order of work
1. Scaffold Vite, TypeScript, Phaser and Vitest, plus `npm run check` and `npm run balance` (`node tools/duel.mjs`).
2. The rules engine with tests: every example in `golden.json`, the particle tests, turn order, the shout, the can't-lose rule.
   Then make `tools/duel.mjs` play with this engine instead of its own copy of the rules, so there is only one set.
3. A static battle screen that matches `screen-1`. Compare screenshots before going on.
4. One complete attack (`swat`) with all the feel in it. **Stop and polish this one until it's satisfying**, then do the rest.
5. The flow from picking to rematch, then the shouts, then the giants, then the developer panel.

## Done when
- `npm run check` passes, and `npm run balance`, now using the real engine, stays within about 8 points of the table in
  BATTLE_RULES.
- You have played all three kittens from picking to the giants, with the sound off as well as on, and looked at screenshots
  of each screen.
- `docs/SESSION.md` lists anything odd, including Korean lines that felt wrong or were missing.

## What the two players will judge
- [ ] After the first fight, did you want another without being asked?
- [ ] Did nobody ask how it works?
- [ ] Did anyone laugh?
- [ ] Was the giants' fight worth the wait?
- [ ] With the sound off, was it still fun?

## Not now
Maps, walking, catching, types beyond the three kittens', evolution scenes, saving, teams, deployment.
