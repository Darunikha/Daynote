import { memo } from 'react';
import { ImagePlus } from 'lucide-react';
import { INK, KRAFT, getFont } from './constants';
import { strokePath } from './model';
import { PaperSurface, TapeSurface, silhouette } from './surfaces';
import { StickerArt } from './stickers';
import { MONTH_NAMES, monthGrid } from '../utils/format';
import { mediaUrl } from '../services/uploadService';

/**
 * What a piece on the page looks like. Position and selection belong to
 * whoever renders it; this only ever fills the element's own w x h box.
 *
 * mode: 'edit' shows prompts for empty text and photos, 'preview' shows them
 * without being interactive (template thumbnails), 'view' leaves them out.
 */

/** Inner margins for text sitting on a piece of paper, as [vertical, horizontal]. */
const notePadding = (el) => {
  const v = el.variant || 'none';
  if (v === 'none') return [2, 4];
  if (v.startsWith('note:heart')) return [el.w * 0.24, el.w * 0.16];
  if (v.startsWith('note:')) return [el.w * 0.14, el.w * 0.12];
  if (v === 'label') return [10, 22];
  if (v === 'scallop') return [26, 28];
  return [20, 24];
};

export const textStyle = (el) => {
  const font = getFont(el.font);
  return {
    fontFamily: font.family,
    fontSize: el.size,
    lineHeight: font.line,
    color: el.color || INK,
    textAlign: el.align,
    fontWeight: el.bold ? 700 : 400,
    fontStyle: el.italic ? 'italic' : 'normal',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  };
};

function TextContent({ el, mode, editor }) {
  const [py, px] = notePadding(el);
  const hasPaper = el.variant && el.variant !== 'none';
  const empty = !el.text.trim();
  return (
    <>
      {hasPaper && <PaperSurface w={el.w} h={el.h} shape={el.variant} pattern={el.pattern} color={el.fill || '#FFF9F7'} seed={el.id} />}
      <div className="relative" data-measure style={{ padding: `${py}px ${px}px`, minHeight: el.minH || undefined }}>
        {editor || (
          <div style={{ ...textStyle(el), opacity: empty ? 0.45 : 1 }}>
            {empty ? (mode === 'view' ? '' : el.placeholder || 'Write something…') : el.text}
          </div>
        )}
      </div>
    </>
  );
}

function Photo({ el, mode, className = '', style }) {
  if (el.src) {
    return <img src={mediaUrl(el.src)} alt={el.caption || ''} draggable={false} loading="lazy" className={`block h-full w-full object-cover ${className}`} style={style} />;
  }
  if (mode === 'view') return null;
  return (
    <span
      className={`flex h-full w-full flex-col items-center justify-center gap-2 ${className}`}
      style={{ backgroundColor: '#EFE2DA', color: '#8A6675', ...style }}
    >
      <ImagePlus size={Math.min(34, el.w / 5)} strokeWidth={1.5} aria-hidden="true" />
      {mode === 'edit' && el.w > 110 && <span className="font-hand text-xl leading-none">Add a photo</span>}
    </span>
  );
}

const PRINT_SHADOW = '0 1px 2px rgba(92,64,51,.25), 0 8px 18px -6px rgba(92,64,51,.38)';

function ImageContent({ el, mode }) {
  if (!el.src && mode === 'view') return null;
  const { w, h } = el;
  const photo = (props) => <Photo el={el} mode={mode} {...props} />;

  switch (el.variant) {
    case 'polaroid': {
      const pad = Math.min(w, h) * 0.055;
      const foot = Math.max(pad * 2.6, 26);
      return (
        <div className="absolute inset-0" style={{ backgroundColor: '#FFFDFA', boxShadow: PRINT_SHADOW, padding: `${pad}px ${pad}px ${foot}px` }}>
          <div className="relative h-full w-full overflow-hidden" style={{ boxShadow: 'inset 0 0 6px rgba(62,48,44,.25)' }}>{photo()}</div>
          {el.caption && (
            <p className="absolute inset-x-2 bottom-0 flex items-center justify-center truncate text-center font-hand" style={{ height: foot, color: INK, fontSize: Math.min(foot * 0.62, w * 0.1, 30) }}>
              {el.caption}
            </p>
          )}
        </div>
      );
    }
    case 'print':
      return (
        <div className="absolute inset-0" style={{ backgroundColor: '#FFFDFA', boxShadow: PRINT_SHADOW, padding: Math.min(w, h) * 0.04 }}>
          {photo()}
        </div>
      );
    case 'taped': {
      const tw = Math.min(110, w * 0.42);
      return (
        <>
          <div className="absolute inset-0" style={{ boxShadow: PRINT_SHADOW }}>{photo()}</div>
          <div className="absolute" style={{ width: tw, height: 30, left: -tw * 0.3, top: -2, transform: 'rotate(-38deg)' }}>
            <TapeSurface w={tw} h={30} color={KRAFT} />
          </div>
          <div className="absolute" style={{ width: tw, height: 30, right: -tw * 0.3, bottom: -2, transform: 'rotate(-38deg)' }}>
            <TapeSurface w={tw} h={30} color={KRAFT} />
          </div>
        </>
      );
    }
    case 'torn':
      return (
        <div className="absolute inset-0" style={{ filter: 'drop-shadow(0 4px 7px rgba(92,64,51,.28))' }}>
          <div className="absolute inset-0" style={{ backgroundColor: '#FFFDF9', clipPath: `path("${silhouette('torn', w, h, el.id)}")` }}>
            <div className="h-full w-full" style={{ clipPath: `path("${silhouette('torn', w, h, `${el.id}i`, 6)}")` }}>{photo()}</div>
          </div>
        </div>
      );
    case 'stamp':
      return (
        <div className="absolute inset-0" style={{ filter: 'drop-shadow(0 3px 5px rgba(92,64,51,.28))' }}>
          <div className="absolute inset-0 p-[14px]" style={{ backgroundColor: '#FFFBF3', clipPath: `path("${silhouette('stamp', w, h, el.id)}")` }}>{photo()}</div>
        </div>
      );
    case 'heart':
    case 'circle': {
      // The photo sits in a cut-out of the shape, with a cream rim around it.
      const iw = w * 0.9;
      const ih = h * 0.9;
      return (
        <div className="absolute inset-0" style={{ filter: 'drop-shadow(0 3px 5px rgba(92,64,51,.28))' }}>
          <div className="absolute inset-0" style={{ backgroundColor: '#FFFDF9', clipPath: `path("${silhouette(el.variant, w, h, el.id)}")` }} />
          <div className="absolute" style={{ left: w * 0.05, top: h * 0.05, width: iw, height: ih, clipPath: `path("${silhouette(el.variant, iw, ih, `${el.id}i`)}")` }}>
            {photo()}
          </div>
        </div>
      );
    }
    case 'film': {
      // A strip of film: sprocket holes down both long sides, the photo between.
      const side = Math.max(12, Math.min(w, h) * 0.13);
      const holes = { backgroundImage: 'radial-gradient(circle, #F4EDE6 0 2.6px, transparent 3.2px)', backgroundSize: '100% 18px' };
      return (
        <div className="absolute inset-0" style={{ backgroundColor: '#2E2724', boxShadow: PRINT_SHADOW }}>
          <span className="absolute inset-y-0 left-0" style={{ width: side, ...holes }} />
          <span className="absolute inset-y-0 right-0" style={{ width: side, ...holes }} />
          <div className="absolute" style={{ left: side + 4, right: side + 4, top: 8, bottom: 8 }}>{photo()}</div>
        </div>
      );
    }
    case 'corners': {
      const c = Math.min(34, w / 5, h / 5);
      return (
        <>
          <div className="absolute inset-0" style={{ boxShadow: PRINT_SHADOW }}>{photo()}</div>
          {[[0, 0, 0], [1, 0, 90], [1, 1, 180], [0, 1, 270]].map(([right, bottom, turn]) => (
            <span
              key={turn}
              className="absolute"
              style={{
                width: c,
                height: c,
                [right ? 'right' : 'left']: -4,
                [bottom ? 'bottom' : 'top']: -4,
                transform: `rotate(${turn}deg)`,
                backgroundColor: '#C9A985',
                clipPath: 'polygon(0 0, 100% 0, 0 100%)',
              }}
            />
          ))}
        </>
      );
    }
    default:
      return <div className="absolute inset-0">{photo()}</div>;
  }
}

function ShapeContent({ el }) {
  const { w, h, variant } = el;
  const isLine = variant === 'line' || variant === 'arrow';
  const sw = isLine ? el.strokeWidth || 4 : el.strokeWidth ?? 0;
  const i = sw / 2;
  const common = { fill: el.fill || 'none', stroke: sw ? el.color : 'none', strokeWidth: sw, strokeLinejoin: 'round', strokeLinecap: 'round' };
  const poly = (points) => <polygon {...common} points={points.map(([x, y]) => `${x * (w - sw) + i},${y * (h - sw) + i}`).join(' ')} />;

  let body;
  if (variant === 'rect') body = <rect {...common} x={i} y={i} width={w - sw} height={h - sw} rx="3" />;
  else if (variant === 'arch') body = <path {...common} d={`M${i} ${h - i}V${w / 2}A${w / 2 - i} ${Math.min(w / 2, h) - i} 0 0 1 ${w - i} ${w / 2}V${h - i}Z`} />;
  else if (variant === 'heart')
    body = <path {...common} strokeWidth={sw / Math.max(w / 100, 0.1)} transform={`scale(${w / 100} ${h / 92})`} d="M50 88C22 66 4 48 6 27 8 6 36-2 50 22 64-2 92 6 94 27c2 21-16 39-44 61Z" />;
  else if (variant === 'star')
    body = poly(Array.from({ length: 10 }, (_, k) => {
      const r = k % 2 ? 0.21 : 0.5;
      const a = (Math.PI * k) / 5 - Math.PI / 2;
      return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)];
    }));
  else if (variant === 'triangle') body = poly([[0.5, 0], [1, 1], [0, 1]]);
  else if (isLine) {
    const y = h / 2;
    const head = Math.min(26, w / 3);
    body = <path {...common} fill="none" stroke={el.color} d={`M${i} ${y}H${w - i}${variant === 'arrow' ? `M${w - head} ${y - head * 0.55}L${w - i} ${y}L${w - head} ${y + head * 0.55}` : ''}`} />;
  } else body = <ellipse {...common} cx={w / 2} cy={h / 2} rx={w / 2 - i} ry={h / 2 - i} />;

  return <svg width={w} height={h} className="absolute inset-0 overflow-visible" aria-hidden="true">{body}</svg>;
}

function DrawingContent({ el }) {
  const highlighter = el.variant === 'highlighter';
  return (
    <svg width={el.w} height={el.h} className="absolute inset-0 overflow-visible" aria-hidden="true">
      <path
        d={strokePath(el.points, el.w / 1000, el.h / 1000)}
        fill="none"
        stroke={el.color}
        strokeWidth={el.strokeWidth}
        strokeLinecap={highlighter ? 'butt' : 'round'}
        strokeLinejoin="round"
        opacity={highlighter ? 0.42 : 1}
        style={{ mixBlendMode: highlighter ? 'multiply' : undefined }}
      />
    </svg>
  );
}

function CalendarContent({ el }) {
  const [year, month] = el.month.split('-').map(Number);
  const weeks = monthGrid(year, month - 1);
  const unit = Math.min(el.w / 250, el.h / 270);
  return (
    <>
      <PaperSurface w={el.w} h={el.h} shape="torn" color={el.fill || '#FFF9F7'} seed={el.id} />
      <div className="relative flex h-full flex-col" style={{ padding: `${20 * unit}px ${20 * unit}px ${18 * unit}px`, color: el.color, fontFamily: getFont('elegant').family }}>
        <p className="text-center" style={{ fontSize: 23 * unit, lineHeight: 1.2, fontWeight: 600, paddingBottom: 6 * unit }}>
          {MONTH_NAMES[month - 1]} {year}
        </p>
        <div className="grid flex-1 grid-cols-7 text-center" style={{ fontSize: 15.5 * unit, lineHeight: 1, fontWeight: 600, alignItems: 'center' }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i} style={{ opacity: 0.6 }}>{d}</span>
          ))}
          {weeks.flat().map((date, i) => (
            <span key={`d${i}`}>{date ? date.getDate() : ''}</span>
          ))}
        </div>
      </div>
    </>
  );
}

const TRACKER_SHAPES = {
  stars: 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9 5.7 21.4 7 14.3l-5.2-5 7.1-.9Z',
  hearts: 'M12 21.5C5 16 1.2 12 1.8 7 2.4 2.2 9 .8 12 6c3-5.2 9.6-3.8 10.2 1 .6 5-3.2 9-10.2 14.5Z',
};

function TrackerContent({ el }) {
  const { w, h, value } = el;
  if (el.variant === 'progress') {
    return (
      <div className="absolute inset-0 flex items-center" style={{ gap: 10 }}>
        <div className="relative h-full flex-1 overflow-hidden" style={{ border: `2px solid ${el.color}`, borderRadius: h }}>
          <div style={{ width: `${value}%`, height: '100%', backgroundColor: el.color, opacity: 0.55 }} />
        </div>
        <span className="font-hand" style={{ fontSize: h * 1.05, lineHeight: 1, color: INK }}>{Math.round(value)}%</span>
      </div>
    );
  }
  const filled = Math.round(value / 20);
  return (
    <svg width={w} height={h} viewBox="0 0 132 24" className="absolute inset-0" role="img" aria-label={`${filled} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={TRACKER_SHAPES[el.variant] || TRACKER_SHAPES.stars} transform={`translate(${i * 27} 0)`} fill={i < filled ? el.color : 'none'} stroke={el.color} strokeWidth="1.5" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

export const ElementContent = memo(function ElementContent({ el, mode, editor }) {
  switch (el.type) {
    case 'text':
      return <TextContent el={el} mode={mode} editor={editor} />;
    case 'image':
      return <ImageContent el={el} mode={mode} />;
    case 'sticker':
      return (
        <div className="absolute inset-0" style={{ filter: 'drop-shadow(0 1px 1.5px rgba(92,64,51,.22))' }}>
          <StickerArt value={el.variant} color={el.color} src={el.src} />
        </div>
      );
    case 'tape':
      return <TapeSurface w={el.w} h={el.h} pattern={el.pattern} color={el.color} />;
    case 'paper':
      return <PaperSurface w={el.w} h={el.h} shape={el.variant} pattern={el.pattern} color={el.color} seed={el.id} />;
    case 'shape':
      return <ShapeContent el={el} />;
    case 'drawing':
      return <DrawingContent el={el} />;
    case 'calendar':
      return <CalendarContent el={el} />;
    case 'tracker':
      return <TrackerContent el={el} />;
    default:
      return null;
  }
});

export const boxStyle = (el) => ({
  left: el.x,
  top: el.y,
  width: el.w,
  height: el.h,
  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
});
