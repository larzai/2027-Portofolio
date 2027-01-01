import { ImageResponse } from "next/og";
import fs from "node:fs/promises";
import path from "node:path";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const BG_IMAGE_URL = "https://www.rifaldo.my.id/assets/og-gallery-bg.png";
const LOCAL_BG_RELATIVE = "public/assets/og-gallery-bg.png";
const MAX_OG_BYTES = 400 * 1024;
const FETCH_TIMEOUT_MS = 5000;

interface MediaItem {
  type?: string;
  url?: string;
}

interface GalleryItem {
  id: string;
  title: string;
  type?: string;
  date?: string;
  media?: MediaItem[];
}

interface InteractionRow {
  project_id: string | null;
  reaction: string | null;
  share: boolean | null;
}

const MONTH_MAP: Record<string, number> = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
  january: 0,
  february: 1,
  march: 2,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  october: 9,
  december: 11,
};

function parseIndoDate(dateStr?: string): number {
  if (!dateStr || typeof dateStr !== "string") return 0;
  const parts = dateStr.trim().toLowerCase().split(/\s+/);
  if (parts.length !== 3) {
    const parsed = Date.parse(dateStr);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  const day = Number.parseInt(parts[0], 10);
  const month = MONTH_MAP[parts[1]];
  const year = Number.parseInt(parts[2], 10);

  if (Number.isNaN(day) || month === undefined || Number.isNaN(year)) {
    const parsed = Date.parse(dateStr);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  return new Date(year, month, day).getTime();
}

function getFirstImageUrl(item?: GalleryItem | null): string | null {
  if (!item || !Array.isArray(item.media)) return null;
  const img = item.media.find(
    (m) =>
      m &&
      m.type === "image" &&
      typeof m.url === "string" &&
      (m.url.startsWith("https://") || m.url.startsWith("http://"))
  );
  return img?.url ?? null;
}

async function resolveBackgroundSrc(): Promise<string> {
  try {
    const localPath = path.join(process.cwd(), LOCAL_BG_RELATIVE);
    const buf = await fs.readFile(localPath);
    const ext = path.extname(localPath).toLowerCase();
    const mime =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".webp"
          ? "image/webp"
          : "image/png";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return BG_IMAGE_URL;
  }
}

function truncate(text: string, max = 32): string {
  if (!text) return "-";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export async function GET() {
  const headers = {
    "Cache-Control": "no-store, must-revalidate",
  };

  let total = 0;
  let popularProject: GalleryItem | null = null;
  let latestProject: GalleryItem | null = null;
  let popularScore = 0;
  let popularImage: string | null = null;
  let latestImage: string | null = null;

  const bgSrc = await resolveBackgroundSrc();

  try {
    const galleryRes = await fetch(PROJECT_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (galleryRes.ok) {
      const rawData = await galleryRes.json();
      const projects: GalleryItem[] = Array.isArray(rawData) ? rawData : [];
      total = projects.length;

      const sortedByDate = [...projects].sort(
        (a, b) => parseIndoDate(b.date) - parseIndoDate(a.date)
      );
      latestProject = sortedByDate[0] ?? null;

      try {
        const { data: interactionsData, error: interactionsError } = await supabase
          .from("interactions")
          .select("project_id, reaction, share");

        const scoreMap: Record<string, number> = {};
        if (!interactionsError && Array.isArray(interactionsData)) {
          for (const row of interactionsData as InteractionRow[]) {
            if (!row.project_id) continue;
            const points = (row.reaction ? 1 : 0) + (row.share === true ? 1 : 0);
            if (points > 0) {
              scoreMap[row.project_id] = (scoreMap[row.project_id] || 0) + points;
            }
          }
        }

        for (const project of projects) {
          const score = scoreMap[project.id] || 0;
          if (score > popularScore) {
            popularScore = score;
            popularProject = project;
          }
        }
      } catch (dbErr) {
        console.error("OG Supabase error:", dbErr);
      }

      if (!popularProject) {
        popularProject = latestProject;
      }

      popularImage = getFirstImageUrl(popularProject);
      latestImage = getFirstImageUrl(latestProject);
    }
  } catch (fetchErr) {
    console.error("OG Gallery fetch error:", fetchErr);
  }

  // Rasio 3:4 (lebar 210px, tinggi 280px)
  const boxW = 210;
  const boxH = 280;

  const renderCard = (options: { includeBg: boolean; includePreviews: boolean }) =>
    new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            position: "relative",
            overflow: "hidden",
            background: "#f4f7f8",
            color: "#1e293b",
            fontFamily: "sans-serif",
          }}
        >
          {/* Background murni full 1200x630 tanpa padding atau pengaruh layout */}
          {options.includeBg && (
            <img
              src={bgSrc}
              alt="Gallery background"
              width={1200}
              height={630}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "1200px",
                height: "630px",
                objectFit: "cover",
              }}
            />
          )}

          {/* Layer konten utama */}
          <div
            style={{
              width: "1200px",
              height: "630px",
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "42px 52px",
              position: "relative",
            }}
          >
            {/* Kolom Kiri */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                width: "605px",
                height: "100%",
                paddingRight: "20px",
              }}
            >
              {/* Header & Judul */}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    letterSpacing: "3px",
                    color: "#334155",
                    marginBottom: "6px",
                  }}
                >
                  RIFALDO SAPUTRA
                </span>

                <span
                  style={{
                    fontSize: "78px",
                    fontWeight: 800,
                    letterSpacing: "-4px",
                    lineHeight: 0.95,
                    color: "#1e293b",
                  }}
                >
                  GALLERY.
                </span>

                <span
                  style={{
                    fontSize: "17px",
                    color: "#334155",
                    marginTop: "8px",
                  }}
                >
                  Kumpulan karya, desain, tulisan, & eksplorasi kreatif.
                </span>
              </div>

              {/* Kartu Terpopuler #1, Terbaru #1, lalu Collection di bawahnya */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {/* Terpopuler #1 */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    background: "rgba(255, 255, 255, 0.92)",
                    border: "1px solid #cbd5e1",
                    borderRadius: "15px",
                    padding: "12px 18px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "3px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        letterSpacing: "1.5px",
                        color: "#92400e",
                      }}
                    >
                      TERPOPULER #1
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>
                      {popularScore > 0 ? `${popularScore} interaksi` : "Unggulan"}
                    </span>
                  </div>
                  <span style={{ fontSize: "20px", fontWeight: 700, color: "#1e293b" }}>
                    {truncate(popularProject?.title || "Belum ada data", 32)}
                  </span>
                </div>

                {/* Terbaru #1 */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    background: "rgba(255, 255, 255, 0.92)",
                    border: "1px solid #cbd5e1",
                    borderRadius: "15px",
                    padding: "12px 18px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "3px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        letterSpacing: "1.5px",
                        color: "#115e59",
                      }}
                    >
                      TERBARU #1
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}>
                      {latestProject?.date || "-"}
                    </span>
                  </div>
                  <span style={{ fontSize: "20px", fontWeight: 700, color: "#1e293b" }}>
                    {truncate(latestProject?.title || "Belum ada data", 32)}
                  </span>
                </div>

                {/* Collection di bawah Terpopuler & Terbaru dengan ukuran tegas */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "rgba(255, 255, 255, 0.94)",
                    border: "1px solid #cbd5e1",
                    borderRadius: "15px",
                    padding: "12px 18px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      letterSpacing: "1.5px",
                      color: "#334155",
                    }}
                  >
                    TOTAL COLLECTION
                  </span>
                  <span
                    style={{
                      fontSize: "28px",
                      fontWeight: 800,
                      letterSpacing: "-0.5px",
                      color: "#1e293b",
                    }}
                  >
                    {total} WORKS
                  </span>
                </div>
              </div>

              <span style={{ fontSize: "14px", fontWeight: 600, color: "#dfe1e5" }}>
                www.rifaldo.my.id/gallery
              </span>
            </div>

            {/* Kolom Kanan: 2 Box Rasio 3:4 (Terpopuler & Terbaru) */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "18px",
              }}
            >
              {/* Box 3:4 Terpopuler */}
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  width: `${boxW}px`,
                  height: `${boxH}px`,
                  borderRadius: "18px",
                  overflow: "hidden",
                  background: "rgba(255, 255, 255, 0.88)",
                  border: "1px solid #cbd5e1",
                }}
              >
                {options.includePreviews && popularImage ? (
                  <img
                    src={popularImage}
                    alt={popularProject?.title || "Terpopuler"}
                    width={boxW}
                    height={boxH}
                    style={{
                      width: `${boxW}px`,
                      height: `${boxH}px`,
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                      height: "100%",
                      color: "#334155",
                      fontSize: "15px",
                      fontWeight: 600,
                    }}
                  >
                    Terpopuler
                  </div>
                )}
                <div
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    display: "flex",
                    background: "rgba(255, 255, 255, 0.94)",
                    color: "#1e293b",
                    padding: "5px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  TERPOPULER
                </div>
              </div>

              {/* Box 3:4 Terbaru */}
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  width: `${boxW}px`,
                  height: `${boxH}px`,
                  borderRadius: "18px",
                  overflow: "hidden",
                  background: "rgba(255, 255, 255, 0.88)",
                  border: "1px solid #cbd5e1",
                }}
              >
                {options.includePreviews && latestImage ? (
                  <img
                    src={latestImage}
                    alt={latestProject?.title || "Terbaru"}
                    width={boxW}
                    height={boxH}
                    style={{
                      width: `${boxW}px`,
                      height: `${boxH}px`,
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                      height: "100%",
                      color: "#334155",
                      fontSize: "15px",
                      fontWeight: 600,
                    }}
                  >
                    Terbaru
                  </div>
                )}
                <div
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    display: "flex",
                    background: "rgba(255, 255, 255, 0.94)",
                    color: "#1e293b",
                    padding: "5px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  TERBARU
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers,
      }
    );

  try {
    const fullRes = renderCard({ includeBg: true, includePreviews: true });
    let buffer = Buffer.from(await fullRes.arrayBuffer());

    if (buffer.byteLength > MAX_OG_BYTES) {
      const noPreviewsRes = renderCard({ includeBg: true, includePreviews: false });
      buffer = Buffer.from(await noPreviewsRes.arrayBuffer());
    }

    if (buffer.byteLength > MAX_OG_BYTES) {
      const minimalRes = renderCard({ includeBg: false, includePreviews: false });
      buffer = Buffer.from(await minimalRes.arrayBuffer());
    }

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(buffer.byteLength),
        ...headers,
      },
    });
  } catch (renderErr) {
    console.error("OG render error:", renderErr);
    const fallbackRes = renderCard({ includeBg: false, includePreviews: false });
    const buffer = Buffer.from(await fallbackRes.arrayBuffer());
    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(buffer.byteLength),
        ...headers,
      },
    });
  }
}
