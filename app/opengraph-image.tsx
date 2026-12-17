import { ImageResponse } from "next/og";

export const alt =
  "RailTrack India — Live Train Running Status & Indian Railway Enquiry";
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
          padding: "64px 72px",
          background: "linear-gradient(135deg, #14213D 0%, #0B1324 100%)",
          color: "#F4EDE0",
          fontFamily: "sans-serif",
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
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "#FF6B58",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 900,
              color: "#FFFFFF",
            }}
          >
            RT
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: "28px", fontWeight: 800, letterSpacing: "-0.02em" }}>
            <span>RailTrack</span>
            <span style={{ color: "#FF6B58", marginLeft: "8px" }}>India</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
            }}
          >
            Live Train Running Status & Indian Railway Enquiry
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "rgba(244, 237, 224, 0.82)",
              lineHeight: 1.4,
            }}
          >
            Real-time train locations, station boards, corridor timetables, PNR enquiry & bilingual Hindi/English assistant.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(244, 237, 224, 0.18)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "rgba(244, 237, 224, 0.72)",
          }}
        >
          <span>railtrackindia.vercel.app</span>
          <span style={{ color: "#FF6B58", fontWeight: 700 }}>
            Observed vs Scheduled Transparency
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
