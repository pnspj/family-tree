// The app's logo, built from the favicon's drawing (app/public/favicon.svg): a parent card joined
// to two child cards.

const ORANGE = '#e07a2f';
const BLUE = '#3f7fd8';
const PINK = '#d8486b';
const LINE = '#8a817a';

/** The favicon drawing (decorative; the name is given next to it). */
export function LogoIcon(props: { class?: string }) {
  return (
    <svg class={props.class} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M24 15v9M12 24h24M12 24v9M36 24v9" fill="none" stroke={LINE} stroke-width="3" />
      <rect x="15" y="3" width="18" height="12" rx="4" fill={ORANGE} />
      <rect x="3" y="33" width="18" height="12" rx="4" fill={BLUE} />
      <rect x="27" y="33" width="18" height="12" rx="4" fill={PINK} />
    </svg>
  );
}

/** Small logo for tight places: the icon and the name (the name hides on phones). */
export function LogoMark() {
  return (
    <span class="logo-mark">
      <LogoIcon />
      <span class="logo-mark-name">かけいず</span>
    </span>
  );
}

// Large logo: the four letters on the favicon's cards, each hanging from one shared line.
const CARD_W = 40;
const CARD_H = 44;
const GAP = 10;
const DROP = 16; // from the top of the drawing down to the cards
const BAR = DROP / 2;
const LETTERS = [
  ['か', ORANGE],
  ['け', BLUE],
  ['い', PINK],
  ['ず', ORANGE],
] as const;
const WIDTH = LETTERS.length * CARD_W + (LETTERS.length - 1) * GAP;
const centers = LETTERS.map((_, i) => i * (CARD_W + GAP) + CARD_W / 2);
const LINES = [
  `M${WIDTH / 2} 0V${BAR}`,
  `M${centers[0]} ${BAR}H${centers[centers.length - 1]}`,
  ...centers.map((x) => `M${x} ${BAR}V${DROP}`),
].join('');

/** Large logo for headings (start, consent and about screens). */
export function LogoCards() {
  return (
    <svg class="logo-cards" viewBox={`-2 -1.5 ${WIDTH + 4} ${DROP + CARD_H + 3}`} role="img" aria-label="かけいず">
      <path d={LINES} fill="none" stroke={LINE} stroke-width="3" stroke-linecap="round" />
      {LETTERS.map(([ch, color], i) => (
        <g key={ch}>
          <rect x={i * (CARD_W + GAP)} y={DROP} width={CARD_W} height={CARD_H} rx="8" fill={color} />
          <text x={centers[i]} y={DROP + CARD_H / 2} text-anchor="middle" dominant-baseline="central">
            {ch}
          </text>
        </g>
      ))}
    </svg>
  );
}
