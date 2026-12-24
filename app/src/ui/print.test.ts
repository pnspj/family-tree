import { describe, expect, it } from 'vitest';
import { pngScale, sheetGeometry, xmlStyle } from './Print';

describe('xmlStyle', () => {
  it('keeps minified media queries from breaking the SVG document', () => {
    expect(xmlStyle('@media (width<=520px){a{b:c}}')).toBe('<style><![CDATA[@media (width<=520px){a{b:c}}]]></style>');
  });
  it('splits a CDATA end marker inside the CSS', () => {
    expect(xmlStyle('a{content:"]]>"}')).toBe('<style><![CDATA[a{content:"]]]]><![CDATA[>"}]]></style>');
  });
});

describe('sheetGeometry', () => {
  const wide = { width: 1800, height: 700 };
  const tall = { width: 400, height: 1500 };

  it.each([
    ['landscape', wide],
    ['landscape', tall],
    ['portrait', wide],
    ['portrait', tall],
  ] as const)('keeps the tree between title and date (%s, %o)', (orientation, layout) => {
    const g = sheetGeometry(orientation, layout, '山田家の家系図', true);
    expect(g.tree.x).toBeGreaterThanOrEqual(38);
    expect(g.tree.x + layout.width * g.tree.scale).toBeLessThanOrEqual(g.w - 38);
    expect(g.tree.y).toBeGreaterThan(38 + 24 + 8); // below the title's baseline and descenders
    expect(g.tree.y + layout.height * g.tree.scale).toBeLessThan(g.h - 38 - 14); // above the date
  });

  it('shrinks a long title to the sheet width', () => {
    const title = '家'.repeat(80);
    const g = sheetGeometry('landscape', wide, title, true);
    expect(g.titleSize * 80).toBeLessThanOrEqual(g.w - 38 * 2);
  });
});

describe('pngScale', () => {
  it('draws big families with more pixels, within the canvas limit', () => {
    const size = (width: number, height: number) => sheetGeometry('landscape', { width, height }, '', false);
    expect(pngScale(size(600, 400), 1)).toBe(2);
    expect(pngScale(size(1800, 700), 1)).toBeGreaterThan(2);
    const huge = size(20000, 5000);
    for (const paper of [1, Math.SQRT2]) {
      expect(huge.w * huge.h * (paper * pngScale(huge, paper)) ** 2).toBeLessThanOrEqual(16_777_217);
    }
  });
});
