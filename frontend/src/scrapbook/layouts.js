import { clonePage } from './model.js';

/**
 * A page as a starting point for others. What isn't kept leaves a place for
 * something new: photos become empty photo spots, and writing becomes a prompt.
 */
export const layoutFromPage = (page, { keepText, keepPhotos }) => ({
  ...page,
  elements: page.elements.map((el) => {
    if (el.type === 'image') {
      return { ...el, src: keepPhotos ? el.src : '', caption: keepPhotos && keepText ? el.caption : '' };
    }
    if (keepText) return el;
    if (el.type === 'text') return { ...el, text: '', placeholder: el.placeholder || 'Write here…' };
    if (el.type === 'tracker') return { ...el, value: 0 };
    return el;
  }),
});

/** A fresh page made from a saved layout. Calendars turn to the month it is for ("YYYY-MM-DD"). */
export const pageFromLayout = (layout, date) => {
  const page = clonePage(layout.page);
  return { ...page, elements: page.elements.map((el) => (el.type === 'calendar' ? { ...el, month: date.slice(0, 7) } : el)) };
};
