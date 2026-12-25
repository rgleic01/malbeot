# 02. One evening in the forest

**The question this answers: after your first catch, do you go straight back into the grass for another?** This is the
loop the whole game stands on: walk, listen, catch, come home for soup. There is no village and no story here yet.

Plan 01's battle stays as it is and gets reused. There is no reference picture for the map, so the first job is to make
one and show it to Rob (step 1 below).

## What to build
1. **The way in.** Pick a kitten and play the first fight as now. Then fade to the edge of a forest at dusk, by an inn.
   정호 says he'll be waiting at the shrine at the top, and runs off. That's the goal: beat him there.
2. **Walking.** You and your kitten, who follows one step behind. When you stop, it sits. When something rustles nearby,
   its ears turn that way first.
3. **Grass you can hear.** Come near tall grass and one or two spots start to rustle. Each has its own sound word, heard
   and then written over the grass. The word tells you who is in there. Step on a spot and the fight starts. **There are
   no invisible encounters: if nothing rustles, nothing happens.** A spot waits for you as long as you like.
4. **Catching.** In a wild fight you can lay a 부적 (a paper charm) on the ground in front of the spirit. You hear its name
   and pick it from three spellings. Right improves the odds, wrong changes nothing. Then the name writes itself on the
   paper one syllable at a time. If the spirit breaks free, the ink runs.
5. **The book (사전).** A caught spirit gets a page: picture, name, sound word, one line about it, how often it's seen. The
   page is read aloud. Seven pages to fill here: your kitten and the six below.
6. **The team.** Up to six. Swap in battle (it costs the turn) or in the team screen. Any more wait in the jars in the inn
   yard. When one is worn out you send the next. When all are, you wake up at the inn with nothing lost.
7. **The inn (주막).** 에일로이, a bossy calico, takes orders from her platform. One bowl of 국밥 heals everyone, fills your
   charms up to ten and saves. 티오, a big, lanky white cat with a dark cap, hides behind the rice chest whenever you face him
   and creeps out when you turn away.
8. **The sound hunt (소리 사냥).** Unlocked by your first catch. Press F by any tall grass: three spots rustle alike and you
   hear a clue about where the one you want is hiding. Pick right and your chain grows, which means more XP and rarer
   spirits. Pick wrong and it's an ordinary fight, and the chain drops by one, never to zero.
9. **정호 at the shrine.** He has a 두꺼비 and the kitten that beats yours, so you need something from the forest that beats
   his. He shouts, as in plan 01. Win and the shortcut home opens. After that he's always up for one more.

## The forest
- About 72 × 54 tiles of 16 art pixels (a screen is about 27 × 15). A loop: the inn at the bottom, a stream with a bridge
  across the middle, a chestnut grove, the shrine at the top. The shrine stays locked, and nobody explains why.
- Five patches of tall grass. Each shows three different landmarks on one screen, because the clues use them: a rock, a big
  tree, the water, the bridge, a stump, a pile of stones.
- Two or three one-way drops on the way down, so the walk home is always shorter than the walk out.
- One old broom leans against a tree, far from any house. Press E on it. It is not a broom. Once only.
- **Look:** an October evening. Persimmon and maple against blue shadow, and the inn's lamp is the warmest thing on the map.
  It must feel like the place in `forest-dusk`. The Polish game's `scripts/art` (`mapkit.py`, `build_forest.py`) shows how
  to paint a whole map: borrow the method, never the cold palette or the pictures.
- You are fourteen, in a padded jacket and a cap, and could be a boy or a girl. About 28 art pixels tall, your kitten 14.
  The three kittens must be told apart by shape at that size.

## Who lives here
Same rules and formulas as `BATTLE_RULES.md`. Total strength depends only on how rare a spirit is.

| Spirit | id | Type | Seen | Sound word | Health, attack, defence, speed | Its trick |
| --- | --- | --- | --- | --- | --- | --- |
| 솔방울 pine cone | solbangul | grass | often | 데굴데굴 | 50, 42, 55, 42 | own defence +1 |
| 두꺼비 toad | dukkeobi | earth | often | 엉금엉금 | 58, 44, 55, 32 | own defence +1 |
| 까치 magpie | kkachi | wind | often | 깍깍 | 40, 46, 38, 65 | your attack −1 |
| 미꾸라지 loach | mikkuraji | water | sometimes | 꿈틀꿈틀 | 45, 45, 40, 65 | your attack −1 |
| 반딧불이 firefly | banditbul | fire | sometimes | 반짝반짝 | 40, 55, 38, 62 | own attack +1 |
| 몽당빗자루 old broom | mongdang | ghost | rarely | 쓱쓱 | 48, 58, 46, 48 | own attack +1 |

Each also has a plain hit (power 38) and a typed hit (power 42). 솔방울, 미꾸라지 and 몽당빗자루 are drawn already. The other
three arrive as an `art/*` PR, so build with three. Adding the rest must be a data change only.

## Numbers
- **Levels:** you arrive at 6. Wild spirits are 4–5 by the inn, 5–6 past the bridge, 6–7 at the top. 정호 has 두꺼비 at 8 and
  his kitten at 9. After you beat him, both go to your best level.
- **Wild spirits** have 70% of normal health until caught, pick moves at random and never get shouts. Running always works.
- **After a win,** every spirit that fought gets back 20% of its health. Steps and burns clear.
- **Who rustles:** often 73%, sometimes 22%, rarely 5%. With a chain of ten: 45%, 38%, 17%. In between, a straight line.
- **XP:** 4 × the foe's level × (1 + 0.2 × chain, up to ten), and 20% less for each level beyond one that you're above it (at
  least a tenth). A catch pays the same as a win. Whoever fought gets all of it, the rest of the team half. The next level
  costs 12 × your level.
- **Catching:** chance = rate × (1.5 − the share of health it has left) × 1.5 if you picked the right name, never above 95%.
  Rate: often 0.45, sometimes 0.32, rarely 0.2. A failed charm is used up and the spirit takes its turn.
- **별난** (the rare colours): 1 in 400, rising to 1 in 100 at a full chain. A faint bell sounds under the rustle. Going to
  the bell never costs you the chain.

These numbers were tested on the real engine. `npm run balance` should print the same table and land within about 10 points:

| Test | Result |
| --- | --- |
| A wild fight, kitten at 7 | 3 to 4 turns |
| Wins in a row on one bowl of soup, kitten alone | 13 노랑이, 10 풀쾡이, 6 고등어 |
| Level 6 to level 8 | 8 fights, or 6 with a growing chain |
| Charm at a quarter health, wrong name → right name | often 56% → 84%, sometimes 40% → 60%, rarely 25% → 38% |
| 정호, kitten alone at level 10, shouts ignored | you never win |
| 정호, kitten at 8 with a good match at 7 and 두꺼비 at 6 | 58–99% ignoring the shouts, 98% or more reading two in three |

## Feel
- **Walking:** steps on the grid, about 160 ms a tile, 95 ms with Shift. Buffer the next key so corners never stick. Tall
  grass parts around your legs, and a few leaves stay on the kitten.
- **The rustle** comes from the right place: panned left or right, louder as you get closer. The grass shakes with it. Show
  a tail tip or a glint at most, never the spirit.
- **Into the fight** in under a second: the grass bursts open, a brush stroke of ink wipes the screen, the spirit lands.
- **The catch is the best moment in the plan. Give it as much care as `swat` got.** The paper slides out along the ground.
  The world goes quiet. One syllable, one drum beat, one breath, and the spirit leans closer each time. On the last, it
  steps onto the paper and becomes a drawing of itself. A two-syllable name is over fast; 몽당빗자루 is agony.
- **Nothing is thrown, and nothing wobbles or shakes three times.** That belongs to somebody else's game.
- The kitten has opinions: it struts after a win, sulks when swapped out, and sniffs every newcomer.
- It must all work with the sound off: shaking grass, written sound words and the kitten's ears carry the same news.

## Korean
- The names and sound words above are settled. Everything else comes from the content session as a `content/*` PR: move names,
  book pages, near-miss spellings, landmarks, clues, menus, 에일로이's and 정호's lines. Until it lands, use `"ko": "TODO"` with
  your English. Never invent a misspelling or build a clue in code.
- Give it these places to go: `rarity`, `sound`, `page` and `spellings` on each spirit in `content/battle/spirits.json`, and
  `places.json`, `clues.json` and `script.json` in `content/forest/`.
- **Clues grow with the chain.** 0–2: only the place. 3–5: the place and what the spirit is like. 6 and up: two spots fit the
  place, and only the description tells them apart.
  Those two show their sound words, so the description can be matched to one: "the one that can't sing" is 깍깍, not 엉금엉금.
- Never put the water and the bridge in the same patch: you hear water at both.
- E on a landmark reads its `look` line, which teaches the word before a clue needs it.
- A clue is spoken first and written a second later, like a shout. R plays it again; R twice in a row plays it slower. Help
  is always free, and nothing is ever timed.
- **Three new voices:** `clue`, `aloy` and `book`. Pick the first two from an audition as before. **Leave `book` empty and ask
  Rob:** it's the most important voice in the game and nobody else will ever share it. 티오 doesn't speak.

## Controls
Arrows or WASD to walk, Shift to run, E or Enter to talk and look, F to hunt, B for the book, C for the team, Esc for the menu.
T, H, R and M work as before. In a wild fight the panel first asks: fight, charm, swap or run (1–4).

## Saving
- In the browser, two slots on the title screen, one per player. Save after every fight, catch and bowl of soup.
- Give the save a version number and a migration test from the first day, as the Polish game does (`src/state/`).

## Developer panel (`?dev`)
Add: jump to any patch, force the next spirit and 별난, set the chain, levels, team and charms, make every catch work or fail,
show collisions and what is hiding in each spot, wipe the save.

## Order of work
1. **One still picture** of the map at 1280 × 720: a patch of grass, the stream, you and your kitten. Fix the weakest things
   twice, then **stop and show Rob** before painting the rest.
2. The whole map, walking, the kitten following, saving. Take a screenshot of the full map.
3. The rules with tests: wild fights, XP, catching, the chain, the team. Extend `npm run balance` with the table above.
4. Rustling spots and wild fights with the three spirits that exist.
5. The catch and the book. **Stop and polish the catch until you want to do it again.**
6. The team, the inn and its cats.
7. The sound hunt.
8. 정호 at the shrine. His 두꺼비, and the two spirits that 고등어's player needs against him (까치 and 반딧불이), come in the art PR,
   so check that it's in.

## Done when
- `npm run check` passes and `npm run balance` agrees with the table.
- You have played from picking a kitten to beating 정호 with all three kittens, silently (`?mute`), and looked at screenshots of
  every screen. An evening takes about 20 minutes.
- Closing the browser at any point loses at most one fight.
- `docs/BATTLE_RULES.md` has the new rules, and `docs/SESSION.md` lists every TODO line and anything odd.

## What the players will judge
- [ ] After your first catch, did you go looking for another without being asked?
- [ ] Did you turn towards a sound before you saw anything?
- [ ] Did you play a clue again because you wanted to get it right?
- [ ] Did you keep a spirit just because you liked it?
- [ ] Did beating 정호 feel earned?
- [ ] With the sound off, was it still fun?

## Not now
The village, the station, any story scene, growing up, money and shops, night schools, rumours and times of day, spirits that are
"almost never seen", trading, deployment. If something here seems to need the story, ask Rob rather than guessing.
