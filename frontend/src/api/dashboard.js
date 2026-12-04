import api from './axios';

export const fetchStats = () => api.get('/dashboard/stats').then((r) => r.data);
