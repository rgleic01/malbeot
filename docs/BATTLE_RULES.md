# Battle rules (prototype)

These numbers come from about 30,000 simulated duels (`npm run balance`). `content/battle/golden.json` has worked
examples: the engine must reproduce every one. If a rule changes, change it here, in the tool and in the examples together.

## Stats
At level L, from the base stats in `spirits.json`:
- attack, defence, speed = floor(2 × base × L / 100) + 5
- health = floor((2 × base × L / 100 + L + 12) × 1.3)

## A turn
1. Both sides pick a move. The rival's pick is made before the player's and never looks at it.
2. Order: 숨죽이기, and the first attack after it, always go first. Otherwise the faster spirit goes first; a tie is a coin flip.
3. Each spirit that is still standing acts.
4. A burned spirit, or one with an upset stomach, loses 1/20 of its full health, rounded (at least 1). (It was 1/16
   until plan 03: an opening burn then won up to 95% against an equal; at 1/20 it wins 71–81%.)

Nothing ever misses. A move with `uses` runs out after that many uses in one battle.

## Breath, troubles and personalities (plan 03)
- 숨 (breath): typed moves under power 60 can be used 15 times, from 60 to 79 ten times, from 80 up five times; tricks
  ten times. The plain hit and moves with `uses` need none. Breath comes back with soup. Opponents never run out.
- Troubles, one at a time. A trick that causes one always does; an attack 20% of the time.
  - sleepy: loses its turn, then wakes half the time; never more than three lost turns.
  - upset stomach: 1/20 of full health each turn; lasts after the fight, until soup.
  - numb: half speed, and loses one turn in four; ends with the fight.
  - burned: 1/20 of full health each turn; ends with the fight.
- Personality: one of attack, defence or speed × 1.1, another × 0.9 (not rounded); never health.

## Damage
    base   = (2 × L / 5 + 2) × power × attack / defence / 50 + 2
    damage = max(1, round(base × type × critical × scale × roll))
- attack and defence include steps: × 1.5 for each step up, ÷ 1.5 for each step down.
  Attack can go from −1 to +2, defence from −2 to +1. Past the limit, show `noChange`.
- type: 1.5 if the move's type is strong against the target, 0.6667 if the target's type is strong against the move's
  type, otherwise 1. Moves with `type: null` are always 1. There is no same-type bonus.
- critical: × 1.5. Chance 1 in 10, or the move's own `crit`.
- roll: random between 0.78 and 1.
- scale, multiplied together: × 1.8 for the first attack after 숨죽이기; × 0.5 if the target used 숨죽이기 this turn;
  × 0.5 if the target read the shout correctly; × 1.5 if the attacker read the shout correctly.

## The shout (the listening part)
- From the rematch on, on turn 2 and every third turn after it, 정호 shouts before you choose. That turn his spirit uses
  its strongest typed move. The shout's `stance` is the right answer.
- You may pick a stance (막기, 피하기 or 받아치기) as well as your move. Right: the hit is halved and your own attack that
  turn lands × 1.5. Wrong or no answer: nothing changes at all. Never say "wrong".
- Pick the shout at random, but never the same one twice in a row. No time limit.

## The rival
- He always takes the kitten that beats yours (`counterpick`).
- First fight: both at level 5, nobody has a typed move, no shouts, and he picks moves at random.
  You can't lose it: the first blow that would finish you leaves 1 health (`holdOn`), and from then on his attacks do 1.
- After the first fight your kitten reaches level 6 and learns its typed move. He stays at 5.
- Rematch: he picks his strongest attack 85% of the time, anything otherwise. After you win, the next rematch puts him at
  your level. After you lose, you gain a level.
- "All grown up": both final forms at level 45, same rules.

## What the tool says today
| At a bad matchup, one level ahead | Ignoring the shouts | Reading two in three | Reading them all |
| --- | --- | --- | --- |
| 노랑이 | 23% | 76% | 94% |
| 풀쾡이 | 42% | 71% | 86% |
| 고등어 | 13% | 63% | 83% |

Most duels last 5 to 8 turns.

## The forest (plan 02)
The same turns, damage and shouts, plus the rules in `src/rules/wild.ts`, `src/world/hunt.ts` and `src/rules/shrine.ts`.

- **Wild spirits** have 70% health until caught, pick moves at random and never shout. Running always works.
- **Your turn in a wild fight:** fight, charm, swap or run. A swap or a failed charm costs the turn: only the other side
  acts. Backing out of the move list keeps the same turn.
- **Catching:** rate × (1.5 − the share of health it has left), × 1.5 for the right spelling, at most 95%. Rate: often
  0.45, sometimes 0.32, rarely 0.2. A failed charm is used up. You carry 10; a bowl of soup fills them.
- **After a win** (or a catch): XP = 4 × the foe's level × (1 + 0.2 × chain, up to ten), 20% less for each level beyond one
  that you're above it (at least a tenth). Whoever fought gets all of it, the rest of the team half. The next level
  costs 12 × your level. Those who fought get 20% of their health back.
- **Everyone worn out:** you wake at the inn, healed, with nothing lost.
- **The team:** up to six; the rest wait in jars. The last spirit always stays with you.
- **Who rustles:** often 73%, sometimes 22%, rarely 5%; at a chain of ten 45%, 38%, 17%, in a straight line between.
  별난 (rare colours): 1 in 400, rising to 1 in 100 at a full chain.
- **The sound hunt:** three spots, each by a different landmark; the target is by the landmark the clue names. Right:
  chain +1. Wrong: an ordinary fight, chain −1, never from 1 to 0. A 별난 spot never costs the chain. From a chain of 6,
  a decoy shares the target's landmark and is a different spirit.
- **정호 at the shrine:** you need at least two spirits. He sends out 두꺼비 at 8, then the kitten that beats yours at 9,
  plays properly and shouts every third turn (counted afresh for each of his spirits). No charms and no running. Each of
  his spirits pays XP like a wild one, without the chain. The first win opens the shortcut. After that he's always up for
  one more, with both spirits at your best level (team and jars).

## The road and the night (plan 03)
The rules in `src/rules/people.ts` and `src/rules/night.ts`.

- **People on the road** look along the path and call you when you step within four tiles straight in front of them.
  "Later" is always fine. Their matches work like 정호's (shouts, no charms, no running), with their own shouts, and pay
  1.5× XP. After a match they rest until your next bowl of soup or bed, then play at their listed levels or one below
  your best, whichever is higher. First wins: three rice balls (you carry five), the clearing (a sixth patch, 6–7),
  taffy (full breath for everyone, once). The herb woman tells a rumour after every win: in that patch the rarely-seen
  are twice as likely until you sleep, and never the same patch twice in a row.
- **정호's shouts** have two parts once his spirit is level 10 or more; the second part can change the answer.
- **Night:** every patch four levels up (8–9, 9–10, 10–11, the clearing 10–11). Who's about follows `when` in
  spirits.json; `nightMore: 2` puts a spirit in its rarity's list twice, so it's twice as likely. Patches wake from ten
  tiles away instead of four, and you see well for about six.
- **A bed** at the inn (once you've beaten 정호) sleeps you until evening or night and does what soup does: everyone
  healed with full breath and no troubles, charms back to ten, the people rested, the rumour over, one more on the tab.
