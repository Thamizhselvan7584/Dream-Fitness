export default function PageSkeleton() {
  return (
    <div className="skeleton-shell" aria-busy="true" aria-label="Loading page">
      <div className="skeleton-bar skeleton-title" />
      <div className="skeleton-grid">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
      <div className="skeleton-card skeleton-wide" />
    </div>
  );
}
