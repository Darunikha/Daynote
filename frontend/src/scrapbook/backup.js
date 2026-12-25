/**
 * A copy of unsaved pages kept on this device, so a closed tab or a dropped
 * connection doesn't lose them. It is only ever offered back, never treated as
 * saved. Storage can be full, blocked or missing, so nothing here may throw.
 */
const PREFIX = 'daynote:scrapbook-draft:';
export const backupKey = (userId, entryId) => `${PREFIX}${userId || 'anon'}:${entryId || 'new'}`;

export const readBackup = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(value?.pages) && value.pages.length ? value : null;
  } catch {
    return null;
  }
};
export const writeBackup = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify({ ...value, savedAt: Date.now() }));
  } catch {
    /* ignore */
  }
};
export const clearBackup = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};
