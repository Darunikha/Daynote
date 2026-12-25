const mongoose = require('mongoose');

/** A picture someone uploaded to use as a sticker, kept in their own collection. */
const stickerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    src: { type: String, required: true },
    label: { type: String, trim: true, maxlength: 60, default: 'My sticker' },
    // The picture's own size, so it can be placed in proportion before it has loaded.
    width: { type: Number, required: true, min: 1, max: 10000 },
    height: { type: Number, required: true, min: 1, max: 10000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sticker', stickerSchema);
