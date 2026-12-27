# Art direction

Painted pixel art, warm where the Polish game is cold: persimmon orange, celadon, ink blue, brass and snow. Each province
gets its own season and its own light. The backgrounds are rich and dithered; the creatures use clean dark-coloured outlines
and four flat tones per colour, so they read at a glance in front of them.

## Creatures
1. **Recognisable from the shadow alone.** Check the silhouette before the details.
2. **Each evolution changes the body and the pose, not just the size.** A final form should make you say "oh no".
3. **Personality in the pose.** 노랑이: paws on hips. 풀쾡이: mid-pounce. 고등어: a loaf.
4. Cute first, strange second, frightening only on purpose.
5. Light comes from the top left. The outline is the darkest shade of the colour next to it, never black.
6. Everyone faces left; the player's side is mirrored, so nothing may break in a mirror (no writing except 王).
7. Kittens are about 60–95 art pixels tall, first evolutions about 120, final forms about 165.
8. 별난 (rare) versions change only the colours and add one small star.

## The inn cats
Drawn from photos of two real cats, so keep them recognisable at every size, the map included.
- **에일로이:** small and round. Grey cap and cheeks, a peach blaze down the forehead, white muzzle, chest and belly, peach
  ears, olive eyes. Leans on a silk bolster with one paw on her hip, and never gets up for anybody.
- **티오:** large and lanky, long white fur. A dark brown cap split by a white blaze, dark ears (the tip of one is white), a
  dark rump and tail, pale green eyes. Sits up very straight, or hides behind a rice chest that is too small for him.

## Things to avoid
- A red sun, or red rays on white: in this story that is the empire's flag. The disc in the sky is always the moon.
- Anything that resembles a creature, item or screen from an existing game.

## How it's made
`scripts/art/sprite_kit.py` turns smooth shapes into pixel art. `starters.py`, `forest_spirits.py` and `forest_more.py` draw the
creatures, `inn_cats.py` the innkeepers, `forest_dusk.py` the backdrop, and `export.py` writes the strips.
The forest map (plan 02): `map_kit.py` paints the ground from an ASCII layout (light + ramp, dithered, blue dusk shadows),
`map_props.py` draws what stands on it with `sprite_kit` in the backdrop's colours, `walkers.py` holds the hand-drawn
pixel grids for you and the kittens (`road_people.py` those for the people on the road), and `forest_map.py` puts it together.
The village (plan 04): `village_props.py` (thatched houses with lit paper doors, the school, the well, stone walls, twig
fences, haystacks, sheaves, cabbages, peppers, chimney smoke) and `village_map.py`, which paints with the forest's `paint()`
plus fields. `village_map.py --still out.png` draws one screen at dusk (`docs/stills/village-dusk.png`). They need numpy, scipy, Pillow, opencv and
cairocffi: `python3 -m venv ~/artvenv && ~/artvenv/bin/pip install numpy scipy pillow opencv-python-headless cairocffi`.
