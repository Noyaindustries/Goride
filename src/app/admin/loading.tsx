export default function AdminLoading() {
  return (
    <div className="admin-loading space-y-6 p-4 sm:p-6" aria-busy="true" aria-label="Chargement admin">
      <div className="gr-skeleton h-12 w-64 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="gr-skeleton h-28 rounded-xl" />
        ))}
      </div>
      <div className="gr-skeleton h-80 rounded-xl" />
    </div>
  );
}
