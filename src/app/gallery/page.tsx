import type { Metadata } from "next";
import { Suspense } from "react";
import GalleryClient from "./GalleryClient";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const SITE_URL = "https://www.rifaldo.my.id";

interface RawMediaItem {
  type?: unknown;
  url?: unknown;
}

interface RawProject {
  id?: unknown;
  title?: unknown;
  description?: unknown;
  media?: unknown;
}

interface PageProps {
  searchParams: Promise<{ id?: string }>;
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function getProjectById(id?: string): Promise<{
  id: string;
  title: string;
  description: string;
  media: Array<{ type: string; url: string }>;
} | null> {
  const cleanId = typeof id === "string" ? id.trim() : "";
  if (!cleanId) return null;

  try {
    const res = await fetch(PROJECT_URL, {
      cache: "no-store",
    });
    if (!res.ok) return null;

    const list: unknown = await res.json();
    if (!Array.isArray(list)) return null;

    for (const raw of list) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as RawProject;
      const itemId =
        typeof item.id === "string" || typeof item.id === "number"
          ? String(item.id).trim()
          : "";
      if (itemId !== cleanId) continue;

      const mediaList: Array<{ type: string; url: string }> = [];
      if (Array.isArray(item.media)) {
        for (const m of item.media as RawMediaItem[]) {
          if (!m || typeof m !== "object") continue;
          const mType =
            typeof m.type === "string" ? m.type.trim().toLowerCase() : "";
          const mUrl = isHttpUrl(m.url) ? (m.url as string).trim() : "";
          if (mUrl) {
            mediaList.push({ type: mType, url: mUrl });
          }
        }
      }

      return {
        id: itemId,
        title: typeof item.title === "string" ? item.title.trim() : "",
        description:
          typeof item.description === "string" ? item.description.trim() : "",
        media: mediaList,
      };
    }

    return null;
  } catch {
    return null;
  }
}

function getFirstImage(
  project: { media: Array<{ type: string; url: string }> } | null
): string | undefined {
  if (!project || !Array.isArray(project.media) || project.media.length === 0) {
    return undefined;
  }

  // Ambil item pertama bertipe "image" (meskipun ada video di index lain)
  const imageEntry = project.media.find(
    (m) => m.type === "image" && isHttpUrl(m.url)
  );
  if (imageEntry) {
    return imageEntry.url;
  }

  // Fallback jika tipe kosong/berbeda namun URL berakhiran ekstensi gambar umum
  const imageExtEntry = project.media.find(
    (m) =>
      m.type !== "video" &&
      isHttpUrl(m.url) &&
      /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(m.url)
  );
  if (imageExtEntry) {
    return imageExtEntry.url;
  }

  // Jika hanya ada video (tanpa gambar sama sekali), kembalikan undefined
  return undefined;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const id =
    typeof resolvedParams?.id === "string" ? resolvedParams.id.trim() : "";

  const defaultTitle = "Gallery — Rifaldo Saputra";
  const defaultDescription =
    "©Rifaldo Saputra Portofolio — Kumpulan project, karya, dan eksplorasi.";

  if (!id) {
    return {
      title: defaultTitle,
      description: defaultDescription,
      openGraph: {
        title: defaultTitle,
        description: defaultDescription,
        url: `${SITE_URL}/gallery`,
        siteName: "Rifaldo Saputra Portofolio",
        type: "website",
      },
      twitter: {
        card: "summary",
        title: defaultTitle,
        description: defaultDescription,
      },
    };
  }

  const project = await getProjectById(id);

  if (!project) {
    const notFoundTitle = `Project (${id}) — Rifaldo Saputra`;
    return {
      title: notFoundTitle,
      description: defaultDescription,
      openGraph: {
        title: notFoundTitle,
        description: defaultDescription,
        url: `${SITE_URL}/gallery?id=${encodeURIComponent(id)}`,
        siteName: "Rifaldo Saputra Portofolio",
        type: "website",
      },
      twitter: {
        card: "summary",
        title: notFoundTitle,
        description: defaultDescription,
      },
    };
  }

  const title = project.title || defaultTitle;
  const projectDesc = project.description || "";
  const description = projectDesc
    ? `©Rifaldo Saputra Portofolio — ${projectDesc}`
    : defaultDescription;
  const ogImage = getFirstImage(project);
  const canonicalUrl = `${SITE_URL}/gallery?id=${encodeURIComponent(project.id)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Rifaldo Saputra Portofolio",
      type: "article",
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt: title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default function GalleryPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading...</div>}>
      <GalleryClient />
    </Suspense>
  );
}
