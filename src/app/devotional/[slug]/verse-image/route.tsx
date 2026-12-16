import { ImageResponse } from "next/og";
import { getDevotionalBySlug } from "@/content";

export const size = { width: 1080, height: 1080 };

/**
 * A dedicated, downloadable Scripture graphic — square format for
 * Instagram feed/stories — distinct from opengraph-image.tsx, which is
 * a passive link-preview card search engines and chat apps fetch. This
 * route is what the reader's "Download Verse Image" button links to
 * directly, carrying the actual verse text rather than just the title.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await getDevotionalBySlug(slug);

  if (!d) {
    return new Response("Not found", { status: 404 });
  }

  const image = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "100px",
          backgroundColor: "#15140F",
          backgroundImage:
            "radial-gradient(130% 90% at 50% 100%, rgba(184,146,75,0.3) 0%, rgba(184,146,75,0.04) 40%, transparent 65%)",
        }}
      >
        <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, color: "#C9A568", fontWeight: 600 }}>
          THE WORD OF THE DAY
        </div>

        <div style={{ display: "flex", width: 72, height: 2, backgroundColor: "#C9A568", margin: "40px 0" }} />

        <div
          style={{
            display: "flex",
            textAlign: "center",
            fontSize: d.scriptureText.length > 160 ? 40 : 52,
            lineHeight: 1.35,
            color: "#F7F3EC",
            fontStyle: "italic",
            maxWidth: 820,
          }}
        >
          “{d.scriptureText}”
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 48,
            fontSize: 26,
            letterSpacing: 3,
            color: "#C9A568",
          }}
        >
          {d.scriptureReference.toUpperCase()} — KJV
        </div>
      </div>
    ),
    { ...size }
  );

  // Browsers only honor Content-Disposition for a direct navigation/
  // download, not an <img> preview — DevotionalActions.tsx's button uses
  // a plain anchor with `download`, which this header names correctly.
  image.headers.set("Content-Disposition", `inline; filename="${slug}-verse.png"`);
  return image;
}
