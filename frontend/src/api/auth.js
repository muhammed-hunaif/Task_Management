import api, { authClient } from './axios';

export const loginRequest = (credentials) => api.post('/auth/login', credentials).then((r) => r.data);
export const registerRequest = (payload) => api.post('/auth/register', payload).then((r) => r.data);
// Uses the bare client: logout must work even when the access token has expired
export const logoutRequest = () => authClient.post('/auth/logout').then((r) => r.data);
