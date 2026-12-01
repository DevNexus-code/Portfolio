import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

function loadPortraitDataUrl(): string | null {
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "images",
      "portrait-cutout.png"
    );
    const bytes = readFileSync(filePath);
    return `data:image/png;base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export default function Icon() {
  const portraitSrc = loadPortraitDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#080B12",
          border: "2px solid #39DDF5",
          borderRadius: "9999px",
          overflow: "hidden",
        }}
      >
        {portraitSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portraitSrc}
            alt="GS"
            width={32}
            height={32}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ color: "#39DDF5", fontSize: 14, fontWeight: 700 }}>
            GS
          </span>
        )}
      </div>
    ),
    {
      ...size,
    }
  );
}
