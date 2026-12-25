import api from './api';

const layoutService = {
  list: () => api.get('/layouts').then((r) => r.data.data.layouts.map(({ _id, ...l }) => ({ id: _id, ...l }))),
  add: (name, page) => api.post('/layouts', { name, page }).then((r) => r.data),
  remove: (id) => api.delete(`/layouts/${id}`).then((r) => r.data),
};

export default layoutService;
