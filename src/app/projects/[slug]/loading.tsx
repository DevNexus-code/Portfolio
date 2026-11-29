export default function ProjectCaseStudyLoading() {
  return (
    <div className="min-h-screen bg-[#080B12] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl animate-pulse space-y-6">
        <div className="h-8 w-36 rounded-md bg-white/10" />
        <div className="h-12 w-3/4 rounded-lg bg-white/10" />
        <div className="h-6 w-2/3 rounded bg-white/5" />
        <div className="grid gap-6 pt-6 lg:grid-cols-12">
          <div className="h-64 rounded-xl bg-white/5 lg:col-span-8" />
          <div className="h-64 rounded-xl bg-white/5 lg:col-span-4" />
        </div>
      </div>
    </div>
  );
}
