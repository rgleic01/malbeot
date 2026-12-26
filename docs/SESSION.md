# Session log

**Now:** plan 03 steps 1–4 are on main (Rob played step 1: "plays well", 26 Dec 2026; steps 2–3 merged after).
**Step 4, growing up, is built: the plan says stop and show Rob.** Try it: `?dev=forest`, the panel's "Learn / grow
on next win" puts your front spirit one XP short (press it until it says 16 for a kitten), then win a fight.
It follows docs/reference/clip-evolution.mp4: "어? 노랑이가 이상하다…", the world dims, the rival leaves, the spirit
turns to light with slow rays behind it, the outline flickers between the two shapes, slow then quick, a held breath,
a flash, the new form lands and the ground jumps. Esc during the change: "그대로 있어!", it settles back and asks again
at the next level. Then "노랑이가 자랐다! 개호주가 되었다!", you hear the new name and pick its spelling (only one
spelling until the content session writes three for each grown form), it answers either way, and its book page opens.
Moves, breath and personality carry over. Only the kittens can grow now (at 16); 밤송이 and 솔방울's grown forms grow
as soon as their art and spirits.json entries arrive, with no code change.

**Step 2 (merged):** The rules with tests, the save, the balance table:
- Pay: 4 × foe level × chain × owner (1.5, 정호's spirits) × grown (1.3/1.6) × gap (+20% a level above you, up to
  double). The next level costs level × (6 + level). A line under the XP says when the gap or the chain helped.
  After a win, 10% health back (was 20%).
- 숨 (breath): shown as 12/15 by each move, red when low; an empty move greys out and says 숨이 차다. Soup (and
  waking at the inn) refills it. Opponents never run out. The "breath" tip fires when a move is down to 3.
- Four troubles in the engine (sleepy, upset stomach, numb, burned), one at a time; an upset stomach stays until soup.
  A charm on a spirit in trouble × 1.2. **No move causes the new three yet**: the ~20 new moves come with step 3.
- Six personalities (±10%, never health): wild spirits get a random one, the kittens and what they grow into their own
  (노랑이 brave, 풀쾡이 hasty, 고등어 easy-going), 정호's kitten its own, his others random.
- The answer log: every clue line, shout and name, right / wrong / heard, and whether English was showing.
- Save version 2, migration tested on a plan-02 save (and played: a v1 save loads, migrates, fights, saves).
- Dev panel: evening/night, breath, trouble, personality for the front spirit, jump to a goal, all tips.
- `npm run balance` ends with plan 03's table. Within the plan's ±10: first trip 7/7/5 fights (4–8), three friends
  14 (17) and 10 (13), level 6→8 in 8 (8), personalities 39–59% (45–55; a faster twin always moves first), sleepy 73%
  and numb 80% (65–85). **At the top edge: an opening upset stomach or burn wins 95% (65–85)**; burn is "as now" in the
  plan, so I left both at 1/16 a turn. Night grass and the people print "later" until steps 5–6.

**Step 3 (merged):** learning moves. `learns` in spirits.json (kittens at 10 and 16, forest
spirits at 8 and 12). After a win a new move goes into a free slot, or a panel asks which move makes room (the plain
hit is always kept; "not now" is fine, with a tip saying the inn can swap later). 에일로이's menu has a new "change
moves" line: the team list, Enter, then M swaps in any move that friend once knew. Wild, caught and 정호's spirits know
their plain hit and the newest three for their level. The spirit page now shows personality (▲/▼), breath and "learns
X at level N". **The 15 moves whose id starts with `p_` are my placeholders** (numbers and English only) so learning and
the troubles can be played; the content session should replace them. Each forest spirit learns a trouble trick at 8
and a 60-power hit at 12; the kittens learn their grown form's typed move at 10 and a 55-power hit at 16. 정호 is
unchanged by it (balance 48/100/72% as before). Not yet: growing up (step 4, then stop and show Rob).

Earlier today (plan 02 polish, while Rob was out): the old broom became a once-only wild fight with 몽당빗자루;
a closed browser between a lost fight and waking up now wakes you at the inn; the jars never leave only worn-out
spirits on the team; soup heals the jars too; hunt decoys are always a different spirit from the target; team and
jars rows keep long names on one line. PR #4 (roadmap, plans 03–05) merged.
Voices: 에일로이 = Leda, clue = Achernar (Rob, Dec 2026). Render, 26 Dec 2026: 139 of 171 lines are recorded; the
Gemini daily limit (100) stopped the rest. The 7 book pages wait for Rob to pick the `book` voice.
`npm run audio:check` on the new clips: 9 "probably fine" (one model heard them right), 18 heard differently by both.
Most of those are the transcribers, not the voice (이 애 → 얘, 쓱쓱 → 슥슥, 네 → 내). **Re-roll these 13 next time
(delete each mp3, then `npm run audio`, then `npm run audio:check`)**, because a misheard word changes the meaning:
aloy 또 데려왔어 (heard 내려왔어), 여섯까지만 (여섯 가지만), 정호를 이겼어 (정우/종호), 티오! 여기 국밥 (이모);
clue 까치 (같이), 깍깍, 낙엽만 보면, 다리 옆에 있어요, 물가에 있어요 (불가했어요), 반딧불이 (단디뿌리),
소나무에서 떨어진 애예요; jeongho 둘만 오면 (하면), 우아, 졌다 (좋다). Then about 45 requests in all: one day.

**Answered (Dec 2026):** the soup-run balance row stays as the plan has it; revisit only if the forest feels too easy.

**Was for Rob:** the balance row "wins in a row on one bowl of soup" doesn't land. Using the plan's rules as written, my
kitten-alone runs by the inn go 55 / 60 / 60 (the cap) against the plan's 13 / 10 / 6: with XP on, the kitten
outgrows level 4–5 spirits and never stops. With XP off and a simple greedy player it is 15 / 24 / 9, the closest,
but in the wrong order. Every other row lands (wild fight 4.2 turns, 6→8 in 8 or 6 fights, the charm table exactly,
정호 alone 0–7%, with a team 80–100% / 99–100%). I haven't changed any number. Is there a rule I'm missing (e.g. the
20% heal being of what was lost, or the run being the walk out through all patches)?

## Missing or doubtful Korean
- **Plan 03 step 1 lines, all `"ko": "TODO"` with English (the game shows the English in italics and says nothing):**
  `content/forest/goals.json` (8 goals), `content/tips.json` (18 tips), `content/forest/script.json` → `menu`
  (settings, talkSpeed, wordsWhen, wordsNow, wordsSecond, wordsAsk, helpKeys, helpTypes, helpTips, helpNoTips,
  strongVs, weakVs) and → `team` (xp, moves, isFirst). `menu.help` is 도움말, as the plan names it.
- **Plan 03 step 2 (on the branch):** `content/battle/script.json` → `messages` gotSleepy, gotStomach, gotNumb,
  stomachTick, dozing, numbLost, woke (TODO); outOfBreath is 숨이 차다 from the plan. `content/forest/script.json` →
  `battle` xpGap, xpChain (TODO). `content/battle/personalities.json` has the six names as the plan gives them.
- **Plan 03 step 4:** `content/forest/script.json` → `grow`: stayed, call, answered (TODO). odd and grew are copied
  from the reference clip, stay ("그대로 있어!") from the plan: please check. **Grown forms need `spellings`** (three
  each: gaehoju, salkwaengi, mulbeom, and the stage-3 forms) for the name pick after growing up.
- **Plan 03 step 3:** `content/forest/script.json` → `learn` (8 lines) and `you.moves`; `content/tips.json`
  → learnFull; the 15 `p_` placeholder moves in `content/battle/moves.json` need names (and may be replaced outright).
- `content/forest/clues.json`: each line can now take `"key": [...]`, the words that decide it (plan 03). Until then a
  where line lights its place's name and a who line lights nothing.
- The inn's tall white cat is now 티오 (was 태오), Rob's call, Dec 2026. Every particle is unchanged (both end in a
  vowel). The content session may want to glance at the 10 lines that name him in `content/forest/script.json`.
- `content/forest/clues.json` still says `"reviewed": false`.
- `content/forest/script.json` → `menu.gameTitle`: added by me as 말벗 / Malbeot (the game's own name, for the title
  screen; nothing else in the content named it). Please confirm or replace.

## Questions for Rob
- An opening upset stomach or burn wins 95% against an equal (plan: 65–85%). Lower both to 1/20 a turn, or leave it?

## Notes
(newest first)
- **Plan 02: the evening played through** with all three kittens (title, pick, first fight, forest, catching the good
  match and a 두꺼비, three sound hunts picking right, wild fights to 8/7/6, soup, 정호). All three beat 정호.
  Fixed on the way: `?dev=forest` used to put the arena in plan 01's dev mode, so a new game never reached the forest.
  **정호 balance, for Rob:** the plan's table lets the simulated player send out the best match for free. In the
  game you open with your first spirit and a swap costs the turn. `npm run balance` now also plays it the game's way
  (team 8/7/6): swapping to the better match and ignoring shouts, 노랑이 48%, 풀쾡이 100%, 고등어 76%; reading two
  shouts in three, 98–100%; never swapping by choice, 91–100% either way. So 노랑이 can lose to 정호 if you swap
  in 솔방울 against his 두꺼비 and ignore the shouts. That's inside the plan's spirit (listening wins), but below its
  58–99% line. Not changed; ask Rob.
- **Plan 02: forest dev panel.** `?dev=forest` opens the normal title (plain `?dev` is still plan 01's arena); in the
  forest, ` (backquote) shows the panel (`src/ui/forestDev.ts`): jump to a patch, force the next spirit (level, 별난;
  also the next hunt's target, via `Rustling.force`, tested), set chain/charms/team level, add any spirit (team or
  jar, with its book page), catches normal/always/never, an overlay with walls in red and each spot's spirit
  (✓ = hunt target), wipe the slot.
- **Plan 02, step 8: 정호 at the shrine.** `src/rules/shrine.ts` (tested): his team (두꺼비 8, then `counterpick[kitten]` 9;
  after you've beaten him both at your best level, jars included) and "bring a friend" (team of 2+). The wild scene
  has a match mode: shouts and stances as in plan 01 (H works), his spirits one after the other (`Battle.swapRival`
  restarts the turn count so shouts stay on the beat), charm and run greyed out, XP per spirit without the chain.
  Fixed on the way: backing out of the move list used to begin a new turn (rerolled the wild move; in a match it
  would have skipped a shout). In the forest: E facing 정호 (you can no longer walk through him). Alone → `alone`;
  first time `arrive` (once, flags.met) then `start`; beaten → `again`. Win → `youWin`/`againYouWin`, flags.jeongho;
  the first win removes the branches (flags.shortcut, `shortcutOpen`). Loss → `youLose`/`againYouLose`, then you
  wake at the inn like any wipe-out. 에일로이 says `beatJeongho` once (flags.eggs). Looking at the shrine door adds
  his `door` line. Save flags met and eggs default to false for older saves. `docs/BATTLE_RULES.md` has the forest
  rules. Balance: 정호 with a team 80–100% ignoring shouts, 99–100% reading them (plan 58–99, 98+).
- **Plan 02, step 7: the sound hunt.** `src/world/hunt.ts` (tested): `planHunt` puts three spots in the patch, each on
  the grass tile nearest one of its landmarks; the target sits by the landmark the "where" line names. Chain 3+: a "who"
  line first. Chain 6+: a decoy shares the target's landmark, is a different spirit, and both show their sound words.
  Clue lines respect `from` and never repeat the last one. `chainAfter`: right +1, 별난 keeps it, wrong −1 (never to
  zero from 1). In the forest: the first catch unlocks it (a line says so); F by grass starts a hunt (ordinary spots in
  that patch go quiet), the three spots rustle in step, and the clue box at the bottom says it (voice `clue`, words a
  second later; R again, R twice slower; F stops). A bell line shows if one spot is 별난. Stepping on a spot moves the
  chain ("찾았다!" / "어? 다른 애가 나왔다."), then the fight; walking 16 tiles away ends it quietly. The chain shows top left
  ("N번 연속"). Sound words in the grass now use the clue voice too (wild spirits have no voices of their own).
  `scripts/audio/lines.mjs` now collects the forest: 정호's and 에일로이's lines, every clue, each wild spirit's name
  and sound word (voice clue), and book pages (voice book, not cast). Fixed: the tab notice showed raw markup
  (`noticeHtml`).
- **Plan 02, step 6: the team, the inn and its cats.** Rules: `toFront`, `toJar` (never the last one), `fromJar`
  (never a seventh), tested. `ui/team.ts` is one list for three uses: C opens the team (Enter puts one at the front;
  it shows charms and the tab), E on the jars moves friends between the team and the jars (← →), and in a fight
  "누가 나갈까?" chooses who goes out: swapping costs the turn (the kitten sulks when it's swapped out), and when one is
  worn out you choose the next (straight away if only one is left). `scenes/inn.ts`: E on the platform talks to
  에일로이 (her three first lines once, then a random greeting; she notices a newly caught friend and, with a full
  table and jars in use, says so); then soup / 티오 / goodbye. Soup: 티오 runs the bowl to the platform and back,
  everyone is healed, charms go back to ten (she says so only if they were short), one more bowl on the tab, saved.
  티오 hides behind the rice chest whenever you face his way within nine tiles, and creeps out (slowly) about a second
  after you look away; E on the chest reads one of his lines. Save: `flags.aloy` and `innFriends` added with defaults,
  so old version-1 saves still load (tested). A 350 ms beat after a conversation ends stops the closing Enter from
  starting it again. Voices: `audio-audition/` has 에일로이 (Leda, Aoede, Despina, Kore) and the clue voice (Achernar,
  Vindemiatrix, Iapetus, Gacrux); Sulafat was left out of 에일로이's list because it is already the move voice. The
  daily Gemini limit (100) stopped two clips: `clue/name` for Iapetus and Gacrux. The transcriber misheard the shouted
  "티오!" in every 에일로이 voice and 구르는 in every clue voice: listen closely to those.
- **Plan 02, step 5: the catch and the book.** `scenes/catchFx.ts`. Charm (2): the line, then the paper (a generated
  yellow 부적 with a cinnabar border) slides along the ground to lie between the two spirits. The world goes quiet: a
  dark veil, the front grass and your spirit dim, the name plate goes. The name is spoken (voice `clue`, browser voice
  until it is cast) and you pick it from the three `spellings` (1–3, R hears it again); right: it turns to look, wrong:
  it tilts its head, nothing more. The panel hides; the name writes itself on the paper one syllable at a time, each
  with a drum beat (heavier as it goes), a small thump of the ground, a lean closer, a breath; a held breath before
  the last. Caught: it steps onto the paper, flashes, becomes a drawing of itself (its frame turned into ink lines on a
  paper cut-out, `inkTexture`), holds a second, settles into the paper 2×, 1×, and the paper slides back to you.
  Breaks free (more often late than early): it springs back, the ink runs (blur and drip), "so close!" when it was on
  the last syllable; the charm is spent and the spirit takes its turn (`round` with a null move). The odds are
  `catchChance` from the plan. A catch pays XP like a win, joins the team or a jar, and its first catch opens its page
  (`ui/book.ts`): picture at 2×, name, sound word, the page line, how often it's seen, the 별난 line, read aloud in the
  `book` voice (not cast: browser voice). B in the forest opens the whole book (← →, R, B). The kitten sniffs the
  newcomer. Frames: `docs/reference/catch-sequence.png`. Dev: `game.scene.getScene('wild').forceCatch = true/false`.
- **Plan 02, step 4: rustling and wild fights.** No new PRs before it. `src/world/rustle.ts` (tested): coming within 4
  tiles of a patch's grass wakes one spot (two, 40% of the time) on your screen, at least 2 tiles from you; it waits
  until you step on it or walk 16 tiles away; after a fight the patch rests 8 steps. `rustleView.ts` shows it: the grass
  shakes, leaves jump, sometimes a glint (gold for 별난, which also rings a faint bell); the rustle is panned and louder
  as you get closer; the sound word is spoken, then written over the grass a second later (straight away when muted).
  The kitten stands and faces the nearest spot instead of sitting. Stepping on a spot: the grass bursts, a stroke of ink
  wipes across (`ui/inkWipe.ts`), and the spirit drops onto the battle screen as the ink lifts (about 0.9 s).
  `WildScene`: the panel asks fight / charm / swap / run (1–4); the move list goes back with Esc. Charm is greyed until
  step 5, swap until there is someone to swap to. Running always works. A win gives XP (shown), levels, 20% health back,
  and the kitten struts; if your spirit is worn out the next able one comes out; if all are, you wake at the inn to
  에일로이's lines. The forest sleeps during the fight and keeps your place; the save is written after every fight.
  Engine: `round()` takes a null move for a turn spent on something else; `Battle` takes ready-made fighters.
- **Plan 02, step 2: the forest.** Merged PR #2 (art: 두꺼비, 까치, 반딧불이, the inn cats) and PR #3 (all the forest's
  Korean). `content/forest/layout.txt` is the map (72×54 tiles; legend in `map.json`), drawn once by a throwaway
  generator and edited by hand since. `map.json` lists the five patches with their levels and landmarks; a test checks
  every patch has three different landmarks on its screen, never water and bridge together, that the way home is
  shorter than the way out, and that the shortcut makes it much shorter again. The loop: west from the inn, over the
  plank bridge, through the chestnut grove to the shrine; home down the east side over three one-way ledges, past the
  spring. The shortcut runs down the middle over stepping stones, shut by branches at both ends until you beat 정호.
  The inn is a 주막 with its yard outside (platform, jars, rice chest), so there is no indoor scene.
  `scripts/art/forest_map.py --build` paints `public/assets/forest/` (ground, water frames, atlas, scene.json); trees
  are only as tall as the blocked rows behind them, so none hides a path; a tree you walk behind goes see-through.
  `walkers.py` writes the map-size people and cats (`public/assets/walkers/`): you, 정호, the three kittens (walk in
  four directions, sit), 에일로이 on her bolster and 티오 peeking over the rice chest, drawn from the markings in
  ART_DIRECTION.md. Full map: `docs/reference/forest-map.png`.
  Game: a title screen with two slots (a new one asks your name, then the kitten pick and first fight as in plan 01,
  then a fade to the inn where 정호 says he'll wait at the shrine and runs off); `ForestScene` walks on the grid
  (160 ms a tile, 95 with Shift, a tap always takes one step, the next key is buffered), the kitten takes the tile you
  just left and sits when you stop, ledges are jumped, E reads a landmark's `look` line, the shrine is locked, Esc
  saves and goes back to the title. The save (`src/state/save.ts`) has a version and a migration test from day one; it
  is written on arrival, every 8 s of walking, and on Esc. `?dev`, `?test` and `?arena` still open plan 01's screen.
- **Plan 02, step 1: the forest still** (`~/artvenv/bin/python scripts/art/forest_map.py --still <out.png>`). One screen,
  27×15 tiles: a path, a patch of 억새 (silver grass) with its three landmarks (a mossy rock, a big maple, the stream), a
  persimmon tree, pines and maples, you facing the camera and 노랑이 sitting beside you. The ground follows the Polish
  game's method (an ASCII layout turned into soft shapes, light + colour ramp, ordered dither), with our own palette:
  the darkest step of every ground ramp leans ink blue, so shade reads as evening air, and a final dusk pass cools
  the shadows and sinks the edges. Fixed twice after looking: (1) stair-stepped stream, flat navy water, a block of
  wheat-yellow grass, daylight; (2) blotchy sky reflections, repeated bushes, pancake pines, box-bottomed grass clumps.
  The art scripts need a Python with numpy, scipy, Pillow, opencv and cairocffi (`~/artvenv`, see ART_DIRECTION.md);
  `export.py` rebuilds every existing PNG pixel for pixel in it.
- **Plan 01 signed off (2026-12-25).** Rob is the only tester. The five questions at the end of the plan: all good.
  "One more" after the giants stays as it is.
- **Move hints.** Each move in `moves.json` has a `hint`: one English line saying what it does, shown at the bottom of
  the move panel for the highlighted move, whether or not T is on (it explains a rule, it doesn't translate). The move
  rows are 4 px shorter to make room. A test keeps every move hinted and under 90 characters so the line fits.
- **Giants: decided (2026-12-25).** Rob played to the giants and is fine with the fight being a near-certain loss ("a
  tough battle"), so the balance stays as built: same rules, level 45 against his counterpick.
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
