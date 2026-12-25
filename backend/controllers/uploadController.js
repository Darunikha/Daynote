const { isCloudinaryConfigured, uploadBuffer } = require('../config/cloudinary');
const { sniffImageType, saveFile, findFile, openFile } = require('../config/fileStore');
const { ok, fail, asyncHandler, ApiError } = require('../utils/response');

// GET /api/upload/status -> photos always work: Cloudinary when it is set up, the database otherwise
const uploadStatus = (req, res) =>
  ok(res, {
    message: 'Image upload is available',
    data: { enabled: true, storage: isCloudinaryConfigured ? 'cloudinary' : 'database' },
  });

/** Keeps an uploaded image wherever this server stores them. */
const storeImage = async (file, userId) => {
  if (isCloudinaryConfigured) {
    const result = await uploadBuffer(file.buffer, `daynote/${userId}`, 'image');
    return { imageUrl: result.secure_url, publicId: result.public_id };
  }

  const contentType = sniffImageType(file.buffer);
  if (!contentType) throw new ApiError('Please choose a JPG, PNG, WebP, GIF or AVIF image', 400);

  const name = await saveFile(file.buffer, contentType, userId);
  return { imageUrl: `/api/upload/files/${name}`, publicId: name };
};

// POST /api/upload
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 'Please choose an image to upload', 400);
  return ok(res, { message: 'Image uploaded successfully', data: await storeImage(req.file, req.user._id) });
});

// GET /api/upload/files/:name
const serveFile = asyncHandler(async (req, res) => {
  const file = /^[a-f0-9]{32,64}$/.test(req.params.name) ? await findFile(req.params.name) : null;
  if (!file) return fail(res, 'We could not find that image', 404);

  res.set({
    'Content-Type': file.metadata?.contentType || 'application/octet-stream',
    'Content-Length': String(file.length),
    // A name is never reused, so browsers can keep the file for good.
    'Cache-Control': 'private, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'",
  });
  return openFile(file)
    .on('error', () => res.destroy())
    .pipe(res);
});

// POST /api/upload/audio
const uploadAudioFile = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured) {
    return fail(res, 'Cloudinary is not set up on this server yet', 503);
  }
  if (!req.file) return fail(res, 'Please provide an audio recording to upload', 400);

  const result = await uploadBuffer(req.file.buffer, `daynote/${req.user._id}/audio`, 'video');
  return ok(res, {
    message: 'Audio uploaded successfully',
    data: { audioUrl: result.secure_url, publicId: result.public_id },
  });
});

module.exports = { storeImage, uploadImage, uploadAudioFile, uploadStatus, serveFile };
