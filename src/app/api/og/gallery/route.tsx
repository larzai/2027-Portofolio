import { ImageResponse } from "next/og";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const MAX_OG_BYTES = 400 * 1024;

export async function GET() {
  const headers = {
    "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
  };

  try {
    const response = await fetch(PROJECT_URL, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to fetch gallery data");
    }

    const data = await response.json();
    const total = Array.isArray(data) ? data.length : 0;

    const imageResponse = new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "65px",
            background: "#142f35",
            color: "#ffffff",
            fontFamily: "sans-serif",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: "-100px",
              top: "-180px",
              width: "600px",
              height: "600px",
              borderRadius: "50%",
              border: "1px solid #42646a",
              display: "flex",
            }}
          />

          <div
            style={{
              position: "absolute",
              right: "0",
              top: "0",
              width: "450px",
              height: "450px",
              borderRadius: "50%",
              border: "1px solid #42646a",
              display: "flex",
            }}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              zIndex: 1,
            }}
          >
            <span
              style={{
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: 5,
              }}
            >
              RIFALDO SAPUTRA
            </span>

            <span
              style={{
                fontSize: 18,
                color: "#a4c0c4",
                letterSpacing: 3,
              }}
            >
              PERSONAL PORTFOLIO
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              zIndex: 1,
            }}
          >
            <span
              style={{
                fontSize: 20,
                color: "#a4c0c4",
                letterSpacing: 6,
                marginBottom: 15,
              }}
            >
              CREATIVE COLLECTION
            </span>

            <span
              style={{
                fontSize: 112,
                fontWeight: 800,
                letterSpacing: -5,
                lineHeight: 1,
              }}
            >
              GALLERY.
            </span>

            <span
              style={{
                fontSize: 25,
                color: "#b4cbd0",
                marginTop: 25,
              }}
            >
              A collection of my creative works and explorations.
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              borderTop: "1px solid #42646a",
              paddingTop: 25,
              zIndex: 1,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: 16,
                  color: "#a4c0c4",
                  letterSpacing: 3,
                }}
              >
                TOTAL COLLECTION
              </span>

              <span
                style={{
                  fontSize: 48,
                  fontWeight: 700,
                }}
              >
                {total} WORKS
              </span>
            </div>

            <span
              style={{
                fontSize: 20,
                color: "#a4c0c4",
              }}
            >
              www.rifaldo.my.id
            </span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers,
      }
    );

    const buffer = Buffer.from(await imageResponse.arrayBuffer());
    if (buffer.byteLength > MAX_OG_BYTES) {
      return new Response("OG image exceeds 400KB limit", { status: 500 });
    }

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(buffer.byteLength),
        ...headers,
      },
    });
  } catch (error) {
    console.error("Gallery OG Error:", error);

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#142f35",
            color: "white",
            fontSize: 60,
          }}
        >
          RIFALDO — GALLERY
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers,
      }
    );
  }
}
