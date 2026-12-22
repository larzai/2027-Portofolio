import type { Metadata } from "next";
import { Suspense } from "react";
import GalleryClient from "./GalleryClient";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const SITE_URL = "https://www.rifaldo.my.id";

interface RawProject {
  id?: string;
  title?: string;
  description?: string;
  media?: Array<{ type?: string; url?: string }>;
}

interface PageProps {
  searchParams: Promise<{ id?: string }>;
}

async function getProjectById(id?: string): Promise<RawProject | null> {
  const cleanId = id?.trim();
  if (!cleanId) return null;

  try {
    const res = await fetch(PROJECT_URL, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;

    const list: unknown = await res.json();
    if (!Array.isArray(list)) return null;

    const found = list.find(
      (item): item is RawProject =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as RawProject).id === "string" &&
        (item as RawProject).id!.trim() === cleanId
    );

    return found ?? null;
  } catch {
    return null;
  }
}

function getFirstImage(project: RawProject | null): string | undefined {
  if (!project?.media || !Array.isArray(project.media)) {
    return undefined;
  }

  const firstImage = project.media.find(
    (m) =>
      m &&
      m.type === "image" &&
      typeof m.url === "string" &&
      /^https?:\/\//i.test(m.url)
  );

  return firstImage?.url;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const id = resolvedParams?.id?.trim();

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

  const title = project.title?.trim() || defaultTitle;
  const projectDesc = project.description?.trim() || "";
  const description = `©Rifaldo Saputra Portofolio — ${projectDesc}`;
  const ogImage = getFirstImage(project);
  const canonicalUrl = `${SITE_URL}/gallery?id=${encodeURIComponent(
    project.id || id
  )}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Rifaldo Saputra Portofolio",
      type: "article",
      ...(ogImage ? { images: [ogImage] } : {}),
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
