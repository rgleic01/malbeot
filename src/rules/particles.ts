/*
 * Korean particles. {A:이/가} picks the form before the slash after a final consonant and the
 * one after it after a vowel; 으로/로 also takes 로 after ㄹ. Numbers are read Sino-Korean.
 */

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const RIEUL = 8; // jongseong index of ㄹ

/** Final consonant of a number as read aloud: 0 none, 8 ㄹ, anything else some consonant. */
function numberFinal(digits: string): number {
  const n = digits.replace(/^0+(?=\d)/, "");
  const last = n[n.length - 1];
  // 영 일 이 삼 사 오 육 칠 팔 구
  const byDigit = [21, RIEUL, 0, 16, 0, 0, 1, RIEUL, RIEUL, 0];
  if (n === "0") return byDigit[0];
  if (last !== "0") return byDigit[Number(last)];
  // 십 백 천 만: the last non-zero place decides.
  const zeros = n.length - n.replace(/0+$/, "").length;
  return [17, 1, 4, 4][Math.min(zeros, 4) - 1] ?? 4;
}

/** Final consonant (jongseong index) of the word's last sound; 0 = ends in a vowel. */
export function finalOf(word: string): number {
  const trimmed = word.trim();
  const digits = trimmed.match(/\d+$/);
  if (digits) return numberFinal(digits[0]);
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (code >= HANGUL_START && code <= HANGUL_END) return (code - HANGUL_START) % 28;
  return 0;
}

/** The word with its particle: attach("물범", "이/가") = "물범이". */
export function attach(word: string, pair: string): string {
  const [withFinal, withVowel] = pair.split("/");
  const final = finalOf(word);
  const useFinal = withFinal === "으로" ? final !== 0 && final !== RIEUL : final !== 0;
  return word + (useFinal ? withFinal : withVowel);
}

/** Fills {A}, {B:은/는}, {M:을/를}, {N:이/가} and so on. Unknown names stay as they are. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{([A-Z])(?::([^}]+))?\}/g, (whole, name: string, pair?: string) => {
    const value = vars[name];
    if (value === undefined) return whole;
    return pair ? attach(String(value), pair) : String(value);
  });
}
