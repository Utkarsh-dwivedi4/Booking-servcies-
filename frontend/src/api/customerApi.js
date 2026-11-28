import axiosInstance from './axiosInstance';

export const customerApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/customers');
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/customers/${id}`);
    return data;
  },
  getBookings: async (id) => {
    const { data } = await axiosInstance.get(`/customers/${id}/bookings`);
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/customers', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/customers/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/customers/${id}`);
    return data;
  },
};
