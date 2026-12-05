import { ImageResponse } from "next/og";

export const alt = "Oko Victor — aspiring backend developer";
export const size = { width: 1200, height: 630 };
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
          justifyContent: "center",
          padding: "80px",
          color: "white",
          background: "linear-gradient(135deg, #080817 0%, #17102f 100%)",
        }}
      >
        <div style={{ color: "#a78bfa", fontSize: 28, letterSpacing: 8 }}>
          PORTFOLIO
        </div>
        <div style={{ marginTop: 28, fontSize: 76, fontWeight: 700 }}>
          Oko Victor
        </div>
        <div style={{ marginTop: 20, color: "#d1d5db", fontSize: 36 }}>
          Aspiring Backend Developer
        </div>
        <div style={{ marginTop: 16, color: "#9ca3af", fontSize: 28 }}>
          Python · Go · Problem solving
        </div>
      </div>
    ),
    size
  );
}
