import api from './api';

/**
 * Photos kept by our own API are stored as a path ("/api/upload/files/…"), so
 * entries keep working if the API moves. This turns one into a full address.
 */
export const mediaUrl = (src = '') =>
  src.startsWith('/api/') ? `${import.meta.env.VITE_API_URL || ''}${src}` : src;

const uploadService = {
  /** Tells the UI whether the server accepts photos. */
  status: () => api.get('/upload/status').then((r) => r.data),

  upload: (file) => {
    const form = new FormData();
    form.append('image', file, file.name || 'photo');
    return api
      .post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })
      .then((r) => r.data);
  },

  uploadAudio: (fileOrBlob) => {
    const form = new FormData();
    form.append('audio', fileOrBlob, 'recording.webm');
    return api
      .post('/upload/audio', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
};

export default uploadService;
