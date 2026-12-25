const Journal = require('../models/Journal');
const Layout = require('../models/Layout');
const Sticker = require('../models/Sticker');
const { deleteFiles } = require('../config/fileStore');

/**
 * Deletes those of the given files that no entry, layout or saved sticker uses
 * any more. A failed cleanup only leaves a stray file behind, so it is logged
 * rather than failing whatever was being deleted.
 */
const deleteUnusedFiles = async (userId, names) => {
  try {
    const unused = [];
    for (const name of names) {
      const url = `/api/upload/files/${name}`;
      const inUse =
        (await Sticker.exists({ userId, src: url })) ||
        (await Layout.exists({ userId, 'page.elements.src': url })) ||
        (await Journal.exists({ userId, $or: [{ imageUrl: url }, { 'scrapbook.pages.elements.src': url }] }));
      if (!inUse) unused.push(name);
    }
    if (unused.length) await deleteFiles(userId, unused);
  } catch (err) {
    console.error('[uploads] could not clean up files:', err.message);
  }
};

module.exports = { deleteUnusedFiles };
