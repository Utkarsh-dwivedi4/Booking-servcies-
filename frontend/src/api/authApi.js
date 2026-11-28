import axiosInstance from './axiosInstance';

export const authApi = {
  login: async (credentials) => {
    const { data } = await axiosInstance.post('/auth/login', credentials);
    return data;
  },
  register: async (payload) => {
    const { data } = await axiosInstance.post('/auth/register', payload);
    return data;
  },
  me: async () => {
    const { data } = await axiosInstance.get('/auth/me');
    return data;
  },
  getRegisteredUsers: async () => {
    const { data } = await axiosInstance.get('/auth/users');
    return Array.isArray(data) ? data : data ? [data] : [];
  },
};
