export default function PortalLoading() {
  return (
    <div
      className="space-y-4 py-2"
      role="status"
      aria-label="Wczytywanie zawartości"
    >
      <div className="h-9 w-52 animate-pulse rounded-xl bg-hover" />
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <div className="h-36 animate-pulse rounded-[20px] border border-rule bg-hover" />
        <div className="h-36 animate-pulse rounded-[20px] border border-rule bg-hover" />
      </div>
      <div className="h-24 animate-pulse rounded-[20px] border border-rule bg-hover" />
    </div>
  );
}
