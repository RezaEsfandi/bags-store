export default function Loading() {
  return (
    <div
      className="container-lila page-container"
      role="status"
      aria-label="در حال بارگذاری"
    >
      <div className="skeleton skeleton-title" />
      <div className="product-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="skeleton skeleton-product" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <span className="sr-only">کیف‌ها توی راهن…</span>
    </div>
  )
}
