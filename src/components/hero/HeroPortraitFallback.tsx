import Image from "next/image";

interface HeroPortraitFallbackProps {
  portraitUrl: string | null;
  portraitAlt: string;
}

export function HeroPortraitFallback({
  portraitUrl,
  portraitAlt,
}: HeroPortraitFallbackProps) {
  const imageSrc = portraitUrl || "/api/portrait";
  const isLocalApi = imageSrc.startsWith("/api/");

  return (
    <div className="relative flex h-full w-full items-end justify-center">
      {/* Subtle floating transparent 3D cutout portrait — no rectangular background or label */}
      <div className="nexus-float-slow relative z-10 h-[92%] w-[90%]">
        <Image
          src={imageSrc}
          alt={portraitAlt}
          fill
          priority
          unoptimized={isLocalApi}
          sizes="(max-width: 768px) 85vw, 420px"
          className="object-contain object-bottom drop-shadow-[0_24px_38px_rgba(57,221,245,0.22)]"
        />
      </div>
    </div>
  );
}
