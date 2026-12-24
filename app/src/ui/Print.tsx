// Print sheet (one page, optional fill-in worksheet) and SVG / PNG export.
// The whole sheet (margins, title, tree, date) is one SVG. The preview, the printed page and the
// exported images all use it, so they always look the same.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { FamilyFile } from '../core/types';
import type { ViewPrefs } from '../prefs';
import { downloadBlob } from '../storage';
import { textUnits } from './display';
import { Modal } from './Modal';
import { TreeContent, useTreeModel } from './TreeDrawing';

type Paper = 'A4' | 'A3';
type Orientation = 'landscape' | 'portrait';

interface PrintOptions {
  title: string;
  paper: Paper;
  orientation: Orientation;
  blankNames: boolean;
  blankKinship: boolean;
  showDate: boolean;
}

/** Long and short side of an A4 sheet in CSS px (96 dpi). A3 is the same drawing, enlarged. */
const SHEET: [number, number] = [1123, 794];
const PAPER_SCALE: Record<Paper, number> = { A4: 1, A3: Math.SQRT2 };
const MARGIN = 38; // about 10 mm, so printers can print everything
const TITLE_SIZE = 24;
const TITLE_BAND = 44;
const DATE_BAND = 28;
const TREE_PAD = 24;

export interface SheetGeometry {
  w: number;
  h: number;
  titleSize: number;
  /** Scale and offset that center the tree in the space between title and date. */
  tree: { x: number; y: number; scale: number };
}

/** Places title, tree and date on the sheet without overlaps. */
export function sheetGeometry(
  orientation: Orientation,
  layout: { width: number; height: number },
  title: string,
  showDate: boolean,
): SheetGeometry {
  const [w, h] = orientation === 'landscape' ? SHEET : [SHEET[1], SHEET[0]];
  const top = MARGIN + (title ? TITLE_BAND : 0);
  const boxW = w - MARGIN * 2;
  const boxH = h - MARGIN - (showDate ? DATE_BAND : 0) - top;
  const scale = Math.min(boxW / (layout.width + TREE_PAD * 2), boxH / (layout.height + TREE_PAD * 2));
  return {
    w,
    h,
    titleSize: Math.min(TITLE_SIZE, boxW / Math.max(1, textUnits(title))),
    tree: {
      x: MARGIN + (boxW - layout.width * scale) / 2,
      y: top + (boxH - layout.height * scale) / 2,
      scale,
    },
  };
}

function defaultTitle(file: FamilyFile) {
  const ego = file.persons.find((p) => p.id === file.settings.egoId);
  const fam = ego?.familyName || ego?.familyNameKana;
  return fam ? `${fam}家の家系図` : '家系図';
}

const todayText = () => {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};

export function PrintDialog({ file, prefs, onClose }: { file: FamilyFile; prefs: ViewPrefs; onClose: () => void }) {
  const [o, setO] = useState<PrintOptions>({
    title: defaultTitle(file),
    paper: 'A4',
    orientation: 'landscape',
    blankNames: false,
    blankKinship: false,
    showDate: true,
  });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);
  const model = useTreeModel(file, prefs);
  const { layout } = model;
  const ego = file.settings.egoId;
  const sheet = sheetGeometry(o.orientation, layout, o.title, o.showDate);
  const paperScale = PAPER_SCALE[o.paper];
  const set = <K extends keyof PrintOptions>(k: K, v: PrintOptions[K]) => setO((x) => ({ ...x, [k]: v }));
  const fileBase = (o.title || '家系図').replace(/[\\/:*?"<>|]/g, '_');

  // While this dialog is open, printing the page prints just the sheet (see print.css).
  useLayoutEffect(() => {
    document.body.classList.add('printing');
    return () => document.body.classList.remove('printing');
  }, []);
  // The page size can only be set through CSS. The sheet has its own margins, so the page has none;
  // this also keeps browsers from adding their own header and footer.
  useLayoutEffect(() => {
    const style = document.createElement('style');
    style.textContent = `@page { size: ${o.paper} ${o.orientation}; margin: 0; }`;
    document.head.appendChild(style);
    return () => style.remove();
  }, [o.paper, o.orientation]);

  const exportImage = async (kind: 'svg' | 'png') => {
    setBusy(kind);
    setError('');
    try {
      const svgText = standaloneSvg(svgRef.current!);
      if (kind === 'svg') downloadBlob(new Blob([svgText], { type: 'image/svg+xml' }), `${fileBase}.svg`);
      else downloadBlob(await svgToPng(svgText, pngScale(sheet, paperScale)), `${fileBase}.png`);
    } catch (e) {
      setError(`画像を作れませんでした：${(e as Error).message}`);
    } finally {
      setBusy('');
    }
  };
  return (
    <Modal title="印刷・画像で保存" onClose={onClose} wide>
      <div class="print-options">
        <label>
          <span>タイトル</span>
          <input type="text" value={o.title} onInput={(e) => set('title', (e.target as HTMLInputElement).value)} />
        </label>
        <div class="row">
          <label>
            <span>用紙</span>
            <select value={o.paper} onChange={(e) => set('paper', (e.target as HTMLSelectElement).value as Paper)}>
              <option value="A4">A4</option>
              <option value="A3">A3</option>
            </select>
          </label>
          <label>
            <span>向き</span>
            <select value={o.orientation} onChange={(e) => set('orientation', (e.target as HTMLSelectElement).value as Orientation)}>
              <option value="landscape">横</option>
              <option value="portrait">縦</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend>書きこみプリント（クイズ用）</legend>
          <label class="check">
            <input type="checkbox" checked={o.blankNames} onChange={() => set('blankNames', !o.blankNames)} />
            名前を空欄にする
          </label>
          <label class="check">
            <input type="checkbox" checked={o.blankKinship} onChange={() => set('blankKinship', !o.blankKinship)} />
            続柄を空欄にする
          </label>
          <p class="hint">起点の人（{prefs.script === 'kana' ? 'じぶん' : '本人'}）はそのまま表示されます。</p>
        </fieldset>
        <label class="check">
          <input type="checkbox" checked={o.showDate} onChange={() => set('showDate', !o.showDate)} />
          作成日を入れる
        </label>
        <p class="hint">文字（かんじ・ふりがな・ひらがな）や表示項目は、いまの画面の設定が使われます。</p>
      </div>

      <div class="print-sheet">
        <svg
          ref={svgRef}
          class={`tree-static script-${prefs.script}`}
          viewBox={`0 0 ${sheet.w} ${sheet.h}`}
          width={Math.round(sheet.w * paperScale)}
          height={Math.round(sheet.h * paperScale)}
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width={sheet.w} height={sheet.h} fill="#fff" />
          {o.title && (
            <text x={sheet.w / 2} y={MARGIN + TITLE_SIZE} text-anchor="middle" font-size={sheet.titleSize} font-weight="700" fill="#2b2724">
              {o.title}
            </text>
          )}
          <g transform={`translate(${sheet.tree.x} ${sheet.tree.y}) scale(${sheet.tree.scale})`}>
            <TreeContent
              file={file}
              prefs={prefs}
              model={model}
              blanks
              hidden={(id) => ({ name: o.blankNames && id !== ego, kinship: o.blankKinship && id !== ego })}
            />
          </g>
          {o.showDate && (
            <text x={sheet.w - MARGIN} y={sheet.h - MARGIN} text-anchor="end" font-size="14" fill="#6f6760">
              作成日：{todayText()}
            </text>
          )}
        </svg>
      </div>

      {error && <p class="error">{error}</p>}
      <div class="form-actions">
        <button type="button" onClick={() => exportImage('svg')} disabled={!!busy}>
          SVGで保存
        </button>
        <button type="button" onClick={() => exportImage('png')} disabled={!!busy}>
          {busy === 'png' ? '作成中…' : 'PNGで保存'}
        </button>
        <button type="button" class="primary" onClick={() => window.print()}>
          印刷する
        </button>
      </div>
    </Modal>
  );
}

/** All same-origin CSS rules, so the exported SVG looks the same outside the app. */
function collectCss(): string {
  const out: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) out.push(rule.cssText);
    } catch {
      // cross-origin sheet: skip
    }
  }
  return out.join('\n');
}

/**
 * A <style> element for an SVG (XML) document. The CSS goes into CDATA: minified CSS contains
 * characters such as `<` (e.g. `@media (width<=520px)`) that would otherwise break the XML.
 */
export const xmlStyle = (css: string) => `<style><![CDATA[${css.replaceAll(']]>', ']]]]><![CDATA[>')}]]></style>`;

/** Self-contained SVG document: the sheet with the app's styles embedded. */
function standaloneSvg(svg: SVGSVGElement): string {
  const body = new XMLSerializer().serializeToString(svg);
  const open = body.indexOf('>') + 1; // right after the opening <svg ...> tag
  return `<?xml version="1.0" encoding="UTF-8"?>\n${body.slice(0, open)}${xmlStyle(collectCss())}${body.slice(open)}`;
}

/** iOS Safari can't make a canvas with more pixels than this. */
const MAX_CANVAS_PIXELS = 16_777_216;

/**
 * PNG pixels per SVG px: 2x for crisp text, more for a big family whose cards are drawn small on
 * the sheet, so that names stay readable when zooming in.
 */
export function pngScale({ w, h, tree }: SheetGeometry, paperScale: number): number {
  const wanted = Math.max(2, 2 / (tree.scale * paperScale));
  return Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (w * h)) / paperScale);
}

/** Rasterizes the SVG. */
function svgToPng(svgText: string, scale: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(img.width * scale);
      canvas.height = Math.floor(img.height * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNGに変換できませんでした'))), 'image/png');
    };
    img.onerror = () => reject(new Error('SVGを読み込めませんでした'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  });
}
