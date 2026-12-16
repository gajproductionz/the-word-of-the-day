import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Browser tab favicon — same mark as the PWA manifest's icon-192/512. */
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
          backgroundColor: "#15140F",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "60%",
            height: "60%",
            borderRadius: "50%",
            backgroundImage: "radial-gradient(circle, #e7c884 0%, #c9a568 45%, #8a6a35 100%)",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
