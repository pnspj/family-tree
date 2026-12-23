import { describe, expect, it } from 'vitest';
import { computeLayout, DEFAULT_LAYOUT } from '../layout/layout';
import { MIN_READABLE_SCALE, PAD } from '../ui/TreeView';
import { createKinship } from './kinship';
import { validate } from './ops';
import { largeSampleFile, sampleFile } from './sample';

describe('sampleFile (default)', () => {
  const f = sampleFile();
  it('is a valid family of seven without divorced or deceased people', () => {
    expect(validate(f)).toEqual([]);
    expect(f.persons).toHaveLength(7);
    expect(f.unions.every((u) => u.status === 'current')).toBe(true);
    expect(f.persons.some((p) => p.death || p.deceased)).toBe(false);
  });
  it('fits a phone screen without falling back to centering one card', () => {
    const { width, height } = computeLayout(f, DEFAULT_LAYOUT);
    const [w, h] = [390, 400]; // tree area on a common phone, below the toolbar
    expect(Math.min(w / (width + PAD * 2), h / (height + PAD * 2))).toBeGreaterThanOrEqual(MIN_READABLE_SCALE);
  });
  it('relates everyone to the viewpoint person', () => {
    const k = createKinship(f);
    for (const p of f.persons) if (p.id !== 'ren') expect(k.resolve('ren', p.id, { pathFallback: false }), p.id).toBeDefined();
  });
});

describe('largeSampleFile', () => {
  it('stays available with its 27 people', () => expect(largeSampleFile().persons).toHaveLength(27));
});
