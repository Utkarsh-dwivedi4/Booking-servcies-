export default function LoadingSkeleton({ rows = 5 }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="skeleton" style={{ height: 22, width: '35%' }} />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 38, width: '100%' }} />
      ))}
    </div>
  );
}
