const Sticker = require('../models/Sticker');
const { storeImage } = require('./uploadController');
const { fileNameOf } = require('../utils/scrapbook');
const { deleteUnusedFiles } = require('../utils/unusedFiles');
const { ok, fail, asyncHandler } = require('../utils/response');

const MAX_STICKERS = 200;

const shape = (s) => ({ _id: s._id, src: s.src, label: s.label, width: s.width, height: s.height });

// GET /api/stickers -> the user's own stickers, newest first
const listStickers = asyncHandler(async (req, res) => {
  const stickers = await Sticker.find({ userId: req.user._id }).sort({ createdAt: -1, _id: -1 }).lean();
  return ok(res, { data: { stickers: stickers.map(shape) } });
});

// POST /api/stickers (multipart: image, label, width, height)
const createSticker = asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 'Please choose a picture to use as a sticker', 400);

  const width = Math.round(Number(req.body.width));
  const height = Math.round(Number(req.body.height));
  if (!(width >= 1 && width <= 10000 && height >= 1 && height <= 10000)) {
    return fail(res, 'That picture could not be read', 400);
  }
  if ((await Sticker.countDocuments({ userId: req.user._id })) >= MAX_STICKERS) {
    return fail(res, `You can keep up to ${MAX_STICKERS} stickers of your own. Remove one to add another.`, 400);
  }

  const { imageUrl } = await storeImage(req.file, req.user._id);
  const sticker = await Sticker.create({
    userId: req.user._id,
    src: imageUrl,
    label: String(req.body.label || '').trim().slice(0, 60) || 'My sticker',
    width,
    height,
  });
  return ok(res, { message: 'Sticker added', data: { sticker: shape(sticker) }, status: 201 });
});

// DELETE /api/stickers/:id -> leaves the collection; entries that use it keep the picture
const deleteSticker = asyncHandler(async (req, res) => {
  const sticker = await Sticker.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!sticker) return fail(res, 'We could not find that sticker', 404);

  const name = fileNameOf(sticker.src);
  if (name) await deleteUnusedFiles(req.user._id, [name]);
  return ok(res, { message: 'Sticker removed', data: { id: sticker._id } });
});

module.exports = { listStickers, createSticker, deleteSticker };
