import api from './axios';

export const fetchUsers = (role) => api.get('/users', { params: role ? { role } : {} }).then((r) => r.data);
