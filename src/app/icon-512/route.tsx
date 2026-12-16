import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };

/**
 * The PWA manifest's app icon — a simple warm-light mark (no letterform,
 * no font loading needed) consistent with the site's "light as the
 * metaphor for God's presence" visual language. Kept well inside a safe
 * center zone so it survives being cropped to a circle/rounded-square by
 * Android's maskable-icon handling.
 */
export async function GET() {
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
            width: "46%",
            height: "46%",
            borderRadius: "50%",
            backgroundImage: "radial-gradient(circle, #e7c884 0%, #c9a568 45%, #8a6a35 100%)",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
