import { memo } from 'react';
import { DesignAccent } from '../components/StickyNote';
import { getNoteBackgroundStyle, getNoteShapeStyle, noteOverflowsBox } from '../utils/stickyNotes';

/**
 * Paper, drawn in CSS: a silhouette (clip-path) filled with a pattern and a
 * fine fibre texture. Used by paper scraps, tape, notes and photo frames.
 */

/** Repeatable pseudo-random numbers, so a torn edge looks the same every time it is drawn. */
const seeded = (seed) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
};

const f = (n) => Math.round(n * 10) / 10;

/** Walks the four edges, letting `offset(i)` push each point inwards. */
const edgePath = (w, h, step, offset) => {
  const pts = [];
  let i = 0;
  const walk = (len, place) => {
    const n = Math.max(2, Math.round(len / step));
    for (let k = 0; k < n; k += 1, i += 1) pts.push(place((k / n) * len, offset(i)));
  };
  walk(w, (t, o) => [t, o]);
  walk(h, (t, o) => [w - o, t]);
  walk(w, (t, o) => [w - t, h - o]);
  walk(h, (t, o) => [o, h - t]);
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
};

/** A torn edge: slow wander plus fine tearing. `inset` pulls a second layer in to show the white core. */
export const tornPath = (w, h, seed, inset = 0) => {
  const rand = seeded(seed);
  let drift = 3;
  return edgePath(w, h, 7, () => {
    drift = Math.min(7, Math.max(1.5, drift + (rand() - 0.5) * 3));
    return drift + rand() * 2.4 + inset * (0.6 + rand() * 0.8);
  });
};

const bitePath = (w, h, size, sweep) => {
  const nx = Math.max(3, Math.round(w / size));
  const ny = Math.max(3, Math.round(h / size));
  const dx = w / nx;
  const dy = h / ny;
  const rx = f(dx * (sweep ? 0.5 : 0.32));
  const ry = f(dy * (sweep ? 0.5 : 0.32));
  const inset = sweep ? Math.min(dx, dy) / 2 : 0;
  // Scallops bulge out from an inset box; a stamp has small bites taken out of a straight one.
  if (sweep) {
    const iw = w - inset * 2;
    const ih = h - inset * 2;
    const sx = iw / nx;
    const sy = ih / ny;
    let d = `M${f(inset)} ${f(inset)}`;
    for (let k = 0; k < nx; k += 1) d += `a${f(sx / 2)} ${f(inset)} 0 0 1 ${f(sx)} 0`;
    for (let k = 0; k < ny; k += 1) d += `a${f(inset)} ${f(sy / 2)} 0 0 1 0 ${f(sy)}`;
    for (let k = 0; k < nx; k += 1) d += `a${f(sx / 2)} ${f(inset)} 0 0 1 ${f(-sx)} 0`;
    for (let k = 0; k < ny; k += 1) d += `a${f(inset)} ${f(sy / 2)} 0 0 1 0 ${f(-sy)}`;
    return `${d}Z`;
  }
  const gx = (dx - rx * 2) / 2;
  const gy = (dy - ry * 2) / 2;
  let d = 'M0 0';
  for (let k = 0; k < nx; k += 1) d += `h${f(gx)}a${rx} ${rx} 0 0 0 ${f(rx * 2)} 0h${f(gx)}`;
  for (let k = 0; k < ny; k += 1) d += `v${f(gy)}a${ry} ${ry} 0 0 0 0 ${f(ry * 2)}v${f(gy)}`;
  for (let k = 0; k < nx; k += 1) d += `h${f(-gx)}a${rx} ${rx} 0 0 0 ${f(-rx * 2)} 0h${f(-gx)}`;
  for (let k = 0; k < ny; k += 1) d += `v${f(-gy)}a${ry} ${ry} 0 0 0 0 ${f(-ry * 2)}v${f(-gy)}`;
  return `${d}Z`;
};

export const silhouette = (shape, w, h, seed, inset = 0) => {
  switch (shape) {
    case 'torn':
      return tornPath(w, h, seed, inset);
    case 'scallop':
      return bitePath(w, h, 26, true);
    case 'stamp':
      return bitePath(w, h, 15, false);
    case 'label': {
      const c = Math.min(16, w / 5, h / 3);
      return `M${c} 0H${f(w - c)}a${c} ${c} 0 0 0 ${c} ${c}V${f(h - c)}a${c} ${c} 0 0 0 ${-c} ${c}H${c}a${c} ${c} 0 0 0 ${-c} ${-c}V${c}a${c} ${c} 0 0 0 ${c} ${-c}Z`;
    }
    case 'tag': {
      const c = Math.min(w * 0.28, h * 0.3);
      const r = Math.min(7, w / 16);
      return `M${f(c)} 0H${f(w - c)}L${f(w)} ${f(c)}V${f(h)}H0V${f(c)}ZM${f(w / 2 - r)} ${f(c * 0.7)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
    }
    case 'round': {
      const r = Math.min(w, h) / 2;
      return `M${f(r)} 0H${f(w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)}H${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0Z`;
    }
    case 'heart': {
      // A heart drawn in unit coordinates, then stretched to the box.
      const p = (x, y) => `${f(x * w)} ${f(y * h)}`;
      return `M${p(0.5, 0.92)}C${p(0.18, 0.68)} ${p(0.02, 0.5)} ${p(0.02, 0.3)}C${p(0.02, 0.14)} ${p(0.14, 0.04)} ${p(0.28, 0.04)}C${p(0.38, 0.04)} ${p(0.46, 0.1)} ${p(0.5, 0.2)}C${p(0.54, 0.1)} ${p(0.62, 0.04)} ${p(0.72, 0.04)}C${p(0.86, 0.04)} ${p(0.98, 0.14)} ${p(0.98, 0.3)}C${p(0.98, 0.5)} ${p(0.82, 0.68)} ${p(0.5, 0.92)}Z`;
    }
    case 'circle':
      return `M0 ${f(h / 2)}a${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(w)} 0a${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(-w)} 0Z`;
    case 'zigzag': {
      // Washi tape: clean long edges, pinked ends.
      const n = Math.max(3, Math.round(h / 7));
      const t = h / n;
      let d = `M4 0H${f(w - 4)}`;
      for (let k = 0; k < n; k += 1) d += `L${f(w)} ${f(t * (k + 0.5))}L${f(w - 4)} ${f(t * (k + 1))}`;
      d += 'H4';
      for (let k = n - 1; k >= 0; k -= 1) d += `L0 ${f(t * (k + 0.5))}L4 ${f(t * k)}`;
      return `${d}Z`;
    }
    default:
      return `M0 0H${f(w)}V${f(h)}H0Z`;
  }
};

const svgTile = (size, body) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${body}</svg>`
  )}")`;

/** Fine paper fibre, tiled. Rendered once by the browser, then reused. */
export const PAPER_GRAIN = svgTile(
  260,
  // Two layers: a fine tooth, and long faint fibres running across it.
  '<filter id="a" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .24  0 0 0 .55 -.2"/></filter>' +
    '<filter id="b" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".05 .16" numOctaves="3" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .36  0 0 0 0 .28  0 0 0 .32 -.13"/></filter>' +
    '<rect width="260" height="260" filter="url(#a)"/><rect width="260" height="260" filter="url(#b)"/>'
);

const tint = (hex, alpha) => {
  const full = hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex.slice(0, 7);
  return `${full}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;
};

/** Pattern fills. Woven and dotted ones print the colour onto cream; the rest fill with it. */
export const PATTERNS = [
  { value: 'plain', label: 'Plain' },
  { value: 'gingham', label: 'Gingham' },
  { value: 'stripe', label: 'Stripes' },
  { value: 'dot', label: 'Dots' },
  { value: 'lined', label: 'Lined' },
  { value: 'grid', label: 'Grid' },
  { value: 'floral', label: 'Floral' },
  { value: 'chevron', label: 'Chevron' },
  { value: 'checker', label: 'Checks' },
  { value: 'diagonal', label: 'Diagonal' },
  { value: 'stars', label: 'Stars' },
];

export const patternStyle = (pattern, color = '#F1E4D3') => {
  const line = 'rgba(107,75,90,0.16)';
  switch (pattern) {
    case 'gingham':
      return {
        backgroundColor: '#FFFAF5',
        backgroundImage: `linear-gradient(90deg, ${tint(color, 0.45)} 50%, transparent 50%), linear-gradient(${tint(color, 0.45)} 50%, transparent 50%)`,
        backgroundSize: '24px 24px',
      };
    case 'stripe':
      return {
        backgroundColor: '#FFFAF5',
        backgroundImage: `repeating-linear-gradient(90deg, ${tint(color, 0.7)} 0 9px, transparent 9px 18px)`,
      };
    case 'dot':
      return {
        backgroundColor: color,
        backgroundImage: 'radial-gradient(rgba(255,253,250,0.85) 3px, transparent 3.6px)',
        backgroundSize: '18px 18px',
      };
    case 'lined':
      return {
        backgroundColor: color,
        backgroundImage: `linear-gradient(transparent 27px, ${line} 27px)`,
        backgroundSize: '100% 28px',
      };
    case 'grid':
      return {
        backgroundColor: color,
        backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
        backgroundSize: '18px 18px',
      };
    case 'floral':
      return {
        backgroundColor: '#FFFAF5',
        backgroundImage: svgTile(
          44,
          [[11, 12], [33, 34]]
            .map(
              ([x, y]) =>
                `<g transform="translate(${x} ${y})"><g fill="${color}">${[0, 72, 144, 216, 288]
                  .map((a) => `<ellipse cy="-4" rx="2.6" ry="3.8" transform="rotate(${a})"/>`)
                  .join('')}</g><circle r="1.8" fill="#F4DDB0"/><path d="M7 6q5 0 6 5" fill="none" stroke="#8A9A7B"/></g>`
            )
            .join('')
        ),
      };
    case 'chevron':
      return {
        backgroundColor: '#FFFAF5',
        backgroundImage: svgTile(20, `<path d="M1 13L10 4L19 13" fill="none" stroke="${color}" stroke-width="3.2" stroke-linejoin="round"/>`),
      };
    case 'checker':
      return {
        backgroundColor: '#FFFAF5',
        backgroundImage: `conic-gradient(${tint(color, 0.5)} 25%, transparent 0 50%, ${tint(color, 0.5)} 0 75%, transparent 0)`,
        backgroundSize: '22px 22px',
      };
    case 'diagonal':
      return {
        backgroundColor: color,
        backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,253,250,0.6) 0 6px, transparent 6px 14px)',
      };
    case 'stars':
      return {
        backgroundColor: '#FFFAF5',
        backgroundImage: svgTile(
          30,
          `<path d="M15 5L17.6 12.2L25.2 12.4L19.2 17L21.4 24.4L15 20L8.6 24.4L10.8 17L4.8 12.4L12.4 12.2Z" fill="${color}"/>`
        ),
      };
    default:
      return { backgroundColor: color };
  }
};

const Fibre = ({ opacity = 0.55 }) => (
  <span className="absolute inset-0" style={{ backgroundImage: PAPER_GRAIN, opacity, mixBlendMode: 'multiply' }} />
);

/** One piece of paper, filling a w x h box. */
export const PaperSurface = memo(function PaperSurface({ w, h, shape = 'straight', pattern = 'plain', color, seed = 'paper' }) {
  // The app's illustrated sticky notes are drawn at 172 x 152 and stretched to fit.
  if (shape.startsWith('note:')) {
    const design = shape.slice(5);
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0"
        style={{ width: 172, height: 152, transformOrigin: '0 0', transform: `scale(${w / 172}, ${h / 152})`, filter: 'drop-shadow(0 2px 3px rgba(92,64,51,.25))' }}
      >
        <span
          className={`relative block h-full w-full ${noteOverflowsBox(design) ? '' : 'overflow-hidden'}`}
          style={{ ...getNoteBackgroundStyle(design), ...getNoteShapeStyle(design) }}
        >
          <DesignAccent design={design} />
        </span>
      </span>
    );
  }

  const torn = shape === 'torn';
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ filter: 'drop-shadow(0 1px 1px rgba(92,64,51,.22)) drop-shadow(0 4px 7px rgba(92,64,51,.16))' }}
    >
      {/* The pale core that shows where paper has been ripped. */}
      {torn && (
        <span className="absolute inset-0" style={{ backgroundColor: '#FFFDF9', clipPath: `path("${silhouette('torn', w, h, seed)}")` }} />
      )}
      <span
        className="absolute inset-0"
        style={{ ...patternStyle(pattern, color), clipPath: `path(evenodd, "${silhouette(shape, w, h, seed, torn ? 2.6 : 0)}")` }}
      >
        <Fibre />
      </span>
    </span>
  );
});

/** Washi or masking tape: slightly see-through, with pinked ends. */
export const TapeSurface = memo(function TapeSurface({ w, h, pattern = 'plain', color }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ filter: 'drop-shadow(0 1px 2px rgba(92,64,51,.28))' }}>
      <span
        className="absolute inset-0"
        style={{ ...patternStyle(pattern, color), opacity: 0.86, clipPath: `path("${silhouette('zigzag', w, h, '')}")` }}
      >
        <Fibre opacity={0.7} />
        <span className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.28), transparent 30%, transparent 75%, rgba(92,64,51,.1))' }} />
      </span>
    </span>
  );
});
