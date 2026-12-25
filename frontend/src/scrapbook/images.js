import uploadService from '../services/uploadService';
import { visibleBounds } from './trim';

const MAX_SIDE = 1800;
const MAX_STICKER_SIDE = 700;

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be opened as a picture. JPG, PNG and WebP all work.'));
    };
    img.src = url;
  });

/**
 * Shrinks a photo to a sensible size for a page and uploads it. Phone photos
 * drop from several megabytes to a few hundred kilobytes, and re-encoding also
 * leaves out location data. GIFs go up as they are, to stay animated.
 */
export const uploadPhoto = async (file) => {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.round(img.naturalWidth * scale);
  const height = Math.round(img.naturalHeight * scale);

  let payload = file;
  if (file.type !== 'image/gif') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(img, 0, 0, width, height);
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    payload = (await new Promise((resolve) => canvas.toBlob(resolve, type, 0.86))) || file;
  }
  const res = await uploadService.upload(payload);
  return { src: res.data.imageUrl, width, height };
};

const drawScaled = (source, box, scale) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(box.w * scale));
  canvas.height = Math.max(1, Math.round(box.h * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
};

/**
 * Gets a picture ready to be a sticker: empty space around it is cut away, so
 * it sits and resizes where you'd expect, and it is shrunk with its see-through
 * parts kept. GIFs are left as they are, to stay animated.
 */
export const prepareSticker = async (file) => {
  if (!file.type.startsWith('image/')) throw new Error('That file is not a picture.');
  const img = await loadImage(file);
  const { naturalWidth: w, naturalHeight: h } = img;
  if (!w || !h) throw new Error('That picture has no size of its own. Try a PNG instead.');
  const label = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'My sticker';
  if (file.type === 'image/gif') return { file, label, width: w, height: h };

  const full = drawScaled(img, { x: 0, y: 0, w, h }, Math.min(1, MAX_SIDE / Math.max(w, h)));
  const { width, height } = full.canvas;
  const box = visibleBounds(full.ctx.getImageData(0, 0, width, height).data, width, height);
  if (!box) throw new Error('That picture is completely see-through.');

  const { canvas } = drawScaled(full.canvas, box, Math.min(1, MAX_STICKER_SIDE / Math.max(box.w, box.h)));
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
  if (!blob) throw new Error('That picture could not be turned into a sticker.');
  return { file: blob, label, width: canvas.width, height: canvas.height };
};
