import type { Metadata } from "next";
import { Suspense } from "react";
import WorksClient from "./WorksClient";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const DEFAULT_OG_IMAGE = "https://www.rifaldo.my.id/image/boat.png";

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

function pickOgImage(project: RawProject | null): string {
  if (!project?.media || !Array.isArray(project.media)) {
    return DEFAULT_OG_IMAGE;
  }

  const firstImage = project.media.find(
    (m) =>
      m &&
      m.type === "image" &&
      typeof m.url === "string" &&
      /^https?:\/\//i.test(m.url)
  );

  return firstImage?.url || DEFAULT_OG_IMAGE;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const id = resolvedParams?.id?.trim();

  const defaultTitle = "Works — Rifaldo Saputra";
  const defaultDescription =
    "©Rifaldo Saputra Portofolio — Kumpulan project, karya, dan eksplorasi.";

  if (!id) {
    return {
      title: defaultTitle,
      description: defaultDescription,
      openGraph: {
        title: defaultTitle,
        description: defaultDescription,
        url: "https://www.rifaldo.my.id/works",
        siteName: "Rifaldo Saputra Portofolio",
        images: [{ url: DEFAULT_OG_IMAGE }],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: defaultTitle,
        description: defaultDescription,
        images: [DEFAULT_OG_IMAGE],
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
        url: `https://www.rifaldo.my.id/works?id=${encodeURIComponent(id)}`,
        siteName: "Rifaldo Saputra Portofolio",
        images: [{ url: DEFAULT_OG_IMAGE }],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: notFoundTitle,
        description: defaultDescription,
        images: [DEFAULT_OG_IMAGE],
      },
    };
  }

  const title = project.title?.trim() || defaultTitle;
  const projectDesc = project.description?.trim() || "Detail project portofolio.";
  const description = `©Rifaldo Saputra Portofolio — ${projectDesc}`;
  const ogImage = pickOgImage(project);
  const canonicalUrl = `https://www.rifaldo.my.id/works?id=${encodeURIComponent(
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
      images: [{ url: ogImage }],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function WorksPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading...</div>}>
      <WorksClient />
    </Suspense>
  );
}
