/*
 * Game time. The Phaser scene advances it every frame; holding Space sets speed to 3, which also
 * speeds up tweens and timers. Everything that waits during a turn waits on this clock, so the
 * DOM text and health bars keep pace with the sprites.
 */
type Waiter = { at: number; resolve: () => void };
type Frame = (now: number) => boolean | void;

class Clock {
  now = 0;
  speed = 1;
  private waiters: Waiter[] = [];
  private frames = new Set<Frame>();

  tick(deltaMs: number): void {
    this.now += Math.min(deltaMs, 100) * this.speed;
    const due = this.waiters.filter((w) => w.at <= this.now);
    this.waiters = this.waiters.filter((w) => w.at > this.now);
    due.forEach((w) => w.resolve());
    for (const f of [...this.frames]) if (f(this.now) === false) this.frames.delete(f);
  }

  /**
   * Drops every pending wait and frame callback: whatever was waiting simply never resumes.
   * Used when Esc throws the current screen away.
   */
  cancelAll(): void {
    this.waiters = [];
    this.frames.clear();
    this.epoch += 1;
  }

  /** Bumped by cancelAll(); long-running flows compare it to know they were cancelled. */
  epoch = 0;

  wait(ms: number): Promise<void> {
    if (ms <= 0) return Promise.resolve();
    return new Promise((resolve) => this.waiters.push({ at: this.now + ms, resolve }));
  }

  /** Calls `f` every frame until it returns false. */
  onFrame(f: Frame): () => void {
    this.frames.add(f);
    return () => this.frames.delete(f);
  }

  /** Runs `f(t)` with t from 0 to 1 over `ms`, eased, and resolves at the end. */
  animate(ms: number, f: (t: number) => void, ease: (t: number) => number = (t) => t): Promise<void> {
    const start = this.now;
    return new Promise((resolve) => {
      this.onFrame((now) => {
        const t = Math.min(1, (now - start) / Math.max(ms, 1));
        f(ease(t));
        if (t >= 1) {
          resolve();
          return false;
        }
      });
    });
  }
}

export const clock = new Clock();
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
