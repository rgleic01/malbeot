/** Every synthesized sound effect's name (src/audio/sfx.ts plays them). A list, so scenes can be checked against it. */
export const SFX_NAMES = [
  "whoosh", "swish", "hit", "thud", "crit", "ember", "fireball", "puff", "shout", "bite", "leaves",
  "crouch", "glare", "boing", "splash", "snore", "dream", "roar", "sparkle", "wave", "faint", "heal",
  "levelUp", "learn", "move", "pick", "back", "hop", "step", "whistle", "readRight", "spring", "burnTick",
  "drop", "blip", "win", "rustle", "bell", "burst", "brush", "run",
  "paper", "drum", "breath", "inkRun", "drawn",
] as const;
export type Sfx = (typeof SFX_NAMES)[number];
