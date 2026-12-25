const mongoose = require('mongoose');

/** A page someone saved as a starting point for new ones. */
const layoutSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, trim: true, maxlength: 60, default: 'My layout' },
    // One scrapbook page, cleaned by utils/scrapbook.js like the pages of an entry.
    page: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Layout', layoutSchema);
