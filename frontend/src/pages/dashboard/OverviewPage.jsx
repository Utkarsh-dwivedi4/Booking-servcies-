import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { Car, CheckCircle2, CalendarClock, Wrench, TrendingUp, ArrowRight, Plus } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { useAuth } from '../../context/AuthContext';
import { formatDateIST, formatINR, formatIndianNumber, getErrorMessage, getTodayISTLabel } from '../../utils/formatters';
import StatCard from '../../components/common/StatCard';
import ChartContainer from '../../components/common/ChartContainer';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';

const CHART_PALETTE = ['#4E937A', '#E4A853', '#D16B5A', '#5B8DB3', '#8B7EC8'];

const tooltipStyle = {
  background: 'var(--bg-surface)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 6,
  fontSize: '0.8rem',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
};

export default function OverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSnapshot = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const snapshot = await analyticsApi.fetchOperationalSnapshot();
      setData(snapshot);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load fleet overview'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
    const onFocus = () => loadSnapshot(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const stats = useMemo(() => {
    const vehicles = data?.vehicles || [];
    const bookings = data?.bookings || [];
    const maintenance = data?.maintenance || [];

    const totalVehicles = vehicles.length;
    const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE').length;
    const bookedVehicles = vehicles.filter((v) => v.status === 'BOOKED').length;
    const maintenanceVehicles = vehicles.filter((v) => v.status === 'MAINTENANCE').length;

    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'ACTIVE').length;
    const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED').length;

    const utilizationPct = totalVehicles > 0 ? Math.round((bookedVehicles / totalVehicles) * 100) : null;

    const fleetDistribution = [
      { name: 'Available', value: availableVehicles },
      { name: 'Booked', value: bookedVehicles },
      { name: 'Maintenance', value: maintenanceVehicles },
    ].filter((d) => d.value > 0);

    const bookingDistribution = [
      { status: 'Confirmed', count: bookings.filter((b) => b.status === 'CONFIRMED').length },
      { status: 'Active', count: bookings.filter((b) => b.status === 'ACTIVE').length },
      { status: 'Completed', count: bookings.filter((b) => b.status === 'COMPLETED').length },
      { status: 'Cancelled', count: cancelledBookings },
    ];

    return {
      totalVehicles, availableVehicles, bookedVehicles, maintenanceVehicles,
      totalBookings, confirmedBookings, cancelledBookings, utilizationPct,
      fleetDistribution, bookingDistribution,
      recentBookings: bookings.slice(0, 6),
    };
  }, [data]);

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={loadSnapshot} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Dashboard Hero */}
      <div className="dashboard-hero">
        <div>
          <p className="dashboard-greeting">Welcome back, {user?.username || 'Operator'}</p>
          <h1 className="dashboard-heading">Fleet Operations</h1>
          <p className="page-subtitle" style={{ marginTop: 6 }}>
            Live metrics from DriveEase microservices · {getTodayISTLabel()}
          </p>
        </div>
        <div className="page-actions">
          <Link to="/bookings" className="btn btn-primary">
            <Plus size={16} /> New Booking
          </Link>
          <Link to="/vehicles" className="btn btn-secondary">
            Manage Fleet
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <StatCard
          label="Total Fleet"
          value={formatIndianNumber(stats.totalVehicles)}
          meta={`${stats.availableVehicles} available · ${stats.bookedVehicles} booked`}
          icon={Car}
          accent="#2D5A3D"
        />
        <StatCard
          label="Available"
          value={formatIndianNumber(stats.availableVehicles)}
          meta="Ready for dispatch"
          icon={CheckCircle2}
          accent="#2D7A4F"
        />
        <StatCard
          label="Active Bookings"
          value={formatIndianNumber(stats.confirmedBookings)}
          meta={`${stats.totalBookings} total · ${stats.cancelledBookings} cancelled`}
          icon={CalendarClock}
          accent="#B8860B"
        />
        <StatCard
          label="Maintenance"
          value={formatIndianNumber(stats.maintenanceVehicles)}
          meta="Vehicles in service"
          icon={Wrench}
          accent="#C23B22"
        />
        <StatCard
          label="Utilization"
          value={stats.utilizationPct !== null ? `${stats.utilizationPct}%` : '—'}
          meta="Booked vs total fleet"
          icon={TrendingUp}
          accent="#2E6B8A"
        />
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <ChartContainer
          title="Fleet Status"
          subtitle="Vehicle distribution across operational states"
          empty={stats.fleetDistribution.length === 0}
          emptyMessage="No vehicles registered yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={stats.fleetDistribution}
                dataKey="value"
                nameKey="name"
                innerRadius={54}
                outerRadius={88}
                paddingAngle={3}
                strokeWidth={0}
              >
                {stats.fleetDistribution.map((entry, idx) => (
                  <Cell key={entry.name} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Booking Activity"
          subtitle="Distribution by booking lifecycle status"
          empty={stats.totalBookings === 0}
          emptyMessage="No bookings recorded yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.bookingDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="status" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--bg-hover)' }} />
              <Bar dataKey="count" fill="#4E937A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Recent Bookings */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="toolbar">
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Bookings</h3>
            <p className="page-subtitle">Latest booking records from MySQL</p>
          </div>
          <Link to="/bookings" className="btn btn-ghost btn-sm">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {stats.recentBookings.length === 0 ? (
          <p className="page-subtitle">No bookings created yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Location</th>
                  <th>Dates</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td><strong>#{b.id}</strong></td>
                    <td>{b.customerName}</td>
                    <td><strong>{b.vehicleNumber}</strong></td>
                    <td>{b.pickupLocation}</td>
                    <td>
                      {b.startDate ? `${formatDateIST(b.startDate)} – ${formatDateIST(b.endDate || b.startDate)}` : '—'}
                    </td>
                    <td>{b.totalAmount != null ? formatINR(b.totalAmount) : '—'}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
