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
          borderRadius: "8px",
          background: "#14213D",
          color: "#FF6B58",
          fontSize: "16px",
          fontWeight: 900,
          fontFamily: "sans-serif",
        }}
      >
        R
      </div>
    ),
    {
      ...size,
    }
  );
}
