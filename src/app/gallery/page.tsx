import type { Metadata } from "next";
import { Suspense } from "react";
import GalleryClient from "./GalleryClient";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const SITE_URL = "https://www.rifaldo.my.id";
const GALLERY_OG_IMAGE = "/api/og/gallery";
const FALLBACK_OG_IMAGE = "/assets/thumbnail.png";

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

function toOptimizedOgImageUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl || !isHttpUrl(rawUrl)) return undefined;
  const params = new URLSearchParams({
    url: rawUrl.trim(),
    w: "1200",
    q: "75",
  });
  return `${SITE_URL}/_next/image?${params.toString()}`;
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

  const firstImage = project.media.find(
    (m) => m.type === "image" && isHttpUrl(m.url)
  );
  if (firstImage) {
    return firstImage.url;
  }

  const firstImageByExt = project.media.find(
    (m) =>
      m.type !== "video" &&
      isHttpUrl(m.url) &&
      /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(m.url)
  );
  if (firstImageByExt) {
    return firstImageByExt.url;
  }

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

  // Tanpa parameter ?id -> pakai OG image dinamis /api/og/gallery
  if (!id) {
    return {
      metadataBase: new URL(SITE_URL),
      title: defaultTitle,
      description: defaultDescription,
      alternates: {
        canonical: "/gallery",
      },
      openGraph: {
        title: defaultTitle,
        description: defaultDescription,
        url: "/gallery",
        siteName: "Rifaldo Saputra Portofolio",
        locale: "id_ID",
        type: "website",
        images: [GALLERY_OG_IMAGE],
      },
      twitter: {
        card: "summary_large_image",
        title: defaultTitle,
        description: defaultDescription,
        images: [GALLERY_OG_IMAGE],
      },
    };
  }

  const project = await getProjectById(id);

  // Project tidak ditemukan
  if (!project) {
    const notFoundTitle = `Project (${id}) — Rifaldo Saputra`;
    const notFoundPath = `/gallery?id=${encodeURIComponent(id)}`;
    return {
      metadataBase: new URL(SITE_URL),
      title: notFoundTitle,
      description: defaultDescription,
      alternates: {
        canonical: notFoundPath,
      },
      openGraph: {
        title: notFoundTitle,
        description: defaultDescription,
        url: notFoundPath,
        siteName: "Rifaldo Saputra Portofolio",
        locale: "id_ID",
        type: "website",
        images: [FALLBACK_OG_IMAGE],
      },
      twitter: {
        card: "summary_large_image",
        title: notFoundTitle,
        description: defaultDescription,
        images: [FALLBACK_OG_IMAGE],
      },
    };
  }

  // Dengan parameter ?id dan project ditemukan -> pakai foto dari project
  const title = project.title || defaultTitle;
  const projectDesc = project.description || "";
  const description = projectDesc
    ? `©Rifaldo Saputra Portofolio — ${projectDesc}`
    : defaultDescription;
  const rawImage = getFirstImage(project);
  const ogImage = rawImage
    ? toOptimizedOgImageUrl(rawImage) || FALLBACK_OG_IMAGE
    : FALLBACK_OG_IMAGE;
  const canonicalPath = `/gallery?id=${encodeURIComponent(project.id)}`;

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      siteName: "Rifaldo Saputra Portofolio",
      locale: "id_ID",
      type: "article",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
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
