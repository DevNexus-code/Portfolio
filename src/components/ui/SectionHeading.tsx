interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: SectionHeadingProps) {
  const cleanEyebrow = eyebrow.replace(/^\d{2}\s*\/\/\s*/i, "");
  return (
    <div className="max-w-3xl">
      <p className="font-mono-tech text-xs font-medium uppercase tracking-[0.2em] text-[#39DDF5]">
        {cleanEyebrow}
      </p>
      <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F4F7FB] sm:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-sm leading-relaxed text-[#9AA7B8] sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
