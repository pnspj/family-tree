// Interactive (pan / zoom / tap) tree view.
import { useEffect, useRef } from 'preact/hooks';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from 'd3-zoom';
import type { FamilyFile } from '../core/types';
import type { ViewPrefs } from '../prefs';
import { NAV_KEYS, neighborCard, type NavKey } from './cardNav';
import { TreeContent, useTreeModel, type CardHidden } from './TreeDrawing';

interface Props {
  file: FamilyFile;
  prefs: ViewPrefs;
  hidden?: (id: string) => CardHidden;
  cardClass?: (id: string) => string;
  onCardClick: (id: string) => void;
  /** A new object re-fits the view. `whole`: always show everything; otherwise focus the ego when too small. */
  fitRequest: { whole: boolean };
  /** A new object moves keyboard focus to that person's card (panning it into view). */
  focusRequest?: { id: string } | null;
}

export const PAD = 40;
export const MIN_READABLE_SCALE = 0.42;

export function TreeView({ file, prefs, hidden, cardClass, onCardClick, fitRequest, focusRequest }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const model = useTreeModel(file, prefs);
  const { layout, opt } = model;
  /** Whether the view was moved (by the user or to show a focused card) since it was last fitted. */
  const moved = useRef(false);

  useEffect(() => {
    const svg = svgRef.current!;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .clickDistance(6)
      .on('zoom', (e) => {
        if (e.sourceEvent) moved.current = true;
        gRef.current?.setAttribute('transform', e.transform.toString());
      });
    select(svg).call(z).on('dblclick.zoom', null);
    zoomRef.current = z;
  }, []);

  const fitView = () => {
    const svg = svgRef.current; // null when a resize is reported while the screen is closing
    const z = zoomRef.current;
    if (!svg || !z || !layout.width) return;
    const { width, height } = svg.getBoundingClientRect();
    const k = Math.min(width / (layout.width + PAD * 2), height / (layout.height + PAD * 2), 1.2);
    const egoCard = layout.cards.find((c) => c.id === file.settings.egoId);
    let t = zoomIdentity.translate((width - layout.width * k) / 2, (height - layout.height * k) / 2).scale(k);
    if (!fitRequest.whole && k < MIN_READABLE_SCALE && egoCard) {
      // Too small to read (phones): center the ego at a readable scale instead.
      const kk = 0.85;
      t = zoomIdentity.translate(width / 2 - (egoCard.x + opt.cardW / 2) * kk, height / 2 - (egoCard.y + opt.cardH / 2) * kk).scale(kk);
    }
    select(svg).call(z.transform, t);
    moved.current = false;
  };
  useEffect(fitView, [fitRequest]);

  // Fit again when the space changes (quiz bar, screen rotation), unless the view was moved.
  const fitRef = useRef(fitView);
  fitRef.current = fitView;
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (!moved.current) fitRef.current();
    });
    observer.observe(svgRef.current!);
    return () => observer.disconnect();
  }, []);

  /** Focuses a person's card and pans it into view when it is (partly) off screen. */
  const focusCard = (id: string) => {
    const svg = svgRef.current!;
    const z = zoomRef.current;
    const card = svg.querySelector<HTMLElement>(`[data-person-id="${CSS.escape(id)}"]`);
    if (!card || !z) return;
    card.focus({ preventScroll: true });
    // Pan (keeping the zoom level) when the card is not fully visible.
    const view = svg.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    const margin = 16;
    if (r.left < view.left + margin || r.right > view.right - margin || r.top < view.top + margin || r.bottom > view.bottom - margin) {
      const dx = view.left + view.width / 2 - (r.left + r.width / 2);
      const dy = view.top + view.height / 2 - (r.top + r.height / 2);
      const t = zoomTransform(svg);
      moved.current = true;
      select(svg).call(z.transform, zoomIdentity.translate(t.x + dx, t.y + dy).scale(t.k));
    }
  };

  useEffect(() => {
    if (focusRequest) focusCard(focusRequest.id);
  }, [focusRequest]);

  // Arrow keys / Home / End move between cards as they are laid out (computed from the
  // current layout on each key press, so it follows additions and deletions).
  const onKeyDown = (e: KeyboardEvent) => {
    if (!NAV_KEYS.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const id = (e.target as Element).closest?.('[data-person-id]')?.getAttribute('data-person-id');
    if (!id) return;
    e.preventDefault();
    const next = neighborCard(layout.cards, id, e.key as NavKey);
    if (next) focusCard(next);
  };

  return (
    <svg
      ref={svgRef}
      class={`tree script-${prefs.script}`}
      role="group"
      aria-label="家系図（矢印キーでカードを移動）"
      onKeyDown={onKeyDown}
    >
      <g ref={gRef}>
        <TreeContent file={file} prefs={prefs} model={model} hidden={hidden} cardClass={cardClass} onCardClick={onCardClick} />
      </g>
    </svg>
  );
}
