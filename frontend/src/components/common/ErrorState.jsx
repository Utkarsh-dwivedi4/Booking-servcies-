import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ message = 'Failed to load data from backend', onRetry }) {
  return (
    <div className="card empty-state">
      <AlertTriangle size={32} style={{ color: 'var(--danger)' }} />
      <h3>Unable to load data</h3>
      <p className="page-subtitle">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry} style={{ marginTop: 8 }}>
          <RefreshCw size={15} />
          Retry
        </button>
      )}
    </div>
  );
}
