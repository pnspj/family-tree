// Text helpers for showing people on cards and dialogs.
import { isDeceased, yearsBetween } from '../core/date';
import type { Kinship } from '../core/kinship';
import type { PartialDate, Person } from '../core/types';
import type { Script, ViewPrefs } from '../prefs';

const join = (a?: string, b?: string) => [a, b].filter(Boolean).join(' ');
const esc = (s: string) => s.replace(/[{}|]/g, '');
const ruby = (base?: string, reading?: string) => (base ? (reading ? `{${esc(base)}|${esc(reading)}}` : esc(base)) : '');

export const isKana = (p: { script: Script }) => p.script === 'kana';

const parts = (...xs: (string | undefined)[]) => xs.map((x) => (x ? esc(x) : '')).filter(Boolean);
/** Splits free text at the first space: "しずおかの ばあば" -> two parts. */
const splitFirstSpace = (s: string) => {
  const m = esc(s).trim().match(/^(\S+)\s+(.+)$/);
  return m ? [m[1], m[2]] : [esc(s).trim()];
};

/**
 * Name split into parts (family / given), each as ruby markup in furigana mode,
 * so long names can be shown on two lines.
 */
export function personNameParts(p: Person, prefs: Pick<ViewPrefs, 'script' | 'preferNickname'>): string[] {
  if (prefs.preferNickname && p.nickname) return splitFirstSpace(p.nickname);
  const kanji = parts(p.familyName, p.givenName);
  const kana = parts(p.familyNameKana, p.givenNameKana);
  if (prefs.script === 'kana') return kana.length ? kana : kanji.length ? kanji : p.nickname ? splitFirstSpace(p.nickname) : [];
  if (prefs.script === 'furigana' && kanji.length) {
    // Per-part readings; a part without its kana reading is shown bare.
    return [ruby(p.familyName, p.familyNameKana), ruby(p.givenName, p.givenNameKana)].filter(Boolean);
  }
  return kanji.length ? kanji : kana.length ? kana : p.nickname ? splitFirstSpace(p.nickname) : [];
}

/** Name as one line of (ruby) markup. */
export const personName = (p: Person, prefs: Pick<ViewPrefs, 'script' | 'preferNickname'>) => personNameParts(p, prefs).join(' ');

/** 旧姓 line: "旧姓 佐藤" / "もとは さとう" / furigana markup; '' when none. */
export function birthNameText(p: Person, script: Script): string {
  const kanji = p.birthFamilyName;
  const kana = p.birthFamilyNameKana;
  if (!kanji && !kana) return '';
  if (script === 'kana') return `もとは ${esc(kana || kanji!)}`;
  if (script === 'furigana') return `{旧姓|きゅうせい} ${kanji ? ruby(kanji, kana) : esc(kana!)}`;
  return `旧姓 ${esc(kanji || kana!)}`;
}

/** Plain name for dialogs and labels. */
export const plainName = (p?: Person) =>
  p ? join(p.familyName, p.givenName) || join(p.familyNameKana, p.givenNameKana) || p.nickname || '（なまえなし）' : '';

export const formatDate = (d: PartialDate) => `${d.y}年${d.m ? `${d.m}月` : ''}${d.d ? `${d.d}日` : ''}`;

export function lifeText(p: Person, today: Date, kana: boolean): string {
  const now = { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
  if (isDeceased(p)) {
    const span = p.birth || p.death ? `${p.birth?.y ?? '?'}–${p.death?.y ?? '?'}` : '';
    const age = p.birth && p.death ? yearsBetween(p.birth, p.death) : undefined;
    if (kana) return age === undefined ? 'なくなった' : `${age}さいで なくなった`;
    return [span, age === undefined ? '故人' : `満${age}歳で没`].filter(Boolean).join('・');
  }
  if (!p.birth) return '';
  const age = yearsBetween(p.birth, now);
  return kana ? `${age}さい` : `${p.birth.y}年生・${age}歳`;
}

/** Kinship label; ruby markup in furigana mode. */
export function kinshipText(k: Kinship | undefined, prefs: Pick<ViewPrefs, 'script' | 'showSide'>): string {
  if (!k) return '';
  const base = prefs.script === 'kana' ? k.kana : prefs.script === 'furigana' ? k.ruby : esc(k.kanji);
  if (!prefs.showSide || !k.side) return base;
  const paternal = k.side === 'paternal';
  const side =
    prefs.script === 'kana'
      ? paternal ? 'おとうさんがわの ' : 'おかあさんがわの '
      : prefs.script === 'furigana'
        ? paternal ? '{父方|ちちかた}の' : '{母方|ははかた}の'
        : paternal ? '父方の' : '母方の';
  return side + base;
}

/** Text length without readings (for choosing a smaller font). */
export const visibleLength = (markup: string) => markup.replace(/\{([^|}]*)\|[^}]*\}/g, '$1').length;

const plainUnits = (s: string) => {
  let u = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x41 && c <= 0x5a) u += 0.75; // A-Z
    else u += c < 0x1100 || (c >= 0xff61 && c <= 0xff9f) ? 0.55 : 1;
  }
  return u;
};

/** Ruby text is drawn at about this fraction of the base font size. */
const RT_SCALE = 0.55;

/**
 * Display width in full-width characters (half-width letters/digits/kana count ~0.55, capitals 0.75).
 * A ruby segment is as wide as the wider of its base text and its reading.
 */
export function textUnits(markup: string): number {
  let u = 0;
  const rest = markup.replace(/\{([^|}]*)\|([^}]*)\}/g, (_m, base: string, reading: string) => {
    u += Math.max(plainUnits(base), plainUnits(reading) * RT_SCALE);
    return '';
  });
  return u + plainUnits(rest);
}

/** Full-width characters that fit on one name line of a card at normal size. */
export const NAME_LINE_UNITS = 8;

/** Width of a card's content in px (.card in tree.css: 144 less border and padding), with a little to spare. */
const LINE_WIDTH = 126;
const NAME_SIZE = { max: 16, min: 11 };
const BIRTH_NAME_SIZE = { max: 10.9, min: 9 };

/** Text of a card as lines of (ruby) markup and the font size (px) at which all of them fit the card. */
export interface TextFit {
  lines: string[];
  size: number;
}

/**
 * Largest font size at which a line fits. Safari widens every character of a font without a bold
 * weight (Hiragino Maru Gothic) by 1px when it makes the bold itself, so leave 1px per character.
 */
const lineSize = (line: string, max: number) =>
  Math.min(max, Math.max(1, LINE_WIDTH - visibleLength(line)) / Math.max(1, textUnits(line)));

/** Characters that should not start a line. */
const NO_LINE_START = /[ーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ・･＝=\-\s\u3099\u309a]/;

/** Breaks a line into two near its middle, or returns undefined when it can't be broken. */
function breakLine(line: string): [string, string] | undefined {
  const m = line.match(/^\{([^|}]*)\|([^}]*)\}$/);
  const base = Array.from(m ? m[1] : line);
  const reading = m && Array.from(m[2]);
  // Only a name whose reading matches it character by character (katakana) can be broken together with it.
  if (base.length < 2 || (reading ? reading.length !== base.length : line.includes('{'))) return undefined;
  const middle = base.length / 2;
  const places = base.map((_, i) => i).slice(1).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  const at = places.find((i) => !NO_LINE_START.test(base[i])) ?? places[0];
  const part = (from: number, to?: number) => {
    const text = base.slice(from, to).join('');
    return reading ? `{${text}|${reading.slice(from, to).join('')}}` : text.trim();
  };
  return [part(0, at), part(at)];
}

/** Shrinks lines to fit; lines that would become smaller than `min` are broken instead when possible. */
function fitLines(lines: string[], { max, min }: { max: number; min: number }): TextFit {
  const breakLong = (line: string): string[] => {
    const halves = lineSize(line, max) < min ? breakLine(line) : undefined;
    return halves ? halves.flatMap(breakLong) : [line];
  };
  const fitted = lines.flatMap(breakLong);
  // Round down: rounding up could make a line too wide.
  return { lines: fitted, size: Math.floor(Math.min(max, ...fitted.map((l) => lineSize(l, max))) * 10) / 10 };
}

/** Name on a card: one line when it fits, otherwise family / given on their own lines. */
export function fitName(nameParts: string[]): TextFit {
  const oneLine = nameParts.join(' ');
  return fitLines(textUnits(oneLine) <= NAME_LINE_UNITS ? [oneLine] : nameParts, NAME_SIZE);
}

/** 旧姓 on a card: "旧姓 佐藤" on one line when it fits, otherwise the name below the word 旧姓. */
export function fitBirthName(text: string): TextFit {
  if (!text) return { lines: [], size: BIRTH_NAME_SIZE.max };
  const space = text.indexOf(' ');
  const oneLine = lineSize(text, BIRTH_NAME_SIZE.max) >= BIRTH_NAME_SIZE.min;
  return fitLines(oneLine ? [text] : [text.slice(0, space), text.slice(space + 1)], BIRTH_NAME_SIZE);
}
