import axios from 'axios';
const api = axios.create({ baseURL: '/api', withCredentials: true });
export const errMsg = (e) => e.response?.data?.errors?.[0]?.message || e.response?.data?.message || 'Could not reach the server. Is the API running?';
export default api;
