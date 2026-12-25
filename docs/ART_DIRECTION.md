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

## Things to avoid
- A red sun, or red rays on white: in this story that is the empire's flag. The disc in the sky is always the moon.
- Anything that resembles a creature, item or screen from an existing game.

## How it's made
`scripts/art/sprite_kit.py` turns smooth shapes into pixel art. `starters.py`, `forest_spirits.py` and `inn_cats.py` draw the
creatures, `forest_dusk.py` the backdrop, and `export.py` writes the strips. `inn_cats.py` is a draft: it waits for photos.
The forest map (plan 02): `map_kit.py` paints the ground from an ASCII layout (light + ramp, dithered, blue dusk shadows),
`map_props.py` draws what stands on it with `sprite_kit` in the backdrop's colours, `walkers.py` holds the hand-drawn
pixel grids for you and the kittens, and `forest_map.py` puts it together. They need numpy, scipy, Pillow, opencv and
cairocffi: `python3 -m venv ~/artvenv && ~/artvenv/bin/pip install numpy scipy pillow opencv-python-headless cairocffi`.
