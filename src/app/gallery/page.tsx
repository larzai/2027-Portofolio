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
  "image-ori"?: unknown;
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
  imageOri: string[];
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

      const imageOriList: string[] = [];
      if (Array.isArray(item["image-ori"])) {
        for (const imgUrl of item["image-ori"]) {
          if (isHttpUrl(imgUrl)) {
            imageOriList.push(imgUrl.trim());
          }
        }
      }

      return {
        id: itemId,
        title: typeof item.title === "string" ? item.title.trim() : "",
        description:
          typeof item.description === "string" ? item.description.trim() : "",
        media: mediaList,
        imageOri: imageOriList,
      };
    }

    return null;
  } catch {
    return null;
  }
}

function getFirstImage(
  project: {
    media: Array<{ type: string; url: string }>;
    imageOri: string[];
  } | null
): string {
  if (!project) return FALLBACK_OG_IMAGE;

  if (Array.isArray(project.media) && project.media.length > 0) {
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
  }

  if (Array.isArray(project.imageOri) && project.imageOri.length > 0) {
    return project.imageOri[0];
  }

  return FALLBACK_OG_IMAGE;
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

  const title = project.title || defaultTitle;
  const projectDesc = project.description || "";
  const description = projectDesc
    ? `©Rifaldo Saputra Portofolio — ${projectDesc}`
    : defaultDescription;
  const ogImage = getFirstImage(project);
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
      images: [
        {
          url: ogImage,
          alt: title,
        },
      ],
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
