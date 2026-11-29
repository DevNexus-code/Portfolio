import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: "6px",
          color: "#39DDF5",
          fontSize: 18,
          fontWeight: 700,
        }}
      >
        GS
      </div>
    ),
    {
      ...size,
    }
  );
}
