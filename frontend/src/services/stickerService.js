import api from './api';

/** Longest side of one of your own stickers when it is first put on a page. */
const START_SIZE = 150;

/** The same shape as a built-in sticker, plus the picture's address. */
const toSticker = ({ _id, src, label, width, height }) => {
  const scale = START_SIZE / Math.max(width, height);
  return { id: _id, value: `my-${_id}`, src, label, w: Math.max(8, Math.round(width * scale)), h: Math.max(8, Math.round(height * scale)) };
};

const stickerService = {
  list: () => api.get('/stickers').then((r) => r.data.data.stickers.map(toSticker)),

  add: ({ file, label, width, height }) => {
    const form = new FormData();
    form.append('label', label);
    form.append('width', width);
    form.append('height', height);
    form.append('image', file, 'sticker');
    return api
      .post('/stickers', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })
      .then((r) => toSticker(r.data.data.sticker));
  },

  remove: (id) => api.delete(`/stickers/${id}`).then((r) => r.data),
};

export default stickerService;
