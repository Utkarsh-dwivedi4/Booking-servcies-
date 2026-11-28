import axiosInstance from './axiosInstance';

export const maintenanceApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/maintenance');
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  getByVehicle: async (vehicleNumber) => {
    const { data } = await axiosInstance.get(`/maintenance/vehicle/${encodeURIComponent(vehicleNumber)}`);
    return Array.isArray(data) ? data : data ? [data] : [];
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post('/maintenance', payload);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await axiosInstance.put(`/maintenance/${id}/status`, null, {
      params: { status },
    });
    return data;
  },
  remove: async (id) => {
    const { data } = await axiosInstance.delete(`/maintenance/${id}`);
    return data;
  },
};
