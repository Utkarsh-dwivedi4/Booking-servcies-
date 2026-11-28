import axiosInstance from './axiosInstance';

export const vehicleApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/vehicles');
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  getAvailable: async () => {
    const { data } = await axiosInstance.get('/vehicles/available');
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/vehicles/${id}`);
    return data;
  },
  getByNumber: async (vehicleNumber) => {
    const { data } = await axiosInstance.get(`/vehicles/number/${encodeURIComponent(vehicleNumber)}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/vehicles', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/vehicles/${id}`, payload);
    return data;
  },
  updateStatus: async (vehicleNumber, status) => {
    const { data } = await axiosInstance.put(
      `/vehicles/${encodeURIComponent(vehicleNumber)}/status`,
      null,
      { params: { status } }
    );
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/vehicles/${id}`);
    return data;
  },
};
