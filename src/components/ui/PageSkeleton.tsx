export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Sayfa yükleniyor">
      <div className="space-y-2">
        <div className="h-3 w-24 rounded-full bg-[var(--bg-muted)]" />
        <div className="h-8 w-52 rounded-xl bg-[var(--bg-muted)]" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="h-32 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
        <div className="h-32 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
        <div className="h-32 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hidden lg:block" />
      </div>
      <div className="h-56 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
    </div>
  )
}
