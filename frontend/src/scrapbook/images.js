import uploadService from '../services/uploadService';

const MAX_SIDE = 1800;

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
      reject(new Error('That file could not be opened as a photo. JPG, PNG and WebP all work.'));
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
