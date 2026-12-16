import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS "Add to Home Screen" icon — same mark as the PWA manifest's icon-192/512. */
export default function AppleIcon() {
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
            width: "50%",
            height: "50%",
            borderRadius: "50%",
            backgroundImage: "radial-gradient(circle, #e7c884 0%, #c9a568 45%, #8a6a35 100%)",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
