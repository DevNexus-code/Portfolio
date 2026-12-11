export default function InternshipDetailLoading() {
  return (
    <div className="min-h-screen bg-[#080B12] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8 animate-pulse">
        <div className="h-8 w-40 rounded bg-white/10" />
        <div className="h-36 w-full rounded-2xl border border-white/10 bg-[#101622]" />
        <div className="h-44 w-full rounded-2xl border border-white/10 bg-[#101622]" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-60 rounded-2xl border border-white/10 bg-[#101622]" />
          <div className="h-60 rounded-2xl border border-white/10 bg-[#101622]" />
          <div className="h-60 rounded-2xl border border-white/10 bg-[#101622]" />
        </div>
      </div>
    </div>
  );
}
