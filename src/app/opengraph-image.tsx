import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "#080B12",
          color: "#F4F7FB",
          border: "1px solid rgba(57, 221, 245, 0.25)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "44px",
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "10px",
              border: "2px solid #39DDF5",
              color: "#39DDF5",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            GS
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: "#F4F7FB",
            }}
          >
            GOKULPRASANTH S
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: 20,
              letterSpacing: "0.2em",
              color: "#39DDF5",
            }}
          >
            FULL STACK DEVELOPER
          </div>
          <div
            style={{
              fontSize: 60,
              fontWeight: 700,
              lineHeight: 1.1,
              color: "#F4F7FB",
            }}
          >
            GOKULPRASANTH S
          </div>
          <div
            style={{
              fontSize: 26,
              color: "#9AA7B8",
            }}
          >
            Python | MERN | Web Development · Cybersecurity
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 18,
            color: "#9AA7B8",
            borderTop: "1px solid rgba(148, 179, 214, 0.2)",
            paddingTop: "24px",
          }}
        >
          <span>Bengaluru, Karnataka, India, 560100</span>
          <span style={{ color: "#9270FF" }}>Next.js · Python · MERN · TypeScript</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
