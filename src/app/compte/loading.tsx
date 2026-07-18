export default function CompteLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Chargement de l'espace client">
      <div className="gr-skeleton h-10 w-48 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="gr-skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="gr-skeleton h-64 rounded-2xl" />
    </div>
  );
}
