import { sound } from "./sound";

/*
 * Korean lines out loud: a recording from public/audio if one exists, else the browser's ko-KR
 * voice. The same interface as the Polish game's src/audio/speech.ts, so recordings can replace
 * the browser voice later without touching the game: add files and public/audio/manifest.json
 * ({"format": 1, "files": {"voice|text": "file.mp3"}}).
 */

export type SpeakOptions = {
  rate?: number;
  /** Who is speaking (e.g. "jeongho", "kitten"); picks a recording made in that voice. */
  voice?: string;
  /** Browser voice pitch, 0–2. */
  pitch?: number;
};

export class NoKoreanVoiceError extends Error {
  constructor() {
    super("No Korean (ko-KR) speech voice is available in this browser.");
    this.name = "NoKoreanVoiceError";
  }
}

export function findKoreanVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const korean = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("ko"));
  return korean.find((v) => /google|microsoft/i.test(v.name) && /neural|natural/i.test(v.name))
    ?? korean.find((v) => /yuna|google|microsoft/i.test(v.name))
    ?? korean[0];
}

async function availableVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!("speechSynthesis" in window)) return [];
  const now = window.speechSynthesis.getVoices();
  if (now.length > 0) return now;
  return new Promise((resolve) => {
    const finish = (): void => {
      window.clearTimeout(timeout);
      window.speechSynthesis.removeEventListener("voiceschanged", finish);
      resolve(window.speechSynthesis.getVoices());
    };
    const timeout = window.setTimeout(finish, 1000);
    window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
  });
}

/** True if a Korean voice (or at least one recording) can speak. Checked once. */
let voiceCheck: Promise<boolean> | undefined;
export function hasKoreanVoice(): Promise<boolean> {
  voiceCheck ??= availableVoices().then((v) => !!findKoreanVoice(v));
  return voiceCheck;
}

function speakWithSynthesis(text: string, rate: number, pitch: number): Promise<void> {
  return availableVoices().then((voices) => {
    const voice = findKoreanVoice(voices);
    if (!voice) throw new NoKoreanVoiceError();
    return new Promise<void>((resolve, reject) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      u.voice = voice;
      u.rate = rate;
      u.pitch = pitch;
      u.onend = () => resolve();
      u.onerror = (e) => (e.error === "interrupted" || e.error === "canceled" ? resolve() : reject(new Error(`Korean speech failed: ${e.error}`)));
      window.speechSynthesis.speak(u);
    });
  });
}

let currentAudio: HTMLAudioElement | undefined;

/** How fast people talk (the menu's setting): 0.75, 0.85 or 1. Recordings and the browser voice both follow it. */
let talkSpeed = 1;
export function setTalkSpeed(x: number): void {
  talkSpeed = Math.max(0.5, Math.min(1, x));
}
export const getTalkSpeed = () => talkSpeed;

/** Stops any line that is playing (recording or browser speech). */
export function stopSpeaking(): void {
  sound.speechReset();
  currentAudio?.pause();
  currentAudio = undefined;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function playAudioFile(url: string, rate: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    currentAudio = audio;
    audio.playbackRate = rate;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error(`Could not play audio file: ${url}`));
    void audio.play().catch(reject);
  });
}

type AudioManifest = { format: number; files: Record<string, string> };
type AudioIndex = { byKey: Map<string, string>; byText: Map<string, string> };
const AUDIO_DIR = "audio/";
let index: Promise<AudioIndex> | undefined;

async function loadIndex(): Promise<AudioIndex> {
  let files: Record<string, string> = {};
  try {
    const response = await fetch(`${AUDIO_DIR}manifest.json`);
    if (response.ok) files = ((await response.json()) as AudioManifest).files ?? {};
  } catch {
    // No manifest: no recordings yet.
  }
  const byKey = new Map(Object.entries(files));
  const byText = new Map<string, string>();
  for (const [key, file] of byKey) {
    const text = key.slice(key.indexOf("|") + 1);
    if (!byText.has(text)) byText.set(text, file);
  }
  return { byKey, byText };
}

function audioIndex(): Promise<AudioIndex> {
  index ??= loadIndex();
  return index;
}

/** The recording for a line: in its own voice, else the same text in any voice. */
export async function recordingFor(text: string, voice?: string): Promise<string | undefined> {
  const { byKey, byText } = await audioIndex();
  const file = (voice ? byKey.get(`${voice}|${text}`) : undefined) ?? byText.get(text);
  return file ? `${AUDIO_DIR}${file}` : undefined;
}

/** Plays a line. Resolves when it ends; rejects with NoKoreanVoiceError if nothing can say it. */
export async function speak(text: string, { rate = 0.95, voice, pitch = 1 }: SpeakOptions = {}): Promise<void> {
  if (sound.isMuted()) return;
  if (text.trim() === "TODO" || text.includes("TODO")) return; // not written yet: nothing to say
  const token = sound.speechStart();
  try {
    const url = await recordingFor(text, voice);
    if (sound.isMuted()) return; // Muted while the line was being looked up.
    if (url) {
      try {
        // Recordings play at the chosen speed, and slower still when a line is asked for slowly.
        await playAudioFile(url, talkSpeed * Math.min(1, rate / 0.95));
        return;
      } catch {
        // A listed file can still fail to load; use browser speech instead.
      }
    }
    if (sound.isMuted()) return;
    await speakWithSynthesis(text, rate * talkSpeed, pitch);
  } finally {
    sound.speechEnd(token);
  }
}
