import { memo, useLayoutEffect, useRef, useState } from 'react';
import { PAGE_W, PAGE_H } from './constants';
import { ElementContent, boxStyle } from './ElementView';
import { PAPER_GRAIN, patternStyle } from './surfaces';
import { getPaperBackground } from '../utils/paperStyles';

const ruled = (paper, backgroundSize, both) => ({
  backgroundColor: paper,
  backgroundImage: `linear-gradient(rgba(107,75,90,0.17) 1.2px, transparent 1.2px)${both ? ', linear-gradient(90deg, rgba(107,75,90,0.17) 1.2px, transparent 1.2px)' : ''}`,
  backgroundSize,
});

/**
 * A page is paper, so it stays paper-coloured in dark mode ("plain" would
 * otherwise turn into a dark card with dark ink on it); `.sb-sheet` only dims
 * it a little there.
 */
const PRINTED = {
  // The app's paper styles are kept very faint so text can sit on them at
  // reading size. A scrapbook page is looked at as a whole, so its patterned
  // papers are printed a little stronger.
  'pink-gingham': { ...patternStyle('gingham', '#E8B4B8'), backgroundSize: '40px 40px' },
  'lavender-gingham': { ...patternStyle('gingham', '#C9B8DA'), backgroundSize: '40px 40px' },
  'blue-gingham': { ...patternStyle('gingham', '#B7C7D8'), backgroundSize: '40px 40px' },
  'cream-grid': ruled('#FBF6EC', '30px 30px', true),
  'ruled-notebook': ruled('#FBF7EF', '100% 36px'),
  'dot-grid': {
    backgroundColor: '#FBF7F0',
    backgroundImage: 'radial-gradient(rgba(107,75,90,0.34) 1.6px, transparent 2.1px)',
    backgroundSize: '30px 30px',
  },
};
export const pageBackground = (value) =>
  PRINTED[value] || getPaperBackground(!value || value === 'plain' ? 'warm-cream' : value);

export const PageBackground = ({ value }) => (
  <>
    <span aria-hidden="true" className="absolute inset-0" style={pageBackground(value)} />
    <span aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: PAPER_GRAIN, opacity: 0.6, mixBlendMode: 'multiply' }} />
  </>
);

/** Follows an element's width so a page can be scaled to it. */
export const useWidth = () => {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
};

/** Everything on a page, at its full 1200 x 720 size. */
export const PageSheet = ({ page, mode = 'view', interactive = false }) => (
  <>
    <PageBackground value={page.background} />
    {page.elements.map((el) => (
      <div key={el.id} className="absolute" style={{ ...boxStyle(el), pointerEvents: interactive && el.type === 'text' ? 'auto' : 'none' }}>
        <ElementContent el={el} mode={mode} />
      </div>
    ))}
  </>
);

/**
 * A finished page, scaled to the width it is given. `interactive` keeps the
 * text selectable for the reading view; thumbnails are hidden from assistive
 * technology because whatever they sit in already names the page.
 */
function PageView({ page, mode = 'view', interactive = false, className = '' }) {
  const [ref, width] = useWidth();
  return (
    <div
      ref={ref}
      aria-hidden={interactive ? undefined : 'true'}
      className={`sb-sheet relative w-full overflow-hidden ${interactive ? '' : 'pointer-events-none select-none'} ${className}`}
      style={{ aspectRatio: `${PAGE_W} / ${PAGE_H}` }}
    >
      <div className="absolute left-0 top-0" style={{ width: PAGE_W, height: PAGE_H, transformOrigin: '0 0', transform: `scale(${width / PAGE_W})`, visibility: width ? 'visible' : 'hidden' }}>
        <PageSheet page={page} mode={mode} interactive={interactive} />
      </div>
    </div>
  );
}

export default memo(PageView);
