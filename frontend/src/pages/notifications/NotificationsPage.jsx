import { useEffect, useMemo, useState } from 'react';
import { Bell, Wrench, CalendarClock } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { formatDateIST, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';

export default function NotificationsPage() {
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setSnapshot(await analyticsApi.fetchOperationalSnapshot());
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load operational alerts'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const alerts = useMemo(() => {
    if (!snapshot) return [];
    const list = [];
    snapshot.vehicles
      .filter((v) => v.status === 'MAINTENANCE')
      .forEach((v) => {
        list.push({
          id: `veh-${v.id}`,
          title: `Vehicle ${v.vehicleNumber} is under maintenance`,
          detail: `${v.type} is unavailable for booking until servicing completes.`,
          status: 'MAINTENANCE',
          kind: 'maintenance',
        });
      });

    snapshot.maintenance
      .filter((m) => m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS')
      .forEach((m) => {
        list.push({
          id: `maint-${m.id}`,
          title: `${m.serviceType} · ${m.vehicleNumber}`,
          detail: `Scheduled for ${formatDateIST(m.scheduledDate)}${m.serviceCenter ? ` at ${m.serviceCenter}` : ''}.`,
          status: m.status,
          kind: 'maintenance',
        });
      });

    snapshot.bookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'ACTIVE')
      .forEach((b) => {
        list.push({
          id: `book-${b.id}`,
          title: `Booking #${b.id} · ${b.vehicleNumber} (${b.customerName})`,
          detail: `Pickup at ${b.pickupLocation}${b.startDate ? ` · ${formatDateIST(b.startDate)}` : ''}.`,
          status: b.status,
          kind: 'booking',
        });
      });

    return list;
  }, [snapshot]);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title="Operational Alerts"
        subtitle="Derived strictly from live vehicle maintenance and active booking records."
      />

      {alerts.length === 0 ? (
        <EmptyState
          title="No active operational alerts"
          description="All vehicles are idle or completed, with no pending maintenance or open bookings."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {alerts.map((item) => (
            <div key={item.id} className="card toolbar">
              <div className="toolbar-group">
                <div className="stat-icon">
                  {item.kind === 'maintenance' ? <Wrench size={16} /> : item.kind === 'booking' ? <CalendarClock size={16} /> : <Bell size={16} />}
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>{item.title}</div>
                  <div className="page-subtitle">{item.detail}</div>
                </div>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
