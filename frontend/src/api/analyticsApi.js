import { vehicleApi } from './vehicleApi';
import { bookingApi } from './bookingApi';
import { maintenanceApi } from './maintenanceApi';

export const analyticsApi = {
  fetchOperationalSnapshot: async () => {
    const [vehicles, bookings, maintenance] = await Promise.all([
      vehicleApi.getAll(),
      bookingApi.getAll(),
      maintenanceApi.getAll(),
    ]);
    return { vehicles, bookings, maintenance };
  },
};
