const STATUS_TONE = {
  AVAILABLE: 'success',
  CONFIRMED: 'info',
  ACTIVE: 'warning',
  BOOKED: 'warning',
  IN_PROGRESS: 'warning',
  SCHEDULED: 'info',
  COMPLETED: 'success',
  MAINTENANCE: 'danger',
  CANCELLED: 'neutral',
  ADMIN: 'info',
  USER: 'neutral',
};

export default function StatusBadge({ status }) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const tone = STATUS_TONE[normalized] || 'neutral';
  return <span className={`status-badge ${tone}`}>{normalized.replace('_', ' ')}</span>;
}
