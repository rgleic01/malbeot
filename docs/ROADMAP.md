# Roadmap

What gets built, in which order, and the rules every part shares. No story spoilers here: scenes live in `docs/DESIGN.md`, which
git ignores. **Where the two differ, this file wins.** The current job is always the lowest-numbered unfinished file in `docs/plans/`.

## Where we are (26 December 2026)
Plans 01 and 02 are built: the battle, one forest, seven book pages, the sound hunt, the inn and 정호 at the shrine. It looks and
feels right. What's missing:

- **It doesn't explain itself.** It took a walkthrough and an FAQ to say how it works. The forest never says what to do next, the pause menu has no
  help, and nothing shows a spirit's moves, its XP or which type beats which.
- **Nothing pulls you onward.** Three wins make a level for ever, tough opponents pay no extra, spirits never learn or grow up, and
  one bowl of soup lasts 55 fights or more.
- **The game never tells you what you misheard.** Pick the wrong spot and you get a different spirit, but not the reason.
- **There's no story and no end.** After 정호 there's only more of the same.

Plan 03 fixes the first three, plan 04 starts on the last.

## The game as three loops
Everything we add has to feed one of these. If it doesn't, we leave it out.

| Loop | How long | What happens |
| --- | --- | --- |
| **A minute** | hear, choose, fight or catch | A sound or a sentence decides something straight away. |
| **An evening** | leave the inn, come back for soup | A goal, a few hunts, somebody on the road, one new thing, home. |
| **A province** | about three hours | A market, wild country, a night school, a dungeon, a keeper, the next volume of the dictionary. |

**One idea holds it together: a name lives as long as somebody says it.** You catch a spirit by its name. Words you learn go into the
same book as spirits, in ink that darkens as you get to know them. Training is calling names. When a new feature needs a reason
to exist in this world, look for it there first.

## Easy to understand
1. **There's always one goal on the screen,** in one short Korean sentence. T shows the English.
2. **One new rule at a time,** explained in one line, the first time it matters. Rule tips always show English.
3. **The screen shows what a choice will do before you make it.** Nobody should have to memorise the type table.
4. **If a player has to ask, that's a bug.** Write the question in `docs/SESSION.md` and fix it in the game, not in an FAQ.
5. **No more keys.** New things go in menus that already exist.

## Rules we borrow
The two players know these from the 1990s, so they cost nothing to learn.

| Rule | How it works here | Plan |
| --- | --- | --- |
| Stronger opponents pay more | +20% XP for each level they're above you, up to double | 03 |
| Trained and grown spirits pay more | × 1.5 if it's somebody's, × 1.3 or × 1.6 if it has grown up once or twice | 03 |
| Levels get dearer | The next level costs level × (6 + level). The same as now at level 6. | 03 |
| Move points | **숨** (breath). Typed moves and tricks run out until the next soup. The plain hit never does. | 03 |
| Learning moves | New ones as they level up, four at a time. The inn can swap in any move a spirit once knew, so no choice is final. | 03 |
| Growing up | Evolution. The first ones come at level 10, so everybody sees one early. | 03 |
| Sleep, poison, paralysis, burn | Sleepy, upset stomach, numb, burned: words you'd use at the doctor's | 03 |
| Natures | Six personalities. One stat up a tenth, one down a tenth, both shown. | 03 |
| Trainers on the road | People who call out to you. You may say "later". | 03 |
| Night and day | Different spirits about, and it's darker, so you hear more than you see | 03 |
| Money and shops | Prices are only spoken | 05 |
| Field abilities | Your spirits help outside fights without using up a move | 05 |
| Nicknames | You type one in Hangul and the game says it | 05 |
| Trading and link battles | Postcards with a code | 06 |
| Fishing | You cast where you hear the right splash | 07 |

Still left out: breeding, hidden stats, held items, daily rewards, timers.

**Keeping it fair**
- No type wins less than 47% or more than 53% of even fights. No personality wins less than 45% or more than 55%.
- Used as an opening move against an equal, a trick should win 65% to 85% of the time. **One already breaks this:** "attack −1"
  wins 72% at level 8 but 91% at level 25 and 94% at level 45. Fix it before plan 08.
- Extra levels always beat a bad matchup.

**Levels at each keeper.** Simulated with these rules, for a player who hunts a little but never stops to train:

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | Finale |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Keeper's best spirit | 12 | 19 | 26 | 33 | 39 | 45 | 51 | 58 |
| Your kitten on arrival | 12 | 18 | 26 | 32 | 38 | 44 | 49 | 55 |
| Your team's average | 11 | 18 | 25 | 31 | 37 | 42 | 48 | 54 |

Raising a whole team of six by two levels takes 23 to 48 ordinary fights, or 13 to 22 on a hunting chain. Listening about halves it.

## How it teaches
**The test for every Korean line: does understanding it change what you do next?** If not, it's flavour. Flavour is welcome, but it
doesn't count as teaching.

| You hear | You decide | It trains | It pays | Plan |
| --- | --- | --- | --- | --- |
| A rustle and a sound word | Whether to step in | Sound words | You choose who you meet | 02 |
| A clue | Which spot | Places, descriptions | XP and rarer spirits | 02 |
| A shout | Block, dodge or strike first | Short commands, then longer ones | You take half and hit harder | 01, 03 |
| A name | Which spelling | Close sounds | A better catch | 02 |
| People on the road | Who they are, what they're offering | Different ways of talking | XP, gifts, rumours | 03 |
| Scenes | What somebody really means | Natural conversation | The story | 04 |
| A price, an errand | How much, how many, where, by when | Numbers, times, requests | Money, goods | 05 |
| A lesson at the night school | Three kinds at first, six in the end | What you keep missing | The thing you came for | 05 on |
| Your own words, at bedtime | What each one means | Revision | XP for the whole team | 05 |

**Speaking and writing come in too.** You choose what to say from plan 04, type nicknames and postcard codes from plans 05 and 06,
and build sentences out of syllable blocks from plan 09.

### The word memory (starts recording in 03, starts choosing in 05)
1. Every spoken line lists its words, and which of them **decide** the answer. The content session does the tagging.
2. A right answer without English moves its deciding words up a box. A wrong one brings them back soon. With English showing, a
   right answer only counts as "met". `src/words/mastery.ts` in the Polish game already does this, spaced by days and by playing time.
3. When a hunt, a shout, an errand or a lesson needs a line, it takes the one with the most words due, never one of the last three.
   At least one in five is new.
4. The player sees none of this, only the ink: a word's page starts pale and darkens as they get to know it. Nothing scolds, nothing
   counts days, and no page is ever taken away.
5. **A missed word comes back in another place:** a pedlar shouts it, then it's in a clue, then in a letter.

### Rules for the lines
- At most two new words in a line. A new word turns up at least three times in its province and six times in the game.
- After an answer the game shows the words that decided it. It never names the grammar beforehand.
- Two settings, changeable at any time, so two players at different levels can both be comfortable: how fast people talk (0.75× to
  1×), and when the written words appear (at once, after a second, or only when asked for).
- English is always free. (The design doc has it costing something after three hours. We dropped that.)

### What gets harder
| Province | Level | Your ears practise | Patterns that keep coming back | Speed |
| --- | --- | --- | --- | --- |
| 1 | A2 | Food, directions, requests | -아/어 주세요, -(으)ㄹ까요, 에 and 에서 | 0.85× |
| 2 | A2 | Prices, times, announcements | -(으)니까, -(으)면, counters | 0.85× |
| 3 | A2 to B1 | Descriptions, stories | -는 것 같다, describing nouns | 0.9× |
| 4 | B1 | Hints, excuses, what people avoid saying | -는데, -(으)ㄹ까 봐, -대요 | 0.9× |
| 5 | B1 | Jokes, changes of politeness | 반말 and 존댓말, -더라, -잖아 | 0.95× |
| 6 | B1 | Instructions, causes, letters | Passives and causatives, -느라고 | 0.95× |
| 7 | B1 | Memories, regrets | -던, -았/었던, -(으)ㄹ걸 | natural |
| 8 | high B1 | News, arguments, crowds, noise | Reported speech, -(으)ㄹ 뿐만 아니라 | natural, with noise |

## The order
Every plan ends somewhere worth stopping, with questions for the two players. **If the answers are bad, we fix that before moving on.**

| Plan | What you can do at the end | The question it answers | Spirits drawn |
| --- | --- | --- | --- |
| **03. A team worth raising** | Raise, teach and grow a team, meet people, go out at night | Do you know what to do next, and do you care who comes along? | 20 |
| **04. The first 45 minutes** | Play the real beginning, from the train to the first boss | Are you both annoyed when it stops? | 22 |
| **05. The first volume** | Finish the whole first province: market, night school, first keeper | Do you go to the night school without being sent? | 28 |
| **06. The two of you** | Post spirits to each other and duel by code | Do you shout codes across the room? | 28 |
| **07. The second province** | Harbour, bargaining, fishing | Can a province be built mostly from data? | 40 |
| **08. The third province** | Plains and coast, hunts for two players. **A complete, happy story if we stop here.** | Would you show it to a friend? | 52 |
| **09 to 12** | Provinces 4 to 7, one plan each. Act 2 scripts get their own review before anything is recorded. | Do you want to know what happens? | 100 |
| **13. The last province** | The finale and the credits | Did you hear it before anyone told you? | 108 |
| **14. After the credits** | The island, the other two kittens, one extra page | Did you go back in? | 108 |

Plans 03 to 05 are written. Each later one gets written after the one before it has been played, because that's when we know most.

### What a province is made of
From plan 07 on, a new province should be mostly data and pictures:

- One town with an inn, a market and a night school. One or two wild areas, by evening and by night. One dungeon, one keeper.
- About 12 spirits, 130 new words, 5 patterns and 450 lines, four in five of them spoken.
- Six people on the road. One dish somebody insists you finish.
- **One new thing to do and one new way to listen.** Two of each is too many.

## Who does what
- **Content session:** all Korean (`content/*` PRs), all art (`art/*` PRs), the word tags, the plans.
- **Claude Code:** code, maps, sound, merging, recording voices, playing it through.
- **Rob:** plays each plan, answers its questions, picks voices, decides anything a plan leaves open.

A plan never waits for content: build it with `"ko": "TODO"` and the art that exists. Adding the rest must be a data change.

## Ideas worth one evening's test
- **Saying the name out loud.** Chrome can recognise spoken Korean. Say the spirit's name while you catch it, and it leans closer. It
  would be optional, only ever help, and need a clear note that Chrome sends the sound to Google. Try it after plan 05.
- **The cat as a study partner.** Between hunts it asks what a word means, because it has forgotten.
