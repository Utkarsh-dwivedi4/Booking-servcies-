export default function StatCard({ label, value, meta, icon: Icon, accent }) {
  return (
    <div
      className="stat-card"
      style={accent ? { '--stat-accent': accent } : undefined}
    >
      <div className="stat-header">
        <span>{label}</span>
        {Icon && (
          <div
            className="stat-icon"
            style={accent ? { color: accent, background: `${accent}14` } : undefined}
          >
            <Icon size={17} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {meta && <div className="stat-meta">{meta}</div>}
    </div>
  );
}
