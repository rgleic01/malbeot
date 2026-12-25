/*
 * The audio context, the mute switch and the effects bus. Browsers allow sound only after a click
 * or key press, so nothing plays until unlock(). Voiced lines duck the effects a little.
 * (After the Polish game's src/audio/sound.ts, without the music layers.)
 */

const MUTE_KEY = "malbeot-muted";
/** ?mute in the address: no effects and no voice for this visit (for testing). M can't undo it, and it isn't saved. */
export const FORCED_MUTE = typeof location !== "undefined" && new URLSearchParams(location.search).has("mute");

class SoundDirector {
  private context?: AudioContext;
  private master?: GainNode;
  private bus?: GainNode;
  private muted = FORCED_MUTE || localStorage.getItem(MUTE_KEY) === "1";
  private speaking = new Set<symbol>();

  unlock(): void {
    if (FORCED_MUTE) return; // No audio context at all.
    if (!this.context) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.context.destination);
      // A gentle limiter so stacked hits never clip.
      const comp = this.context.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 6;
      comp.connect(this.master);
      this.bus = this.context.createGain();
      this.bus.gain.value = 0.7;
      this.bus.connect(comp);
    }
    if (this.context.state === "suspended") void this.context.resume();
  }

  /** The context and bus for one effect, or undefined while locked or muted. */
  sfxOutput(): { context: AudioContext; bus: GainNode } | undefined {
    if (!this.context || !this.bus || this.muted) return undefined;
    return { context: this.context, bus: this.bus };
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    if (FORCED_MUTE) muted = true;
    this.muted = muted;
    if (!FORCED_MUTE) localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.02);
    if (muted) window.speechSynthesis?.cancel();
  }

  speechStart(): symbol {
    const token = Symbol("speech");
    this.speaking.add(token);
    this.duck();
    return token;
  }

  speechEnd(token: symbol): void {
    this.speaking.delete(token);
    this.duck();
  }

  speechReset(): void {
    this.speaking.clear();
    this.duck();
  }

  private duck(): void {
    if (!this.bus || !this.context) return;
    this.bus.gain.setTargetAtTime(this.speaking.size ? 0.45 : 0.7, this.context.currentTime, 0.08);
  }
}

export const sound = new SoundDirector();
