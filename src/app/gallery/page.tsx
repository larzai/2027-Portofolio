import type { Metadata } from "next";
import { Suspense } from "react";
import GalleryClient from "./GalleryClient";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const SITE_URL = "https://www.rifaldo.my.id";
const GALLERY_OG_IMAGE = "/api/og/gallery";

interface RawProject {
  id?: unknown;
  title?: unknown;
  description?: unknown;
}

interface PageProps {
  searchParams: Promise<{ id?: string }>;
}

async function getProjectById(id?: string): Promise<{
  id: string;
  title: string;
  description: string;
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

      return {
        id: itemId,
        title: typeof item.title === "string" ? item.title.trim() : "",
        description:
          typeof item.description === "string" ? item.description.trim() : "",
      };
    }

    return null;
  } catch {
    return null;
  }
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
        images: [GALLERY_OG_IMAGE],
      },
      twitter: {
        card: "summary_large_image",
        title: notFoundTitle,
        description: defaultDescription,
        images: [GALLERY_OG_IMAGE],
      },
    };
  }

  const title = project.title || defaultTitle;
  const projectDesc = project.description || "";
  const description = projectDesc
    ? `©Rifaldo Saputra Portofolio — ${projectDesc}`
    : defaultDescription;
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
      images: [GALLERY_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [GALLERY_OG_IMAGE],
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
