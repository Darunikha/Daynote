const crypto = require('crypto');
const mongoose = require('mongoose');

/**
 * Photo storage for servers without Cloudinary: files are kept in MongoDB
 * (GridFS), next to the entries that use them, so they survive restarts and
 * redeploys without any extra service.
 *
 * Each file gets a long random name. As with a Cloudinary address, knowing the
 * address is what grants access - <img> tags cannot send a sign-in token.
 */
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });

/**
 * Reads the real type from the file's first bytes rather than trusting the
 * browser's label. SVG is left out on purpose: it can carry scripts.
 */
const sniffImageType = (buffer) => {
  if (!buffer || buffer.length < 12) return null;
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (buffer.subarray(0, 4).toString('latin1') === 'GIF8') return 'image/gif';
  if (buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') {
    return 'image/webp';
  }
  if (buffer.subarray(4, 12).toString('latin1') === 'ftypavif') return 'image/avif';
  return null;
};

const saveFile = (buffer, contentType, userId) =>
  new Promise((resolve, reject) => {
    const name = crypto.randomBytes(24).toString('hex');
    const stream = bucket().openUploadStream(name, { metadata: { userId, contentType } });
    stream.once('error', reject);
    stream.once('finish', () => resolve(name));
    stream.end(buffer);
  });

const findFile = async (name) => (await bucket().find({ filename: name }).limit(1).toArray())[0] || null;

const openFile = (file) => bucket().openDownloadStream(file._id);

/** Deletes the user's files - all of them, or just the given names. */
const deleteFiles = async (userId, names) => {
  const filter = { 'metadata.userId': userId };
  if (names) filter.filename = { $in: names };
  const files = await bucket().find(filter).toArray();
  await Promise.all(files.map((f) => bucket().delete(f._id)));
  return files.length;
};

module.exports = { sniffImageType, saveFile, findFile, openFile, deleteFiles };
