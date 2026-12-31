import { describe, expect, it } from 'vitest';
import { fitBirthName, fitName, personNameParts, textUnits } from './display';

const prefs = { script: 'kana' as const, preferNickname: false };

describe('name fitting', () => {
  it('keeps short names on one line', () => {
    expect(fitName(['やまだ', 'れん'])).toEqual({ lines: ['やまだ れん'], size: 16 });
    const seven = fitName(['たかはし', 'まこと']); // 7 + space
    expect(seven.lines).toEqual(['たかはし まこと']);
    expect(seven.size).toBeGreaterThan(15);
  });

  it('splits family / given onto two lines when longer than one line', () => {
    expect(fitName(['ちょうそかべ', 'もとちか']).lines).toEqual(['ちょうそかべ', 'もとちか']);
    expect(fitName(['たかはし', 'まことろう']).size).toBe(16);
  });

  it('shrinks the font little by little for long parts', () => {
    const size = (given: string) => fitName(['ひがしくぜ', given]).size;
    expect(size('まさのすけろう')).toBe(16); // 7
    expect(size('あれくさんどろす')).toBe(14.7); // 8
    expect(size('あれくさんどろすた')).toBe(13); // 9
    expect(size('あれくさんどろすたあ')).toBe(11.6); // 10
  });

  it('breaks a part instead of making it too small', () => {
    expect(fitName(['田中', 'クリストファーアンダーソン'])).toEqual({ lines: ['田中', 'クリストファー', 'アンダーソン'], size: 16 });
    // never before a small kana or a long vowel mark
    expect(fitName(['しずおかのおばあちゃん']).lines.join('')).toBe('しずおかのおばあちゃん');
    expect(fitName(['アアアアアーアアアアア']).lines).toEqual(['アアアアアー', 'アアアアア']);
    // very long: as many lines as needed
    const long = fitName(['あ'.repeat(40)]);
    expect(long.lines.join('')).toBe('あ'.repeat(40));
    expect(long.size).toBeGreaterThanOrEqual(11);
  });

  it('breaks ruby only when the reading can be broken with it', () => {
    expect(fitName(['{クリストファーアンダーソン|くりすとふぁーあんだーそん}']).lines).toEqual([
      '{クリストファー|くりすとふぁー}',
      '{アンダーソン|あんだーそん}',
    ]);
    const wide = '{一二三|ああああああああああああああああああああああああ}';
    expect(fitName([wide]).lines).toEqual([wide]); // can't be broken: shrinks further
    expect(fitName([wide]).size).toBeLessThan(11);
  });

  it('fits the birth name in the same way', () => {
    expect(fitBirthName('')).toMatchObject({ lines: [] });
    expect(fitBirthName('旧姓 佐藤')).toEqual({ lines: ['旧姓 佐藤'], size: 10.9 });
    expect(fitBirthName('旧姓 クリストファーアンダーソン').lines).toEqual(['旧姓', 'クリストファー', 'アンダーソン']);
  });

  it('counts half-width characters narrower', () => {
    expect(textUnits('ABC')).toBeCloseTo(2.25);
    expect(textUnits('{山田|やまだ}')).toBe(2);
    expect(textUnits('{亜歴山多|あれくさんどろすた}')).toBeCloseTo(9 * 0.55); // reading is wider than the kanji
    expect(textUnits('{山田|やまだ} {蓮|れん}')).toBeCloseTo(3.65); // 2 + space 0.55 + max(1, れん 2 * 0.55)
    expect(fitName(['Alex', 'Smith']).lines).toEqual(['Alex Smith']); // about 5.9
    expect(fitName(['Alexander', 'Smith']).lines).toEqual(['Alexander', 'Smith']); // about 8.7
  });

  it('splits nicknames at the first space', () => {
    expect(personNameParts({ id: 'x', nickname: 'しずおかの ばあば' }, { ...prefs, preferNickname: true })).toEqual([
      'しずおかの',
      'ばあば',
    ]);
  });

  it('builds per-part ruby in furigana mode', () => {
    expect(
      personNameParts(
        { id: 'x', familyName: '長宗我部', familyNameKana: 'ちょうそかべ', givenName: '元親', givenNameKana: 'もとちか' },
        { script: 'furigana', preferNickname: false },
      ),
    ).toEqual(['{長宗我部|ちょうそかべ}', '{元親|もとちか}']);
  });
});
