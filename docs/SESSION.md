# Session log

**Now (28 Dec 2026): plan 04, step 4: places.** Rob approved the village still and put `docs/DESIGN.md` on this
machine (git ignores it). Done so far: **the village map** (`content/village/layout.txt` + `map.json`, 60 × 48: the
school with its bell, home inside a stone wall with the jars and peppers, eight more houses behind twig fences, the well
under a big old tree, cabbages, paddies, the road from the forest in the north down to the station road in the south).
`python3 scripts/art/village_map.py --build` paints it into `public/assets/village/` (the forest painter's `paint()` and
a shared `write_pack()`). Every map is a folder in `/content` (`src/world/maps.ts`); a map.json can say which letters you
can walk on and its `exits` (step on one and you're on the other map). The forest has a new opening at the bottom, below
the inn, down to the village. The save has a new `place` field (old saves: the forest). ForestScene is now the scene
for every map: it restarts with the new map's pack, and the grass, the inn, the road people and 정호 only happen in the
forest; the cat only shows the way in the forest. `src/world/maps.test.ts`: exits lead somewhere real, there's a way back, you
can walk from every arrival to every exit, and nothing in the village you could stand on is cut off.
**The station** (`content/station/`, 40 × 18, `scripts/art/station_map.py`, pieces in `station_props.py`): the railway
across the top (not walkable; `:` is the grass beyond it, out of reach), a long platform with a stone kerb, a bench, a
lamp and a blank name board (no lettering on the map), the station building at the platform's west end with its ticket
window, a yard, and the road south to the village. You get off at `@` in the middle of the platform. Village ↔ station
by the road at the bottom of the village.
**Two rooms** (`content/home/`, `content/school/`, `scripts/art/room_map.py`, furniture in `room_props.py`): home is an
ondol room of oiled paper with paper doors on the back wall, quilts stacked, a chest with brass fittings, a low table
and an oil lamp; the school has a plank floor, glass windows, a clean blackboard, the teacher's desk, twelve desks, a
stove and a shelf. A room smaller than the screen is centred on the dark. Only home's and the school's doors (`d`)
open; the other houses have none. **Waiting for Rob:** what "one very small" room in the plan means (asked 28 Dec).
Step 4 is otherwise done. Next, step 5: scenes up to the forest with the platform fight; the light per map
(late afternoon, dusk, dark); villagers. A story `map` step to another map is still a no-op: it needs to carry the
scene across the restart.

The recording job (`scratchpad/record3.sh`) now waits by the wall clock: macOS's `sleep` stops while the laptop sleeps,
which is why day 2 hadn't started at 09:10. Day 2 started at 10:55 on 28 Dec. Don't commit `public/audio` until it's done.

**Step 3, the village at dusk (one still).** Drawn from the plan's description alone: the school (long, wooden, tiled
roof, glass windows, a bell post), two thatched houses (one with lit paper doors, strings of 곶감 under the eaves, chimney
smoke for the evening rice), a stone-walled yard with the jars and peppers on a mat, a twig fence, the well where the
road from the forest comes down, persimmon trees, a haystack, a cabbage field and harvested paddies with sheaves drying
and puddles holding the sky. The light is the game's dusk wash (the same numbers as `nightFx.ts`). Two rounds of
fixes: (1) less bare earth, the paddies brought on screen, side walls that run on, smoke from the real chimneys;
(2) puddles that hold the sky instead of dark stains, softer stubble, a straw cap on the side walls, denser smoke. Plan 03 is built and played through. Recordings: day 1 rendered 84
lines (223 of 332, committed); 108 left, two more days, then `audio:check` writes `scratchpad/check4.log`.

**Plan 04 step 1, the scene player.** A scene is a JSON list of steps (`content/story/s*.json`, neutral ids): say, ask
(two or three answers; an answer may set a flag and run its own steps), walk, face, show and hide someone, give rice
balls / charms / money, flag, if, goal (sets or clears the goal line), sound, light (afternoon, dusk, dark, evening),
wait, shake, fight (win and lose branches; a lost scene fight heals you and goes on), map. `src/rules/scene.ts` checks
a scene (every person in `content/story/cast.json`, every sound, spirit, place) and plays it through a host; tested
with a fake host, and a test walks every scene's tiles on the forest map. `src/scenes/story.ts` is the forest's host.
The talk box now has a portrait (a close-up of the person's figure until real portraits exist), starts the voice
itself, follows the "words" setting (H shows the words), and R hears the line again, slower the second time in a row.
Esc → "What was said" reads back the last 30 lines. A scene seen before can be skipped with Esc: the rest runs fast,
so flags, gifts and light still happen; fights are never skipped. A scene is saved at its end (`scenesSeen`, `story`
flags and `money` are new save fields, old saves load with them empty). The dev panel plays `s00`, a test scene by the
inn: 정호 walks up, you answer, the light goes afternoon → dusk → dark, he runs off. Checked silently with screenshots.

**Step 8, the playthrough.** One silent run per kitten from a new game (`scratchpad/playthrough.mjs`; dev hooks only skip
walks, make the first two catches certain and force 티오 once): first fight, catches, three hunts, soup, 정호, the bed
offer declined, the child, the woodcutter and up into the clearing for a fight, the herb woman (a rumour), a bed until
night, six night fights, the taffy seller, 티오, a rice ball from a page. **All three: no page errors, everyone won
first time** (정호 at 8/7/6; the people at about 9–10; the taffy seller at 12/12/11). The goal line went 정호 → a bed →
out at night → growing up every time. Night crowds as planned (밤송이, 짚신, 몽당빗자루; no 까치 or 솔방울 at night).
Each run took 15–17 minutes. 21–22 of 26 tips fired; the rest need a low charm count, a seventh friend, a chain bell
or a growing-up, none of which the run reached. No TODO lines left in content. Plan 03's "Done when": check passes,
balance agrees with the table (the people's rows Rob accepted), the goal line leads to night, every help topic has a
tip, BATTLE_RULES.md is current.

**Step 7 (done), two small treats.** One rustle in forty is only 티오 (never two at once, never in a hunt): step on it and he
pops up ahead of you, freezes, drops a rice ball and runs ("어? 티오다!" and the two lines after). Rice balls
(`src/rules/bag.ts`, tested): on a friend's page outside fights (C → Enter), F gives one: half its health back, five
breath for every move, and it settles an upset stomach; "isn't hungry" when it would do nothing. The team list shows
how many you carry (five at most). Every tip now fires (trouble, personality, grow after the first growing-up, rice
balls), so `later` in tips.json is empty. Shout lines in the fight log now carry the speaker's name.

**Step 6 (done), the night.** Once you've beaten 정호, 에일로이 offers a bed (once on her own; after that "자고 갈래요" is on her
menu): sleep until night or until evening. A bed does what soup does, ends the rumour and goes on the tab. Waking at
night: "일어나. 밤이야…", "밤이 되었다…", the night tip; at evening, "저녁이 되었다…". The goal line goes 정호 → a bed →
out at night (your first rustle at night, with "까치와 솔방울은 밤에 자는 모양이다") → growing up → the book.
The look is all drawn in code (`src/scenes/nightFx.ts`), no new art files: an ink-blue wash multiplied over the map with
a soft circle of cool moonlight about six tiles round you, the inn's paper windows and lamp warm on top, moonlight on
the stream, 46 fireflies blinking over the grass. One still first, then two rounds on its weakest parts (the circle
was a warm torch beam → cool moonlight with a slower edge; cold white windows → warm paper light, the stream less
saturated). Fights at night tint the backdrop moonlit blue; the fighters keep their colours. Patches wake from ten
tiles (you hear further than you see; the written sound words show out in the dark), four levels up, with the night
crowd (`when`, `nightMore`); sound hunts too. Balance: night grass 9 → 14 in 29 fights, 15 with a chain of five
(plan 28 / 14). BATTLE_RULES.md has the road and the night. The dev panel's time switch relights at once.
The recording job (now `scratchpad/record3.sh`, no auditions) runs on its own each day at 09:10: day 1 (27 Dec) is done
and committed; the session was interrupted that afternoon and the job restarted from a new scratchpad (re-rolls already done). When it's done: commit `public/audio`, read `check4.log`.

**Step 5 (done), the people on the road.** Four people stand looking along the path (their places in `content/forest/map.json`
→ `people`): the child west of the inn, the woodcutter below the clearing, the herb woman on the top path (all evening),
the taffy seller by the bridge (night only; the dev panel's time switch brings him out). Step within four tiles in
front of one of them and they call out, walk up, say hello the first time, and ask: "좋아, 하자!" or "나중에 하자.".
Later is always fine: they walk back and don't call again until you've gone a dozen tiles away; E on them asks again.
The match is 정호's (shouts in their own voice and words, no charms, no running, 1.5× XP). Afterwards they want a rest
until your next soup, then play again at one level below your best if that's higher. When they aren't up for a match,
E gets one of their idle lines. First wins: the child gives three rice balls (the bag holds five), the woodcutter moves
a fallen trunk and opens a sixth patch, the clearing (levels 6–7, north of the chestnut grove; you jump down a ledge to
leave it), the taffy seller's taffy fills everyone's breath once. **The herb woman tells a rumour after every win,
not only the first** (never the same patch twice in a row), because her lines say she tells them one by one. In that
patch the rarely-seen are twice as likely; the rumour ends when you sleep (beds come with step 6). The "people" and
"rumour" tips fire. 정호's spirits at level 10 and up use his two-part `longShouts`. Dev panel: "Reset the people".
All four played silently: calls, now and later, matches, prizes, the trunk going and the walk up into the clearing.
The people's lines and shouts and the rumours are in the recording list under their own voices, and are recorded once
Rob casts them. 정호's 16 `longShouts` are cast (Puck), so the running job will record them too.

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
**Voices.** 에일로이 Leda, clue Achernar (Rob). A background job (`scratchpad/record.sh`, log `record.log`) waits for
the Gemini reset at 09:10 CET each day, then: (1) the auditions, 50 clips in `audio-audition/` (git-ignored; open
`audio-audition/index.html`): the four people, three voices each from their `try` lists, and the book in Aoede,
Erinome, Schedar and Iapetus (none of them used anywhere else, so the book's voice stays its own); (2) deletes the 13
clips to re-roll (aloy 또 데려왔어, 여섯까지만, 정호를 이겼어, 티오! 여기 국밥; clue 까치, 깍깍, 낙엽만 보면, 다리 옆에
있어요, 물가에 있어요, 반딧불이, 소나무에서 떨어진 애예요; jeongho 둘만 오면, 우아, 졌다); (3) the clue voice first
(new clues, names, sound words: 23); (4) everything else cast (about 75, mostly move names). About 150 requests in
all: two days. Then `audio:check` writes `check4.log`. **When it's done: commit `public/audio`, read check4.log.**
The people's lines are recorded once Rob casts them (step 5 collects them).

**Answered (Dec 2026):** the soup-run balance row stays as the plan has it; revisit only if the forest feels too easy.
**Answered (26 Dec):** the people's balance is good as it is (고등어 against the child 3% → 73% and against the taffy
seller 0% with the no-swap player; swapping wins 93–100%). The herb woman's rumour after every win is fine. Voices are
mine to pick, no auditions: the child Zephyr (bright), the woodcutter Algenib (gravelly), the herb woman Vindemiatrix
(gentle), the taffy seller Sadachbia (lively), the book Erinome (clear; nobody else may use it).

**Was for Rob:** the balance row "wins in a row on one bowl of soup" doesn't land. Using the plan's rules as written, my
kitten-alone runs by the inn go 55 / 60 / 60 (the cap) against the plan's 13 / 10 / 6: with XP on, the kitten
outgrows level 4–5 spirits and never stops. With XP off and a simple greedy player it is 15 / 24 / 9, the closest,
but in the wrong order. Every other row lands (wild fight 4.2 turns, 6→8 in 8 or 6 fights, the charm table exactly,
정호 alone 0–7%, with a team 80–100% / 99–100%). I haven't changed any number. Is there a rule I'm missing (e.g. the
20% heal being of what was lost, or the run being the walk out through all patches)?

## Missing or doubtful Korean
- TODO for the content session: `content/story/s00.json` (the test scene: 9 lines, English given; it is never shown
  in play, so this is low priority) and `menu.said` / `menu.saidNone` in `content/forest/script.json` ("What was
  said", "Nobody has said anything yet.").
- PR #6 filled every TODO up to plan 03 step 4, named the 15 placeholder moves (`renamed` in moves.json carries old
  saves over) and wrote spellings for every grown form. Its doubts, for Rob: the taffy seller's "엿 받으세요" (harmless,
  and his lines never say "엿 먹어"); the woodcutter speaks plain 해라 to a fourteen-year-old (right for him, but blunt).
- Lines I copied rather than wrote: `grow.odd` and `grow.grew` from the reference clip, `grow.stayHint` (그대로 있어!)
  from the plan. PR #6 kept them.
- `content/forest/script.json` → `menu.gameTitle`: 말벗 / Malbeot, added by me. Please confirm or replace.

## Questions for Rob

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
