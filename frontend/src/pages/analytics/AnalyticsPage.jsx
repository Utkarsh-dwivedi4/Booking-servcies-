import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { analyticsApi } from '../../api/analyticsApi';
import { formatINR, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import ChartContainer from '../../components/common/ChartContainer';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';

export default function AnalyticsPage() {
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setSnapshot(await analyticsApi.fetchOperationalSnapshot());
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const report = useMemo(() => {
    const vehicles = snapshot?.vehicles || [];
    const rawBookings = snapshot?.bookings || [];
    const rawMaintenance = snapshot?.maintenance || [];

    const inRange = (dateStr) => {
      if (!fromDate && !toDate) return true;
      if (!dateStr) return false;
      if (fromDate && dateStr < fromDate) return false;
      if (toDate && dateStr > toDate) return false;
      return true;
    };

    const bookings = rawBookings.filter((b) => inRange(b.startDate || b.createdAt?.slice(0, 10)));
    const maintenance = rawMaintenance.filter((m) => inRange(m.scheduledDate));

    const billedBookings = bookings.filter((b) => b.totalAmount != null && b.status !== 'CANCELLED');
    const totalBookingValue = billedBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    const maintenanceCostItems = maintenance.filter((m) => m.cost != null);
    const totalMaintenanceCost = maintenanceCostItems.reduce((sum, m) => sum + Number(m.cost || 0), 0);

    const utilizationPct =
      vehicles.length > 0
        ? Math.round((vehicles.filter((v) => v.status === 'BOOKED').length / vehicles.length) * 100)
        : null;

    const byCategoryMap = vehicles.reduce((acc, v) => {
      const key = v.type || 'Unspecified';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    const categoryData = Object.entries(byCategoryMap).map(([category, count]) => ({ category, count }));

    const bookingStatusData = [
      { status: 'CONFIRMED', count: bookings.filter((b) => b.status === 'CONFIRMED').length },
      { status: 'ACTIVE', count: bookings.filter((b) => b.status === 'ACTIVE').length },
      { status: 'COMPLETED', count: bookings.filter((b) => b.status === 'COMPLETED').length },
      { status: 'CANCELLED', count: bookings.filter((b) => b.status === 'CANCELLED').length },
    ];

    return {
      vehiclesCount: vehicles.length,
      bookingsCount: bookings.length,
      maintenanceCount: maintenance.length,
      utilizationPct,
      hasRevenueData: billedBookings.length > 0,
      totalBookingValue,
      hasMaintCostData: maintenanceCostItems.length > 0,
      totalMaintenanceCost,
      categoryData,
      bookingStatusData,
    };
  }, [snapshot, fromDate, toDate]);

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Computed directly from real MySQL vehicle, booking, and maintenance APIs."
      />

      <div className="card toolbar">
        <div className="toolbar-group">
          <div className="form-field">
            <label htmlFor="r-from">From Date</label>
            <input id="r-from" type="date" className="input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="r-to">To Date</label>
            <input id="r-to" type="date" className="input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          {(fromDate || toDate) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setFromDate(''); setToDate(''); }}>
              Clear Dates
            </button>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Fleet Utilization"
          value={report.utilizationPct !== null ? `${report.utilizationPct}%` : 'Not available'}
          meta={`${report.vehiclesCount} vehicles registered`}
        />
        <StatCard
          label="Booking Volume"
          value={report.bookingsCount}
          meta="Filtered booking records"
        />
        <StatCard
          label="Booked Value (INR)"
          value={report.hasRevenueData ? formatINR(report.totalBookingValue) : 'Not available'}
          meta="Sum of priced non-cancelled bookings"
        />
        <StatCard
          label="Maintenance Spend (INR)"
          value={report.hasMaintCostData ? formatINR(report.totalMaintenanceCost) : 'Not available'}
          meta={`${report.maintenanceCount} maintenance records`}
        />
      </div>

      <div className="charts-grid">
        <ChartContainer
          title="Fleet Composition by Category"
          subtitle="Registered vehicles grouped by category"
          empty={report.categoryData.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="category" stroke="var(--text-muted)" fontSize={12} />
              <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Booking Activity by Status"
          subtitle="Operational distribution in selected window"
          empty={report.bookingsCount === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.bookingStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="status" stroke="var(--text-muted)" fontSize={12} />
              <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
              <Tooltip />
              <Bar dataKey="count" fill="var(--success)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>
    </div>
  );
}
