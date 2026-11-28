export default function ChartContainer({ title, subtitle, children, empty, emptyMessage = 'Not enough data to render chart' }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{title}</h3>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {empty ? (
        <div className="empty-state" style={{ padding: '28px 12px' }}>
          <p className="page-subtitle">{emptyMessage}</p>
        </div>
      ) : (
        <div style={{ width: '100%', height: 260 }}>{children}</div>
      )}
    </div>
  );
}
