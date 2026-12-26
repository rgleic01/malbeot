# 05. The first volume

**The question this answers: do you go to the night school without being sent?**

This finishes the first province: about three hours, from the village to the first keeper. It's also where the learning starts in
earnest, so the rule for the whole plan is: **every lesson gives you something you came for.** If it feels like homework, it's wrong.

*Draft: gets a last look once plan 04 has been played. Story scenes come from `docs/DESIGN.md`, as in plan 04.*

## What to build

### 1. A market town and a second wild area
- **The market:** an inn, six stalls, a night school that doesn't look like one, a yard for sparring. It's a day's walk past the shrine,
  which finally opens.
- **The mountain:** wild levels 8–11 with streams and a ridge, evening and night, six patches, eight kinds of spirits (six new ones).
- Six people on the road, two or three spirits each, levels 8 to 11.

### 2. Money, by ear
- Wins against people pay money. So do favours.
- **Prices are spoken, never written.** You hear "두 개에 삼십 전이에요", then count out the coins. Too little and they laugh and say it again.
  Too much and they hand it back.
- For sale: rice balls, a better charm (× 1.3 odds), taffy (full breath for one spirit), a small bell (no rustling for a while), and one
  useless thing that everybody wants.

### 3. The word memory
Copy `src/words/mastery.ts` and its tests from the Polish game, and follow "The word memory" in the roadmap.
- Lines carry `words` and `key`. The content session fills them in, and a test checks that every `key` word is in its line.
- One function picks lines for hunts, shouts, favours, lessons and the bedtime calling. Test it: due words come first, no line comes
  back within three, one in five is new, and it never runs dry.
- **Words get pages in the book,** after the spirits: the word, its sound, the sentence where you met it and who said it. The ink goes
  from pale to dark in six steps.
- **Click any word in any line** for its meaning. That also puts it in the book and brings it back tomorrow.

### 4. Four ways to train
| | What you do | How long | What it pays |
| --- | --- | --- | --- |
| **소리 사냥,** the sound hunt | As now, with the memory choosing the clues | as long as you like | XP, rare spirits |
| **부탁,** favours | Somebody asks out loud for a thing: what, how many, which colour, where, by when. You bring it. Six patterns with changing details. | 2 to 4 minutes | money, goods, sometimes a rumour |
| **대련,** sparring | In the yard, your partner calls ten moves. You block, dodge or strike first. | 1 minute | XP for each one you read |
| **이름 부르기,** calling names | Before bed: ten words that are due. You hear each one and pick what it means, or see a picture and pick the word. | 1 to 2 minutes | For the whole team, what two even wins would pay |

Calling names pays only for words that are due, so it can't be farmed. Skipping it costs nothing and nobody mentions it.

### 5. The night school (야학)
You go in for something: a move for one of your spirits, tonight's password, a better charm. The lesson takes 60 to 90 seconds.
- **암호, the password.** Tell close sounds apart at the door: 달, 딸, 탈.
- **빈칸, the gap.** Hear a sentence with a hole in it and choose what fills it.
- **심부름, the errand.** Do what you're told, on the map, in the right order: "종을 치기 전에 불을 끄세요."

Get it wrong and somebody explains in one line, if you ask, and you may try again straight away. You always leave with what you came
for. Doing well makes it better.

### 6. Help outside fights
Two spirits can do something in the world, without using up a move: one lights dark places, one carries you over gaps. Any of its kind
in your team will do.

### 7. Your own names
On a spirit's page you can type a nickname in Hangul (up to six syllables). The browser voice says it in fights and when you catch up
at the inn. Offer syllable blocks to click for anyone without a Korean keyboard.

### 8. A dungeon and a keeper
- **The dungeon:** three rooms, each opened by something you heard rather than something you pushed.
- **The keeper:** four spirits at 10, 11, 11 and 12, shouts in two parts. Aim for this with a team at 11: reading two shouts in
  three wins 85% or more, ignoring them about 35%.
- **The first volume** makes charms work better everywhere and opens the road to the next province. It also has a page you can't read yet.

## Balance to check
- Somebody who follows the goal line reaches the keeper with a kitten at about 12 and a team at about 11.
- Per minute, calling names pays best, but only ten or twenty words are due in an evening. After that comes hunting, then favours,
  sparring, and last of all fighting without listening.
- **Time spent:** fights and catching about 45%, walking and people 25%, story 15%, lessons and errands 15%. Log it and print it.

## Saving
Version 4: money, the bag, the words, word pages, nicknames, lessons done, favours, the volume.

## What the content session brings
- **Korean:** about 450 lines, tagged. 130 words with their pages. Five patterns with a one-line explanation each. 40 gaps, 30 password
  sets, 20 errands.
- **Art:** six new spirits, the market, the mountain, the dungeon, ten walking figures, four portraits.

## Order of work
1. The word memory, the tags and the picker, working inside the hunt you already have.
2. Word pages, and clicking on words.
3. The market with prices by ear. **Stop and let Rob go shopping.**
4. Calling names, sparring, favours.
5. The night school. **Stop: does it feel like a reward or like homework?**
6. The mountain, its people, help outside fights, nicknames.
7. The dungeon and the keeper.
8. Play the whole province twice, once by the shortest way and once doing everything.

## Done when
- `npm run check` passes and the balance lines above hold.
- The province takes two to four hours, and the log shows at least 40 decisions an hour that hung on understanding Korean.
- A word missed in a clue came back within the evening, in another place.

## What the players will judge
- [ ] Did you go to the night school because you wanted something?
- [ ] Did you buy the wrong number of something and laugh?
- [ ] Did a word you'd missed come back, and did you know it?
- [ ] Did you call names before bed without being told to?
- [ ] Did you understand more in the third hour than in the first?

## Not now
Trading and duels (plan 06), hunts for two players, the other three kinds of lesson, the second province.
