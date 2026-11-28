import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="card empty-state">
      <Inbox size={32} style={{ color: 'var(--text-muted)' }} />
      <h3>{title}</h3>
      {description && <p className="page-subtitle">{description}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
