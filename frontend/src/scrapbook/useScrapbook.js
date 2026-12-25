import { useCallback, useMemo, useReducer } from 'react';

const HISTORY_LIMIT = 100;
const COALESCE_MS = 900;

/**
 * The pages being edited, with undo. A change carrying the same `key` as the
 * one before it (one drag, one burst of typing, one slider) folds into a
 * single undo step.
 *
 * `saved` is the version last stored on the server; anything else is unsaved.
 */
export const scrapbookReducer = (state, action) => {
  switch (action.type) {
    case 'change': {
      const next = action.update(state.pages);
      if (next === state.pages) return state;
      const merge =
        action.key &&
        action.key === state.lastKey &&
        state.past.length > 0 &&
        (action.key.startsWith('gesture') || action.at - state.lastAt < COALESCE_MS);
      return {
        ...state,
        pages: next,
        past: merge ? state.past : [...state.past, state.pages].slice(-HISTORY_LIMIT),
        future: [],
        lastKey: action.key || null,
        lastAt: action.at,
      };
    }
    // Bookkeeping the person didn't do, like recording how tall text turned
    // out: not an undo step, and not an unsaved change on its own.
    case 'settle': {
      const next = action.update(state.pages);
      if (next === state.pages) return state;
      return { ...state, pages: next, saved: state.saved === state.pages ? next : state.saved };
    }
    case 'undo': {
      if (!state.past.length) return state;
      return {
        ...state,
        pages: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
        future: [state.pages, ...state.future],
        lastKey: null,
      };
    }
    case 'redo': {
      if (!state.future.length) return state;
      return {
        ...state,
        pages: state.future[0],
        past: [...state.past, state.pages],
        future: state.future.slice(1),
        lastKey: null,
      };
    }
    case 'saved':
      return { ...state, saved: action.pages, lastKey: null };
    default:
      return state;
  }
};

export const initialScrapbook = ({ pages, dirty }) => ({
  pages,
  past: [],
  future: [],
  saved: dirty ? null : pages,
  lastKey: null,
  lastAt: 0,
});

export default function useScrapbook(pages, dirty) {
  const [state, dispatch] = useReducer(scrapbookReducer, { pages, dirty }, initialScrapbook);

  const change = useCallback((update, key) => dispatch({ type: 'change', update, key, at: Date.now() }), []);
  const settle = useCallback((update) => dispatch({ type: 'settle', update }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const markSaved = useCallback((saved) => dispatch({ type: 'saved', pages: saved }), []);

  return useMemo(
    () => ({
      pages: state.pages,
      dirty: state.saved !== state.pages,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      change,
      settle,
      undo,
      redo,
      markSaved,
    }),
    [state, change, settle, undo, redo, markSaved]
  );
}
