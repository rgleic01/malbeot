# 03. A team worth raising

**The question this answers: do you always know what to do next, and do you care which six come along?**

Plan 02 made a loop that's fun once. This plan makes it clear without an FAQ and gives it a reason to go on: spirits that learn, grow
up and have a character, opponents worth beating, and a forest that changes at night. It all happens in the forest you already have.
`docs/ROADMAP.md` has the reasons and the rules every plan shares.

## What to build

### 1. Clear at a glance
Do this first, because everything after it adds rules.
- **One goal, always.** A short Korean line in the top right corner (`goals.json`: the line, the flag that finishes it, and a point on
  the map). In order: talk to 에일로이, catch somebody, try a sound hunt, beat 정호, sleep at the inn, go out at night, see somebody
  grow up, fill the book.
- **Your cat knows the way.** Stand still for six seconds and it walks two steps towards the goal, looks back at you and sits.
- **Tips.** Each rule gets one line the first time it matters (`tips.json`, with an id and a trigger). Tips always show English, even
  with T off. Never two at once, never before they're needed.
- **Help in the Esc menu (도움말).** The keys, the type wheel as a picture, and every tip seen so far. It replaces the FAQ, so
  it must cover: keys, types, shouts, catching, charms, the team and the jars, the inn, the hunt, the chain, the bell, English,
  breath, saving.
- **Two settings in the same menu:** how fast people talk (0.75×, 0.85×, 1×) and when words appear (at once, after a second, when I ask).
- **A page for each of your spirits.** Enter on the team screen opens it: picture, type, personality, health, XP bar, its moves with
  breath, and the level it learns the next one. "Put at the front" moves onto this page.
- **In a fight:** a thin XP bar under your health, and a mark by each move that says strong, even or weak against this opponent. The
  mark appears once you've met that spirit before, so the first time is still a guess.
- **Say what was misheard.** After a hunt pick, right or wrong, show the clue again with the deciding words lit and the English under
  it. Right: a second, then the fight. Wrong: it stays until a key is pressed. The words come from a new `key` field in `clues.json`.
- **Three things I saw while playing:** Korean lines break in the middle of a word ("있어 / 요"), so use `word-break: keep-all`
  everywhere. The team, book and pause panels open on top of the hunt box: show one panel at a time. Loading a save should cap
  health at its maximum.

### 2. New rules
All of them with tests, in `src/rules`. The numbers are below.
- **Pay** that depends on the opponent, and levels that get dearer.
- **숨 (breath)** for typed moves and tricks. A move with none left goes grey: "숨이 차다." The plain hit never runs out and can't be
  swapped away, so nobody is ever stuck. Soup brings it back.
- **Four troubles,** one at a time per spirit. They use words from real life, so the player learns to say what's wrong: sleepy (졸음),
  upset stomach (배탈), numb (저림) and burned, as now.
- **Six personalities.** Everyone gets one, wild spirits included. Kittens get one that fits: 노랑이 is brave, 풀쾡이 hasty, 고등어
  easy-going. It's written on the page with an arrow up and an arrow down.
- **The answer log.** For every clue, shout and name, quietly keep: heard, right, wrong, English showing. Plan 05 needs it.

### 3. Learning a move
- Each spirit has `learns` in `spirits.json`: a list of level and move. Forest spirits learn at 8 and 12, kittens at 10 and 16.
- With four moves already, you see the new one beside the old ones, each with its line, and choose what makes room. "Not now" is fine.
- **At the inn you can swap in any move a spirit once knew.** Say so in the tip, so nobody worries about choosing wrong.
- A caught spirit knows its plain hit and the newest three it would have learned by its level.

### 4. Growing up (자라다)
- 밤송이 becomes 고슴도치 at 10, 솔방울 becomes 장승 at 14, the kittens at 16. The kittens' second forms are drawn already.
- `docs/reference/clip-evolution.mp4` shows the feel. The world goes quiet, the outline fills with light and changes shape in steps, a
  held breath, then the new form lands and the ground jumps. **You hear its new name, and you pick it from three spellings to call it
  for the first time.** Right or wrong, it answers.
- "그대로 있어!" (Stay as you are!) stops it. It asks again at the next level.
- The old page stays in the book, and the new one opens.
- **This is this plan's `swat`. Polish it until you want to show somebody.**

### 5. People on the road
| Who | When | Their spirits | The first win brings |
| --- | --- | --- | --- |
| 밤 줍는 아이, a child gathering chestnuts | evening, west path | 솔방울 6, 까치 6 | three rice balls |
| 나무꾼, a woodcutter | evening, chestnut grove | 두꺼비 7, 솔방울 8 | he moves a fallen trunk: a small clearing with a sixth patch |
| 약초 캐는 아주머니, a woman digging herbs | evening, top path | 미꾸라지 8, 반딧불이 8, 까치 8 | a rumour |
| 길 잃은 엿장수, a taffy seller who's lost | night, by the bridge | 몽당빗자루 11, 미꾸라지 11, 반딧불이 12 | taffy: full breath for everyone, once |

- They look along the path. Come within four tiles in front of them and they **call out first**, then walk up. You answer "지금?" or
  "나중에". Later is always fine: they step aside and wait.
- Fights work as with 정호: shouts, no charms, no running. Each talks differently: the child in 반말, the woman politely, the woodcutter
  in few words, the taffy seller far too much. Shouts from level 10 up have two parts, and the second part can change the answer.
- After your next bowl of soup they're up for another, at one level below your best if that's higher.
- **A rumour** is one spoken sentence about where something rare has been seen. In that patch, rare spirits are twice as likely until
  you sleep.

### 6. The forest at night
- Beat 정호 and 에일로이 offers you a bed: sleep until night, or until evening. Sleeping also does what soup does.
- The same map, relit: ink blue, moonlight on the stream, the inn's lamp, fireflies as points of light, and a circle of about six tiles
  that you can see well. Rustles carry ten tiles, so at night **you hear further than you see.** With the sound off, the written sound
  words show at that distance too.
- Wild levels go up by four: 8–9 by the inn, 9–10 past the bridge, 10–11 at the top.
- Who's about: `when` in `spirits.json`. The rarity stays the same, the crowd changes.

### 7. Two small treats
- **One rustle in forty is only 티오,** on his way somewhere. He freezes, drops a rice ball and runs.
- **Rice balls (주먹밥).** You can carry five and use them from a spirit's page outside fights: half its health and five breath for
  every move. This is the only item in this plan.

## New faces
Art and Korean come as PRs from the content session. Build with what's there. Nothing may need a code change when they arrive.

| Spirit | id | Type | Seen | When | Sound word | Health, attack, defence, speed |
| --- | --- | --- | --- | --- | --- | --- |
| 밤송이 chestnut burr | bamsongi | grass | often | both | 따끔따끔 | 48, 50, 51, 40 |
| 고슴도치 hedgehog | goseumdochi | grass | grown | | | 66, 66, 78, 55 |
| 장승 village guardian post | jangseung | grass | grown | | | 78, 62, 82, 43 |
| 부엉이 owl | bueongi | wind | sometimes | night | 부엉부엉 | 44, 56, 42, 53 |
| 짚신 straw shoe | jipsin | ghost | often | night | 터벅터벅 | 46, 47, 42, 54 |

까치 and 솔방울 sleep at night. 몽당빗자루 and 반딧불이 are out at both times and twice as likely at night. 미꾸라지 and 두꺼비 don't care.
Totals follow the rule: 189 for often, 195 for sometimes, 200 for rarely, and × 1.4 after growing up once.

## Numbers
**XP for a win or a catch** = 4 × foe's level × chain × owner × grown × gap
- chain: 1 + 0.2 for each step, up to ten, as now
- owner: 1.5 if it belongs to somebody, otherwise 1
- grown: 1.3 after growing up once, 1.6 after twice
- gap: +20% for each level it's above you, up to double. Below you: as now, 20% less for each level beyond one, at least a tenth.
- When the gap or the chain helped, say so beside the number. The next level costs **level × (6 + level)**. The rest of the team still
  gets half.

**After a win** those who fought get 10% of their health back (it was 20%). This and breath are what send you home for soup.

**Breath:** typed moves under power 60 have 15, from 60 to 79 have 10, from 80 up have 5. Tricks have 10. 낮잠 keeps its limit of once a
fight and needs no breath. Opponents don't run out.

**Troubles**
| | Each turn | Ends |
| --- | --- | --- |
| Sleepy | Loses its next turn, then wakes half the time. Three lost turns at most. | when it wakes |
| Upset stomach | Loses 1/16 of its health | only with soup or a rice ball. It does nothing while you walk. |
| Numb | Half speed, and loses one turn in four | with the fight |
| Burned | Loses 1/16 of its health, as now | with the fight |

A trick that causes one always works. An attack causes one 20% of the time. A charm on a spirit in any trouble has × 1.2 the odds.

**Personalities:** one tenth up, one tenth down, never health (a tenth of health is worth too much).
| | Up | Down |
| --- | --- | --- |
| 용감하다 brave | attack | defence |
| 고집이 세다 stubborn | attack | speed |
| 차분하다 calm | defence | attack |
| 느긋하다 easy-going | defence | speed |
| 겁이 많다 timid | speed | attack |
| 성격이 급하다 hasty | speed | defence |

`npm run balance` should print this table and land within about 10 points. The numbers come from the real engine with a simple player
who uses his strongest attack and doesn't swap.

| Test | Result |
| --- | --- |
| First trip out, kitten alone at 6, evening grass by the inn, XP on | 4 to 8 fights before it's down to a quarter or worn out |
| Three friends at level 8 on one bowl, grass one or two levels below, XP off | about 17 fights, and one move out of breath |
| The same at level 14 | about 13 fights |
| Level 6 to level 8 | 8 fights |
| Night grass from level 9 to 14 | 28 fights, or 14 with a chain of about five |
| Any trouble as an opening move against an equal | wins 65–85% |
| Any personality against its plain twin | wins 45–55% |
| The child (kitten 7 and a 5): ignoring the shouts → reading two in three | 50–100% → 90–100% |
| The herb woman (9, 8, 7) | 노랑이 5% → 77%, the others 91–100% |
| The taffy seller (11, 11, 10) | 1–36% → 70–98% |

So the first two people are easy, the third needs a swap or an ear, and the fourth needs you to listen. Keep that slope if you change
anything.

## Saving
Version 2, with a migration and a test on a real plan-02 save: moves, breath, personality and trouble for each spirit, the bag, evening
or night, goals and tips seen, the two settings, the answer log. Old spirits get the moves they had, full breath and a random personality.

## Korean the content session will write
Goals, tips, about 20 moves, the troubles, personalities, five new pages with clues and spellings, four people, 16 two-part shouts, the
deciding words for every clue, menus. About 200 lines, half of them spoken, in four new voices.

## Developer panel
Add: evening or night, breath, any trouble, personality, learn or grow now, reset the people, jump to any goal, show all tips.

## Order of work
1. Clear at a glance, on the game as it is now. **Stop and let Rob play ten minutes.**
2. The rules with tests, the save, the balance table.
3. Learning moves, the spirit page, the inn's swap.
4. Growing up. **Stop and show Rob.**
5. People on the road.
6. The night. One still picture first; fix its weakest things twice before relighting the whole map.
7. 티오, rice balls, new voices, the recordings that still need another take.
8. Play it through with all three kittens, silently, evening and night.

## Done when
- `npm run check` passes and `npm run balance` agrees with the table.
- From a new game, somebody following only the goal line gets to night without help.
- Everything on the list in step 1's help page is answered inside the game.
- `docs/BATTLE_RULES.md` has the new rules (it still says there are no move points), and `docs/SESSION.md` lists every TODO line.

## What the players will judge
- [ ] Did you ever have to ask what to do, or what a key does?
- [ ] After a wrong pick, did you know which word you'd missed?
- [ ] Did you change your team because of who was coming next?
- [ ] Did you call somebody in to see a spirit grow up?
- [ ] Did the taffy seller make you listen?
- [ ] Did you want to go out at night?

## Not now
The village, the station, story scenes, money and shops, the night school, choosing lines by what's due, trading, deployment.
