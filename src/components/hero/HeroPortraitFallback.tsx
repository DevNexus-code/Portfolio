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
      <div className="nexus-float-slow relative z-10 h-[96%] w-[94%]">
        <Image
          src={imageSrc}
          alt={portraitAlt}
          fill
          priority
          unoptimized={isLocalApi}
          sizes="(max-width: 768px) 90vw, 520px"
          className="object-contain object-bottom drop-shadow-[0_26px_44px_rgba(57,221,245,0.24)]"
        />
      </div>
    </div>
  );
}
