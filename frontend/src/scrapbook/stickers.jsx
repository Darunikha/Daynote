import { DECORATIONS } from '../utils/decorations';
import { MOODS } from '../utils/moods';
import { mediaUrl } from '../services/uploadService';
import { BRANDY, FLAMINGO, INK, OLIVE, PLUM, ROSE } from './constants';

/**
 * Every sticker that can go on a page: the app's existing charms and mood
 * illustrations, plus a set of ink doodles and pressed-paper pieces drawn for
 * the scrapbook. `tint` marks the ones whose colour can be changed.
 */

const Svg = ({ box, children, ...rest }) => (
  <svg viewBox={box} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="h-full w-full overflow-visible" {...rest}>
    {children}
  </svg>
);

// --- Ink doodles -----------------------------------------------------------

const HeartLine = ({ color }) => (
  <Svg box="0 0 60 56" stroke={color} strokeWidth="2.6">
    <path d="M30 51C17 41 5 31 6 18 7 8 19 4 26 12c2 2 3 5 4 8 1-7 7-14 15-13 9 1 12 11 8 20-4 9-13 16-24 25" />
  </Svg>
);
const Hearts = ({ color }) => (
  <Svg box="0 0 80 60">
    <path d="M28 50C16 41 6 32 8 21c2-8 12-10 17-3l3 6c1-6 7-12 14-10 8 2 9 12 4 19-4 7-11 12-18 17Z" fill={color} />
    <path d="M62 28c-7-5-12-10-11-15 1-5 7-6 10-2l1 3c1-4 5-6 9-5 4 2 4 7 2 10-3 4-7 6-11 9Z" fill={color} opacity=".6" />
    <path d="M15 22c1-3 3-4 5-4" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
  </Svg>
);
const Sparkle = ({ color }) => (
  <Svg box="0 0 40 50" stroke={color} strokeWidth="2.2">
    <path d="M20 4c1 13 4 19 14 21-10 2-13 8-14 21-1-13-4-19-14-21 10-2 13-8 14-21Z" />
  </Svg>
);
const Sparkles = ({ color }) => (
  <Svg box="0 0 80 60" fill={color}>
    <path d="M28 6c1 15 5 21 17 23-12 2-16 8-17 24-1-16-5-22-17-24C23 27 27 21 28 6Z" />
    <path d="M60 4c.5 7 3 10 8 11-5 1-7.5 4-8 11-.5-7-3-10-8-11 5-1 7.5-4 8-11ZM64 36c.4 5 2 7 6 8-4 1-5.6 3-6 8-.4-5-2-7-6-8 4-1 5.6-3 6-8Z" opacity=".75" />
  </Svg>
);
const StarLine = ({ color }) => (
  <Svg box="0 0 60 58" stroke={color} strokeWidth="2.6">
    <path d="M30 5c3 7 5 11 7 15l17 2c-5 5-9 8-13 12l4 18c-6-3-11-6-15-9-5 3-10 6-16 9l5-18L6 22l17-2c2-5 5-10 7-15Z" />
  </Svg>
);
const BowLine = ({ color }) => (
  <Svg box="0 0 110 80" stroke={color} strokeWidth="2.6">
    <path d="M52 32C38 12 14 4 9 14c-5 11 12 26 42 21M58 32c13-20 37-29 43-19 5 11-13 26-42 22" />
    <path d="M52 32C40 22 24 16 19 20M58 32c11-10 26-17 32-13" strokeWidth="1.5" opacity=".7" />
    <path d="M50 29c4-3 8-3 11 0 2 4 1 7-1 9-3 2-7 2-10 0-2-3-2-6 0-9Z" fill={color} fillOpacity=".25" />
    <path d="M51 38c-3 14-11 26-24 35M59 38c5 13 13 24 27 32M27 73l-2-9M86 70l3-8" />
  </Svg>
);
const Underline = ({ color }) => (
  <Svg box="0 0 200 26" stroke={color} strokeWidth="2.6">
    <path d="M4 12C50 4 120 3 196 8 130 9 70 12 34 18c40-3 80-4 122-1" />
  </Svg>
);
const ArrowDoodle = ({ color }) => (
  <Svg box="0 0 110 60" stroke={color} strokeWidth="2.8">
    <path d="M6 14c18 30 34 34 44 22 7-9-4-18-10-9-7 11 14 26 58 13M85 28l14 11-12 14" />
  </Svg>
);
const Music = ({ color }) => (
  <Svg box="0 0 70 60" stroke={color} strokeWidth="2.6">
    <path d="M13 45V20l19-5v25" />
    <ellipse cx="9" cy="46" rx="5" ry="4" fill={color} />
    <ellipse cx="28" cy="41" rx="5" ry="4" fill={color} />
    <path d="M52 32V8c2 6 9 6 9 14" />
    <ellipse cx="48" cy="33" rx="4.5" ry="3.6" fill={color} />
  </Svg>
);
const Headphones = ({ color }) => (
  <Svg box="0 0 100 100" stroke={PLUM} strokeWidth="2.8">
    <path d="M14 62C10 28 28 10 50 10s40 18 36 52" />
    <path d="M21 58C19 32 32 18 50 18s31 14 29 40" fill="none" stroke={color} strokeWidth="6" />
    <path d="M14 60c-7 5-8 24 1 30 5 3 9 1 9-4l-1-26c-1-4-5-4-9 0ZM86 60c7 5 8 24-1 30-5 3-9 1-9-4l1-26c1-4 5-4 9 0Z" fill={color} />
    <path d="M24 60c9-3 13 3 13 14s-4 17-13 14ZM76 60c-9-3-13 3-13 14s4 17 13 14Z" fill="#FBF1F1" />
  </Svg>
);
const Cup = ({ color }) => (
  <Svg box="0 0 80 100" stroke={PLUM} strokeWidth="2.4">
    <path d="M15 36h50l-6 56c-1 4-3 5-7 5H28c-4 0-6-1-7-5Z" fill="#FFF9F7" />
    <path d="M18 56h45l-4 36c-1 3-3 4-7 4H28c-4 0-6-1-7-4Z" fill="#B98979" stroke="none" />
    <path d="M18 56c10-6 14 5 24 1s14-4 21-1l-1 12c-12 7-28-6-42 2Z" fill="#F1E4D3" stroke="none" />
    <path d="M15 36h50l-6 56c-1 4-3 5-7 5H28c-4 0-6-1-7-5Z" />
    <path d="M11 29c0-3 2-4 5-4h48c3 0 5 1 5 4v3c0 3-2 4-5 4H16c-3 0-5-1-5-4Z" fill={color} />
    <path d="M42 25 48 4l9-1" />
    <path d="M40 87c-6-5-9-8-8-12 1-3 5-4 7 0l1 2c1-3 4-5 7-3 3 3 0 7-7 13Z" fill="#fff" stroke="none" opacity=".85" />
  </Svg>
);
const Books = ({ color }) => (
  <Svg box="0 0 110 80" stroke={PLUM} strokeWidth="2.4">
    <path d="M12 58h82c5 0 5 16 0 16H12c-6 0-6-16 0-16Z" fill={color} />
    <path d="M94 62H20M94 66H18M94 70H20" strokeWidth="1" opacity=".5" />
    <path d="M22 41h76v16H22c-5-2-5-14 0-16Z" fill="#A8B59B" />
    <path d="M34 41v16M86 41v16" strokeWidth="1.5" />
    <path d="m18 25 74-5 1 15-73 6c-6-2-7-14-2-16Z" fill="#F1E4D3" />
    <path d="m40 29 32-2" strokeWidth="1.5" />
    <path d="M52 21c-2-9 3-15 10-16 0 8-3 13-10 16ZM52 21C46 17 42 13 42 7c6 2 10 6 10 14Z" fill={OLIVE} strokeWidth="1.5" />
  </Svg>
);
const Moon = ({ color }) => (
  <Svg box="0 0 70 70">
    <path d="M44 7C24 9 12 24 14 41c2 15 16 24 31 21 6-1 11-4 14-8-16 3-30-5-32-20C25 23 33 12 44 7Z" fill={color} stroke="#FFFBF7" strokeWidth="2.5" />
    <path d="M55 14c.4 5 2 7 6 8-4 1-5.6 3-6 8-.4-5-2-7-6-8 4-1 5.6-3 6-8Z" fill={color} />
  </Svg>
);
const Camera = ({ color }) => (
  <Svg box="0 0 100 78" stroke={PLUM} strokeWidth="2.6">
    <path d="M10 20h18l6-10h32l6 10h18c4 0 6 2 6 6v40c0 4-2 6-6 6H10c-4 0-6-2-6-6V26c0-4 2-6 6-6Z" fill="#FFF9F7" />
    <path d="M4 32h92v26H4Z" fill={color} />
    <circle cx="50" cy="45" r="19" fill="#FFF9F7" />
    <circle cx="50" cy="45" r="12" fill="#8A6675" />
    <path d="M43 42c1-4 4-6 7-6" stroke="#fff" />
    <path d="M80 26h7" />
  </Svg>
);
const Cloud = ({ color }) => (
  <Svg box="0 0 100 60" stroke={color} strokeWidth="2.6">
    <path d="M22 50C6 50 3 32 18 29c0-13 19-19 26-7 9-9 28-4 27 10 14-2 20 17 3 18-16 1-36 0-52 0Z" fill="#FFFDFB" />
  </Svg>
);

// --- Pressed flowers and paper pieces --------------------------------------

const Tulip = ({ color }) => (
  <Svg box="0 0 80 130">
    <path d="M41 58c1 24 1 44-2 68" stroke="#7D8C6C" strokeWidth="3.5" />
    <path d="M39 118C20 108 10 88 12 66c16 10 26 28 27 52ZM41 110c4-22 14-36 28-44 0 22-10 38-28 44Z" fill={OLIVE} />
    <path d="M16 72c10 12 18 26 22 42M64 72c-9 9-17 22-22 36" stroke="#6E7C62" strokeWidth="1" opacity=".7" />
    <path d="M40 62C24 62 17 48 20 26c5 1 9 4 11 8 2-10 5-18 10-24 5 6 8 14 9 23 3-4 7-7 12-7 2 22-6 36-22 36Z" fill={color} />
    <path d="M40 62C30 54 29 36 41 10c11 26 10 44-1 52Z" fill="#fff" opacity=".28" />
    <path d="M31 34c0 11 3 20 9 28M50 33c0 11-3 21-10 29" stroke={PLUM} strokeWidth="1" opacity=".35" />
  </Svg>
);
const Gypsophila = ({ color }) => {
  const tips = [[20, 30], [34, 14], [48, 26], [62, 8], [76, 22], [90, 12], [100, 32], [14, 52], [32, 44], [58, 42], [82, 44], [104, 54], [44, 60], [72, 60]];
  return (
    <Svg box="0 0 120 180">
      <g stroke="#94A084" strokeWidth="1.4">
        <path d="M58 176C60 140 60 110 58 86" strokeWidth="2.2" />
        {tips.map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${58 + (x - 58) * 0.12} ${104 - (y % 9)}Q${58 + (x - 58) * 0.55} ${70 + y * 0.2} ${x} ${y}`} />
        ))}
        <path d="M59 130c-12-6-18-14-20-24M59 142c12-8 18-16 22-28" />
      </g>
      {tips.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${i * 31}) scale(${0.85 + (i % 3) * 0.15})`}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cy="-4.6" rx="2.8" ry="4" transform={`rotate(${a})`} fill={color} stroke="#D9CBBB" strokeWidth=".6" />
          ))}
          <circle r="1.9" fill="#D9BE8A" />
        </g>
      ))}
    </Svg>
  );
};
const Rose = ({ color }) => (
  <Svg box="0 0 90 120">
    <path d="M46 62c2 18 1 36-4 54" stroke="#7D8C6C" strokeWidth="3" />
    <path d="M44 96c-14 2-24-4-30-14 14-4 26 2 30 14ZM46 86c4-13 14-19 28-17-3 12-13 19-28 17Z" fill={OLIVE} />
    <path d="M45 66C22 68 10 54 14 36 18 16 34 6 48 8c18 2 30 14 28 32-2 17-14 25-31 26Z" fill={color} />
    <g stroke={PLUM} strokeOpacity=".45" strokeWidth="1.5">
      <path d="M45 40c-7-1-8-9-1-11 9-2 14 7 8 13-8 8-22 2-21-9 1-13 18-18 28-8 10 11 2 28-14 29-13 0-23-8-23-20" />
      <path d="M16 44c6 12 18 18 30 16M74 34c0 10-4 18-12 23M30 14c-6 4-10 10-10 16" />
    </g>
    <path d="M38 24c4-4 10-5 15-3" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
  </Svg>
);
const Eucalyptus = ({ color }) => (
  <Svg box="0 0 70 160">
    <path d="M34 156C40 110 38 60 30 8" stroke="#6E7C62" strokeWidth="2" />
    {[18, 40, 62, 84, 106, 128].map((y, i) => (
      <g key={y} fill={color} stroke="#6E7C62" strokeWidth=".8" strokeOpacity=".6">
        <ellipse cx={20 - i * 0.4} cy={y} rx={9 + i * 0.9} ry={7 + i * 0.6} transform={`rotate(24 ${20 - i} ${y})`} />
        <ellipse cx={47 + i * 0.6} cy={y + 9} rx={9 + i * 0.9} ry={7 + i * 0.6} transform={`rotate(-24 ${47 + i} ${y + 9})`} opacity=".85" />
      </g>
    ))}
  </Svg>
);
const TulipStamp = ({ color }) => (
  <Svg box="0 0 100 126">
    <rect x="3" y="3" width="94" height="120" fill="#FBF3E6" stroke="#FBF3E6" strokeWidth="6" strokeDasharray="0.1 8.9" />
    <rect x="11" y="11" width="78" height="104" fill="#F3E5D0" stroke="#CDB592" strokeWidth="1" />
    <g transform="translate(20 9) scale(.76)">
      <Tulip color={color} />
    </g>
    <path d="M60 104c10-6 22-6 34-2M58 110c12-6 24-6 36-2M62 116c10-5 20-5 30-2" stroke={PLUM} strokeOpacity=".35" strokeWidth="1.4" />
  </Svg>
);
const Envelope = ({ color }) => (
  <Svg box="0 0 120 84">
    <path d="M4 8c0-3 1-4 4-4h104c3 0 4 1 4 4v68c0 3-1 4-4 4H8c-3 0-4-1-4-4Z" fill={color} />
    <path d="M5 78 48 40M115 78 72 40" stroke={PLUM} strokeOpacity=".3" strokeWidth="1.4" />
    <path d="m5 7 50 40c4 3 7 3 10 0l50-40" fill="#fff" fillOpacity=".3" stroke={PLUM} strokeOpacity=".4" strokeWidth="1.4" />
    <circle cx="60" cy="47" r="10" fill={BRANDY} />
    <path d="M60 52c-4-3-6-5-5-8 1-2 4-2 5 0 1-2 4-2 5 0 1 3-1 5-5 8Z" fill="#fff" opacity=".7" />
  </Svg>
);
const WaxSeal = ({ color }) => (
  <Svg box="0 0 70 70">
    <path d="M35 4c8 0 10 4 17 7s12 6 13 14-3 10-2 17-4 13-11 16-11 7-19 7-10-5-16-9S5 47 5 39s3-11 4-18S17 9 23 7s7-3 12-3Z" fill={color} />
    <circle cx="35" cy="35" r="20" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" fill="#000" fillOpacity=".07" />
    <path d="M35 47c-9-6-13-11-11-16 2-4 8-4 11 2 3-6 9-6 11-2 2 5-2 10-11 16Z" fill="#fff" opacity=".45" />
    <path d="M14 22c3-7 8-10 15-12" stroke="#fff" strokeOpacity=".4" strokeWidth="2.4" />
  </Svg>
);
const ColorClip = ({ color }) => (
  <Svg box="0 0 34 80" stroke={color} strokeWidth="4">
    <path d="M9 22v36c0 16 18 16 18 0V16C27 4 6 4 6 16v44" transform="translate(0 2)" />
    <path d="M10 20c1-6 10-8 15-2" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
  </Svg>
);
const Ticket = ({ color }) => (
  <Svg box="0 0 140 66">
    <path d="M4 4h132v18a10 10 0 0 0 0 22v18H4V44a10 10 0 0 0 0-22Z" fill={color} />
    <path d="M104 8v50" stroke={PLUM} strokeOpacity=".5" strokeWidth="1.6" strokeDasharray="3 5" />
    <path d="M20 12h76v42H20Z" stroke={PLUM} strokeOpacity=".4" strokeWidth="1.2" />
    <text x="58" y="31" textAnchor="middle" fontFamily='"Special Elite", monospace' fontSize="13" fill={PLUM}>ADMIT</text>
    <text x="58" y="47" textAnchor="middle" fontFamily='"Special Elite", monospace' fontSize="13" fill={PLUM}>ONE</text>
    <path d="M121 40c-6-4-8-7-7-10 1-3 5-3 7 1 2-4 6-4 7-1 1 3-1 6-7 10Z" fill={PLUM} opacity=".5" />
  </Svg>
);
const Button = ({ color }) => (
  <Svg box="0 0 50 50">
    <circle cx="25" cy="25" r="22" fill={color} />
    <circle cx="25" cy="25" r="16.5" stroke={PLUM} strokeOpacity=".3" strokeWidth="1.5" />
    <g fill={PLUM} opacity=".65"><circle cx="20" cy="20" r="2.3" /><circle cx="30" cy="20" r="2.3" /><circle cx="20" cy="30" r="2.3" /><circle cx="30" cy="30" r="2.3" /></g>
    <path d="m20 20 10 10M30 20 20 30" stroke="#FFF9F7" strokeWidth="1.8" />
    <path d="M9 18c2-5 6-8 10-9" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
  </Svg>
);

const drawn = (value, label, group, Art, w, h, color) => ({ value, label, group, Art, w, h, color, tint: true });

const DRAWN = [
  drawn('heart-line', 'Heart outline', 'doodles', HeartLine, 60, 56, PLUM),
  drawn('hearts', 'Two hearts', 'doodles', Hearts, 84, 63, ROSE),
  drawn('sparkle', 'Sparkle', 'doodles', Sparkle, 32, 40, PLUM),
  drawn('sparkles', 'Sparkles', 'doodles', Sparkles, 80, 60, '#C9A26B'),
  drawn('star-line', 'Star outline', 'doodles', StarLine, 60, 58, PLUM),
  drawn('bow-line', 'Bow', 'doodles', BowLine, 104, 76, ROSE),
  drawn('underline', 'Underline', 'doodles', Underline, 200, 26, ROSE),
  drawn('arrow', 'Curly arrow', 'doodles', ArrowDoodle, 110, 60, PLUM),
  drawn('music', 'Music notes', 'doodles', Music, 63, 54, PLUM),
  drawn('headphones', 'Headphones', 'little-things', Headphones, 100, 100, FLAMINGO),
  drawn('iced-coffee', 'Iced coffee', 'little-things', Cup, 88, 110, FLAMINGO),
  drawn('books', 'Books', 'little-things', Books, 132, 96, FLAMINGO),
  drawn('camera', 'Camera', 'little-things', Camera, 110, 86, FLAMINGO),
  drawn('moon', 'Moon', 'little-things', Moon, 76, 76, '#E3C48F'),
  drawn('cloud', 'Cloud', 'little-things', Cloud, 110, 66, '#9FB0C4'),
  drawn('tulip', 'Tulip', 'flowers', Tulip, 92, 150, ROSE),
  drawn('rose', 'Rose', 'flowers', Rose, 98, 130, FLAMINGO),
  drawn('gypsophila', "Baby's breath", 'flowers', Gypsophila, 140, 210, '#FFFDF8'),
  drawn('eucalyptus', 'Eucalyptus', 'flowers', Eucalyptus, 74, 170, '#A8B59B'),
  drawn('tulip-stamp', 'Tulip stamp', 'paper', TulipStamp, 104, 131, ROSE),
  drawn('envelope', 'Envelope', 'paper', Envelope, 140, 98, FLAMINGO),
  drawn('ticket', 'Ticket', 'paper', Ticket, 160, 75, '#F0D2D4'),
  drawn('wax-seal', 'Wax seal', 'paper', WaxSeal, 72, 72, BRANDY),
  drawn('color-clip', 'Coloured clip', 'paper', ColorClip, 34, 80, ROSE),
  drawn('button', 'Button', 'paper', Button, 48, 48, FLAMINGO),
];

// --- Letters: A to Z on little paper tiles --------------------------------

const Letter = ({ letter, color }) => (
  <Svg box="0 0 60 60">
    <rect x="3" y="3" width="54" height="54" rx="11" fill="#FFFDF8" stroke={color} strokeWidth="2.2" />
    <text x="30" y="41" textAnchor="middle" fontSize="34" fontWeight="600" fontFamily='"Fraunces", Georgia, serif' fill={color} stroke="none">
      {letter}
    </text>
  </Svg>
);

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => ({
  value: `letter-${letter}`,
  label: `Letter ${letter}`,
  group: 'letters',
  Art: ({ color }) => <Letter letter={letter} color={color} />,
  w: 60,
  h: 60,
  color: PLUM,
  tint: true,
}));

const CHARM_GROUP = {
  'tiny-flower': 'flowers',
  'pressed-flower': 'flowers',
  'pressed-leaf': 'flowers',
  heart: 'doodles',
  star: 'doodles',
  doodle: 'doodles',
  divider: 'doodles',
  butterfly: 'little-things',
  'tiny-bow': 'little-things',
};

export const STICKERS = [
  ...DRAWN,
  ...LETTERS,
  ...DECORATIONS.filter((d) => d.Charm).map((d) => ({
    value: d.value,
    label: d.label,
    group: CHARM_GROUP[d.value] || 'paper',
    Art: ({ className = 'h-full w-full' }) => <d.Charm className={className} />,
    w: d.width,
    h: d.height,
  })),
  ...MOODS.map((m) => ({
    value: `mood-${m.value}`,
    label: m.label,
    group: 'moods',
    Art: () => <m.Icon className="h-full w-full" />,
    w: 84,
    h: 84,
  })),
];

export const STICKER_GROUPS = [
  { value: 'flowers', label: 'Flowers' },
  { value: 'doodles', label: 'Hearts, stars & doodles' },
  { value: 'paper', label: 'Stamps, clips & labels' },
  { value: 'letters', label: 'Letters' },
  { value: 'little-things', label: 'Little things' },
  { value: 'moods', label: 'Moods' },
];

const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.value, s]));
export const getSticker = (value) => STICKER_MAP[value];

/** A built-in sticker, or with `src` one of the user's own. */
export const StickerArt = ({ value, color, src }) => {
  if (src) return <img src={mediaUrl(src)} alt="" draggable={false} loading="lazy" className="block h-full w-full object-contain" />;
  const s = STICKER_MAP[value];
  if (!s) return null;
  return <s.Art color={color || s.color || INK} />;
};
