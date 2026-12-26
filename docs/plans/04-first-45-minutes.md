# 04. The first 45 minutes

**The question this answers: when it stops, are you both annoyed?**

This is the real beginning of the game: a train, a village, a school, the forest you know, the first boss, and the thing that sends
you out into the country. Plan 03's rules stay as they are.

**You need `docs/DESIGN.md` for this plan.** Its section "The first 45 minutes" says what happens, minute by minute. It isn't in the repo
because it's full of spoilers. If this machine doesn't have it, ask Rob. **Keep spoilers out of commit messages, PR titles and the
README.** Scenes have neutral ids (s01, s02…).

*Draft: numbers and details get a last look once plan 03 has been played.*

## What to build

### 1. A scene player
- Scenes are data: `content/story/s01.json` and so on, a list of steps. The kinds: `say`, `ask`, `walk`, `face`, `show`, `hide`, `give`,
  `flag`, `goal`, `sound`, `light`, `wait`, `shake`, `fight`, `map`. A test loads every scene and checks that every id in it exists.
- **Talking:** a portrait, a name, one or two lines at a time. The voice starts, the words follow by the player's setting. R hears it
  again, twice in a row slower, T shows English, Enter goes on. The last 30 lines can be read back from the Esc menu.
- **Answering** (`ask`): two or three things you could say, in Korean. The answer changes what comes back, sometimes a small thing later.
  It never blocks the way and nothing is marked wrong.
- Nobody talks for more than about 90 seconds before you get to do something. After you've seen a scene once, Esc skips it.

### 2. Places
- **The station:** small, at dusk. The train leaves behind you.
- **The village:** about 60 × 48 tiles. Home, the school, the well, a yard with big jars, eight or nine houses, fields and a road north to
  the forest you already have. The inn stays where it is.
- **Three rooms:** home, the school, and one very small one.
- **Three lights:** late afternoon, dusk, dark. Use the night from plan 03.
- Ten villagers, each with two things to say before the turn in the story and one after it. Nobody stands still for no reason.

### 3. The way the evening goes
- The kitten pick and the first fight move to the station platform. The forest becomes the middle of the evening: plan 02's goals fold
  into the story's.
- **A purse.** Money comes from people on the road. There's one thing to buy, from a pedlar, and it's a joke.
- **A boss with a rule of its own.** It has a size from 1 to 5, which you can see, and each step adds 15% to its attack. Something somebody
  said earlier that evening tells you how to make it smaller. The content brings that choice as an extra line in the fight panel.
  - Aim for a win 90% of the time or more if you knew the trick, and about 45% if you didn't.
  - Lose, and the hint comes again, plainer. Lose twice and it's said outright. Nobody gets stuck.
- **A scene in the dark,** by ear only. The screen shows almost nothing for about a minute. What you heard decides where you look next.
  Every choice gets there in the end, and the wrong ones are worth seeing.
- **The end:** a map of the country unrolls, with one road lit. Then the title. The save goes on from there, back in the village, with the
  forest, the inn, 정호 and the night all open.

### 4. The voice that matters
The `book` voice belongs to one person in this plan and is never used for anybody else. **Rob picks it first,** from an audition of
four with these three kinds of line: a dictionary entry, a joke, a scolding. Nothing in this plan gets recorded before that.

## What makes it good
- **Quiet.** The best minutes have almost no music, no shaking and no text you have to hurry through.
- **Your cat is in every scene.** It reacts before you do.
- **Something is funny** at least every five minutes until the light goes.
- With the sound off it still works: the scene in the dark writes its words faintly where the sound comes from.
- **No drills, no grammar words, no lesson.** This is the hook.

## Saving
Version 3. A new game starts at the station. **Saves from the forest stay playable as they are,** marked 옛 숲 (the old forest) on the title
screen, and there are now four slots.

## What the content session brings
- **Korean:** about 14 scenes and 30 villager lines, 250 lines in all, nearly all spoken.
- **Art:** eight portraits with three faces each, the station, the village and room pieces, twelve walking figures, the boss.
- The three scenes that matter most get read cold by a fresh session before anything is recorded.

## Order of work
1. The scene player with one short test scene on the forest map: talk, answer, walk, a change of light.
2. The voice audition for `book`. **Rob chooses.**
3. One still picture of the village at dusk. Fix the weakest things twice. **Stop and show Rob.**
4. The village, the station, the rooms, walking between them.
5. Scenes up to the forest, with the platform fight.
6. The boss.
7. The scene in the dark and the end. **Stop and polish the dark one.**
8. Play all of it three times: understanding everything, understanding nothing, and with the sound off.

## Done when
- `npm run check` passes, and all three playthroughs reach the end in 40 to 55 minutes.
- Closing the browser at any point loses at most the scene you were in.
- No line appears on the screen without its voice, or a TODO in `docs/SESSION.md`.

## What the players will judge
- [ ] Did you both ask to go on when it stopped?
- [ ] Did somebody laugh without reading the English?
- [ ] Did somebody say the cat's name out loud?
- [ ] Did you work out the boss from what you'd heard?
- [ ] Was the room quiet during the scene in the dark?

## Not now
The market, the night school as a place to study, the keeper, trading, anything beyond the first valley.
