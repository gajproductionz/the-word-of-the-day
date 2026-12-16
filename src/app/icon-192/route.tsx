import { ImageResponse } from "next/og";

export const size = { width: 192, height: 192 };

/** Same mark as icon-512/route.tsx, smaller — see that file for the rationale. */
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
