export default function LibraryLoading() {
  return (
    <div className="min-h-screen bg-[#080B12] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
        <div className="h-8 w-36 rounded bg-white/10" />
        <div className="h-10 w-72 rounded bg-white/10" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-64 rounded-2xl border border-white/10 bg-[#101622]" />
          <div className="h-64 rounded-2xl border border-white/10 bg-[#101622]" />
          <div className="h-64 rounded-2xl border border-white/10 bg-[#101622]" />
        </div>
      </div>
    </div>
  );
}
