import axiosInstance from './axiosInstance';

export const bookingApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/bookings');
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/bookings/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/bookings', payload);
    return data;
  },
  startRental: async (id) => {
    const { data } = await axiosInstance.put(`/bookings/${id}/start`);
    return data;
  },
  completeRental: async (id) => {
    const { data } = await axiosInstance.put(`/bookings/${id}/complete`);
    return data;
  },
  cancel: async (id) => {
    const { data } = await axiosInstance.delete(`/bookings/${id}`);
    return data;
  },
};
