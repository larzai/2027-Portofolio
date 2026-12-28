"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./page.module.css";

import { useLang } from "@/contexts/Language";
import FlexCarousel from "@/components/FlexCarousel";
import Reaction from "@/components/Reaction";
import { supabase } from "@/lib/supabase";
import lyp from "@rifaldosaputra/lycaxia-popup";

import { IoIosArrowForward, IoIosArrowBack, IoLogoGithub } from "react-icons/io";
import { FaWhatsapp, FaBookOpen } from "react-icons/fa";
import { FaCode } from "react-icons/fa6";

interface ImageFeatured {
  Image?: string;
  Alt?: string;
  Date?: string;
  src?: string;
  alt?: string;
  date?: string;
  title?: string;
}

interface GalleryCarouselItem {
  src: string;
  alt: string;
  title: string;
  subtitle: string;
}

interface ProjectMedia {
  type: "image" | "video";
  url: string;
}

interface ProjectAward {
  image: string;
  caption?: string;
}

interface Project {
  id: string;
  title: string;
  description: string;
  type: string;
  date?: string;
  media: ProjectMedia[];
  comment: boolean;
  subType: string[];
  technology: string[];
  award: ProjectAward[];
  link?: string;
  buttonText?: string;
  file?: string;
  status?: string;
  organization?: {
    name?: string;
  };
}

interface GalleryTranslations {
  hero: {
    title: string;
    boatAlt: string;
  };
  featured: {
    eyebrow: string;
    title: string;
    defaultAlt: string;
  };
  section: {
    eyebrow: string;
    title: string;
    subtitle: string;
    projectsUnit: string;
    backButton: string;
  };
  toolbar: {
    searchPlaceholder: string;
    searchAriaLabel: string;
    clearSearchAriaLabel: string;
    categoryLabel: string;
    categoryAll: string;
    statusLabel: string;
    statusAll: string;
    statusCompleted: string;
    statusInProgress: string;
    filterLabel: string;
    filterDefault: string;
    filterLatest: string;
    filterPopular: string;
    filterCompleted: string;
    filterInProgress: string;
    filterHasMedia: string;
    filterAwarded: string;
    sortLabel: string;
    sortNewest: string;
    sortPopular: string;
    sortOldest: string;
  };
  card: {
    comingSoon: string;
    noPreview: string;
    zoomTitle: string;
    videoAriaLabel: string;
    imageAlt: string;
    prevMediaAriaLabel: string;
    nextMediaAriaLabel: string;
    reactBadge: string;
    techLabel: string;
    awardsLabel: string;
    viewAward: string;
    awardAriaLabel: string;
    readButton: string;
    loadingReadButton: string;
    readErrorMessage: string;
    visitButton: string;
  };
  state: {
    loadingAriaLabel: string;
    errorTitle: string;
    errorDescription: string;
    retryButton: string;
    emptyTitle: string;
    emptyIdDescription: string;
    emptyDefaultDescription: string;
    emptyBackButton: string;
    emptyResetButton: string;
    showingSummary: string;
    loadMoreButton: string;
    loadingMoreButton: string;
  };
}

interface LangDictionary {
  lang: string;
  home: {
    hero: {
      scrolldown: string;
    };
  };
  gallery: GalleryTranslations;
}

type SortOption = "newest" | "popular" | "oldest";
type StatusFilter = "all" | "completed" | "in-progress";
type PresetFilter =
  | "all"
  | "latest"
  | "popular"
  | "completed"
  | "in-progress"
  | "has-media"
  | "awarded";

const PROJECT_URL = "https://cdn.rifaldo.my.id/gallery/data.json";
const INITIAL_LIMIT = 4;
const VISITOR_STORAGE_KEY = "rifaldo_visitor_id";
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MIN_COMING_SOON_DAYS = 7;

const BUTTON_ICON_MAP: Record<string, ReactNode> = {
  whatsapp: <FaWhatsapp size="1.2rem" />,
  wa: <FaWhatsapp size="1.2rem" />,
  github: <IoLogoGithub size="1.4rem" />,
  code: <FaCode size="1.2rem" />,
  baca: <FaBookOpen size="1.2rem" />,
  read: <FaBookOpen size="1.2rem" />,
};

function getButtonIcon(label?: string, fallback?: string): ReactNode {
  const candidate = (label || fallback || "").trim().toLowerCase();
  if (!candidate) return null;
  return BUTTON_ICON_MAP[candidate] ?? null;
}

const backWaves = [
  { id: "back-1", name: "back", color: "#BFD7DC", y: 185, amplitude: 2, duration: "32s" },
  { id: "back-2", name: "back", color: "#97BAC3", y: 215, amplitude: 3, duration: "26s" },
  { id: "back-3", name: "back", color: "#74A0AA", y: 250, amplitude: 5, duration: "22s" },
];

const frontWaves = [
  { id: "front-1", name: "front", color: "#517E8A", y: 280, amplitude: 6, duration: "16s" },
];

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  januari: 0,
  january: 0,
  feb: 1,
  februari: 1,
  february: 1,
  mar: 2,
  maret: 2,
  march: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  june: 5,
  jul: 6,
  juli: 6,
  july: 6,
  agu: 7,
  agus: 7,
  agustus: 7,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  october: 9,
  nov: 10,
  nop: 10,
  november: 10,
  nopember: 10,
  des: 11,
  desember: 11,
  dec: 11,
  december: 11,
};

function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();

    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `visitor_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

function parseSortParam(value: string | null): SortOption {
  if (value === "popular" || value === "oldest" || value === "newest") {
    return value;
  }
  return "newest";
}

function parseStatusParam(value: string | null): StatusFilter {
  if (value === "completed" || value === "in-progress") {
    return value;
  }
  return "all";
}

function parsePresetParam(value: string | null): PresetFilter {
  if (
    value === "latest" ||
    value === "popular" ||
    value === "completed" ||
    value === "in-progress" ||
    value === "has-media" ||
    value === "awarded"
  ) {
    return value;
  }
  return "all";
}

function canonicalCategoryKey(value: string) {
  const cleaned = value
    .trim()
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  if (
    cleaned === "deisgn" ||
    cleaned === "desain" ||
    cleaned === "designs" ||
    cleaned.startsWith("design")
  ) {
    return "design";
  }

  return cleaned;
}

function formatCategoryLabel(key: string, samples: string[]) {
  if (key === "design") return "Desain";

  const preferred =
    samples.find((item) => /^[A-Z]/.test(item.trim())) || samples[0] || key;

  return preferred
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function parseProjectDate(dateStr?: string): number {
  if (!dateStr || !dateStr.trim()) return Number.NEGATIVE_INFINITY;

  const raw = dateStr.trim();

  const dmyMatch = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return Date.UTC(year, month, day);
    }
  }

  const normalized = raw
    .toLowerCase()
    .replace(/,/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const tokens = normalized.split(" ");
  let dayVal: number | null = null;
  let monthVal: number | null = null;
  let yearVal: number | null = null;

  for (const token of tokens) {
    if (token in MONTH_MAP) {
      monthVal = MONTH_MAP[token];
      continue;
    }
    if (/^\d{4}$/.test(token)) {
      yearVal = Number(token);
      continue;
    }
    if (/^\d{1,2}$/.test(token)) {
      const num = Number(token);
      if (num >= 1 && num <= 31 && dayVal === null) {
        dayVal = num;
      }
    }
  }

  if (monthVal !== null) {
    const resolvedYear = yearVal ?? new Date().getFullYear();
    const resolvedDay = dayVal ?? 1;
    return Date.UTC(resolvedYear, monthVal, resolvedDay);
  }

  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) return parsed;

  if (yearVal !== null) {
    return Date.UTC(yearVal, 0, 1);
  }

  return Number.NEGATIVE_INFINITY;
}

function getComingSoonLabel(
  dateStr: string | undefined,
  nowMs: number,
  template: string
): string | null {
  const targetMs = parseProjectDate(dateStr);
  if (!Number.isFinite(targetMs)) return null;

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return null;

  if (diffMs < MS_PER_DAY) {
    return template.replace("{{days}}", "0");
  }

  const rawDays = Math.ceil(diffMs / MS_PER_DAY);
  const displayDays = Math.max(MIN_COMING_SOON_DAYS, rawDays);
  return template.replace("{{days}}", String(displayDays));
}

function normalizeStatusKey(status?: string): StatusFilter | "other" {
  if (!status || !status.trim()) return "other";
  const cleaned = status.trim().toLowerCase().replace(/\s+/g, "-");
  if (cleaned === "completed") return "completed";
  if (
    cleaned === "in-progress" ||
    cleaned === "progress" ||
    cleaned === "on-progress" ||
    cleaned === "wip"
  ) {
    return "in-progress";
  }
  return "other";
}

function isValidUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMarkdownForLyp(title: string, rawMd: string): string {
  const lines = rawMd.replace(/\r\n/g, "\n").split("\n");
  const parts: string[] = [
    `<h3 style="margin:0 0 12px;font-size:1.1rem;">${escapeHtml(title)}</h3>`,
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      parts.push("<br />");
      continue;
    }

    if (trimmed.startsWith("### ")) {
      parts.push(`<h4 style="margin:12px 0 6px;">${escapeHtml(trimmed.slice(4))}</h4>`);
    } else if (trimmed.startsWith("## ")) {
      parts.push(`<h3 style="margin:14px 0 6px;">${escapeHtml(trimmed.slice(3))}</h3>`);
    } else if (trimmed.startsWith("# ")) {
      parts.push(`<h2 style="margin:14px 0 8px;">${escapeHtml(trimmed.slice(2))}</h2>`);
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      parts.push(`<div style="margin:4px 0;">• ${escapeHtml(trimmed.slice(2))}</div>`);
    } else {
      parts.push(`<p style="margin:0 0 10px;line-height:1.65;">${escapeHtml(line)}</p>`);
    }
  }

  return parts.join("");
}

function normalizeProject(item: unknown): Project | null {
  if (!item || typeof item !== "object") return null;

  const data = item as Record<string, unknown>;

  if (
    typeof data.id !== "string" ||
    typeof data.title !== "string" ||
    typeof data.type !== "string"
  ) {
    return null;
  }

  const media: ProjectMedia[] = Array.isArray(data.media)
    ? data.media
        .filter((item): item is Record<string, unknown> => {
          return !!item && typeof item === "object";
        })
        .filter((item) => {
          return (
            (item.type === "image" || item.type === "video") &&
            isValidUrl(item.url)
          );
        })
        .map((item) => ({
          type: item.type as "image" | "video",
          url: item.url as string,
        }))
    : [];

  const award: ProjectAward[] = Array.isArray(data.award)
    ? data.award
        .filter((item): item is Record<string, unknown> => {
          return !!item && typeof item === "object";
        })
        .filter((item) => isValidUrl(item.image))
        .map((item) => ({
          image: item.image as string,
          caption: typeof item.caption === "string" ? item.caption : "",
        }))
    : [];

  const organizationData =
    data.organization && typeof data.organization === "object"
      ? (data.organization as Record<string, unknown>)
      : null;

  return {
    id: data.id,
    title: data.title,
    description:
      typeof data.description === "string" ? data.description : "",
    type: data.type.trim(),
    date: typeof data.date === "string" ? data.date : "",
    media,
    comment: data.comment === true,
    subType: Array.isArray(data.subType)
      ? data.subType.filter((value): value is string => typeof value === "string")
      : [],
    technology: Array.isArray(data.technology)
      ? data.technology.filter((value): value is string => typeof value === "string")
      : [],
    award,
    link: isValidUrl(data.link) ? data.link : undefined,
    buttonText:
      typeof data.buttonText === "string" ? data.buttonText : undefined,
    file: isValidUrl(data.file) ? data.file : undefined,
    status: typeof data.status === "string" ? data.status : undefined,
    organization:
      organizationData && typeof organizationData.name === "string"
        ? { name: organizationData.name }
        : undefined,
  };
}

function WaveLayer({
  wave,
}: {
  wave: (typeof backWaves)[number] | (typeof frontWaves)[number];
}) {
  return (
    <div className={`${styles.wave} ${styles[wave.name]}`}>
      <div
        className={styles.waveTrack}
        style={{ animationDuration: wave.duration }}
      >
        {[0, 1, 2].map((item) => (
          <svg
            key={item}
            viewBox="0 0 900 320"
            preserveAspectRatio="none"
          >
            <path
              fill={wave.color}
              d={`M0 ${wave.y} C75 ${wave.y - wave.amplitude}, 150 ${wave.y - wave.amplitude}, 225 ${wave.y} S375 ${wave.y + wave.amplitude}, 450 ${wave.y} S600 ${wave.y - wave.amplitude}, 675 ${wave.y} S825 ${wave.y + wave.amplitude}, 900 ${wave.y} V320 H0 Z`}
            />
          </svg>
        ))}
      </div>
    </div>
  );
}

function ProjectSkeletonCard() {
  return (
    <article className={styles.projectSkeleton}>
      <div className={`${styles.skeleton} ${styles.skeletonMedia}`} />
      <div className={styles.skeletonContent}>
        <div className={`${styles.skeleton} ${styles.skeletonMeta}`} />
        <div className={`${styles.skeleton} ${styles.skeletonTitle}`} />
        <div className={`${styles.skeleton} ${styles.skeletonText}`} />
        <div className={`${styles.skeleton} ${styles.skeletonTextShort}`} />
        <div className={`${styles.skeleton} ${styles.skeletonTags}`} />
      </div>
    </article>
  );
}

function ProjectSkeleton({
  count = 4,
  single = false,
  ariaLabel,
}: {
  count?: number;
  single?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div
      className={single ? styles.singleProjectGrid : styles.projectGrid}
      aria-label={ariaLabel}
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProjectSkeletonCard key={index} />
      ))}
    </div>
  );
}

function AwardItem({
  award,
  g,
}: {
  award: ProjectAward;
  g: GalleryTranslations;
}) {
  const imageRef = useRef<HTMLImageElement>(null);

  const openAward = () => {
    if (imageRef.current) {
      lyp.viewImg(imageRef.current);
    }
  };

  return (
    <button
      type="button"
      className={styles.awardItem}
      onClick={openAward}
      aria-label={g.card.awardAriaLabel.replace("{{caption}}", award.caption || "")}
    >
      <img
        ref={imageRef}
        src={award.image}
        alt={award.caption || g.card.viewAward}
        loading="lazy"
        decoding="async"
      />

      <span className={styles.awardInfo}>
        <strong>{g.card.viewAward}</strong>
        {award.caption && <small>{award.caption}</small>}
      </span>

      <span className={styles.awardArrow}>↗</span>
    </button>
  );
}

function ProjectCard({
  project,
  reactionTotal,
  showPopularBadge,
  visitorId,
  comingSoonLabel,
  g,
}: {
  project: Project;
  reactionTotal: number;
  showPopularBadge: boolean;
  visitorId: string;
  comingSoonLabel: string | null;
  g: GalleryTranslations;
}) {
  const mediaRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [readingFile, setReadingFile] = useState(false);

  const handleScroll = () => {
    const element = mediaRef.current;
    if (!element || element.clientWidth <= 0) return;

    const nextIndex = Math.round(element.scrollLeft / element.clientWidth);
    const clamped = Math.max(0, Math.min(project.media.length - 1, nextIndex));
    setActiveIndex(clamped);
  };

  const goToSlide = (targetIndex: number) => {
    const element = mediaRef.current;
    if (!element || project.media.length === 0) return;

    const wrappedIndex =
      ((targetIndex % project.media.length) + project.media.length) %
      project.media.length;

    element.scrollTo({
      left: wrappedIndex * element.clientWidth,
      behavior: "smooth",
    });
    setActiveIndex(wrappedIndex);
  };

  const handlePreviewImage = (target: HTMLImageElement) => {
    lyp.viewImg(target);
  };

  const handleReadMarkdown = async () => {
    if (!project.file || readingFile) return;

    setReadingFile(true);
    try {
      const response = await fetch(project.file);
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const rawText = await response.text();
      lyp.info({
        Mess: formatMarkdownForLyp(project.title, rawText),
      });
    } catch (error) {
      console.error("Read markdown error:", error);
      lyp.info({
        Mess: formatMarkdownForLyp(project.title, g.card.readErrorMessage),
      });
    } finally {
      setReadingFile(false);
    }
  };

  const displayCategory = useMemo(() => {
    const key = canonicalCategoryKey(project.type);
    return key ? formatCategoryLabel(key, [project.type]) : project.type;
  }, [project.type]);

  return (
    <article className={styles.projectCard}>
      <div className={styles.projectMediaWrapper}>
        {comingSoonLabel && (
          <div className={styles.comingSoonBadge} role="status">
            <span className={styles.comingSoonDot} aria-hidden="true" />
            <span>{comingSoonLabel}</span>
          </div>
        )}

        {project.media.length > 0 ? (
          <>
            <div
              className={styles.projectMedia}
              ref={mediaRef}
              onScroll={handleScroll}
            >
              {project.media.map((media, index) => (
                <div
                  className={styles.projectMediaItem}
                  key={`${media.url}-${index}`}
                >
                  {media.type === "video" ? (
                    <video
                      src={media.url}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={g.card.videoAriaLabel
                        .replace("{{title}}", project.title)
                        .replace("{{index}}", String(index + 1))}
                    />
                  ) : (
                    <img
                      src={media.url}
                      alt={g.card.imageAlt
                        .replace("{{title}}", project.title)
                        .replace("{{index}}", String(index + 1))}
                      loading="lazy"
                      decoding="async"
                      className={styles.zoomableMedia}
                      onClick={(event) => handlePreviewImage(event.currentTarget)}
                      title={g.card.zoomTitle}
                    />
                  )}
                </div>
              ))}
            </div>

            {project.media.length > 1 && (
              <>
                <button
                  type="button"
                  className={`${styles.mediaArrow} ${styles.mediaArrowLeft}`}
                  onClick={() => goToSlide(activeIndex - 1)}
                  aria-label={g.card.prevMediaAriaLabel}
                >
                  <IoIosArrowBack size="1.4rem" />
                </button>

                <button
                  type="button"
                  className={`${styles.mediaArrow} ${styles.mediaArrowRight}`}
                  onClick={() => goToSlide(activeIndex + 1)}
                  aria-label={g.card.nextMediaAriaLabel}
                >
                  <IoIosArrowForward size="1.4rem" />
                </button>

                <div className={styles.mediaDots} aria-hidden="true">
                  {project.media.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      className={`${styles.mediaDot} ${
                        index === activeIndex ? styles.mediaDotActive : ""
                      }`}
                      onClick={() => goToSlide(index)}
                    />
                  ))}
                </div>

                <span className={styles.mediaCount}>
                  {activeIndex + 1} / {project.media.length}
                </span>
              </>
            )}
          </>
        ) : (
          <div className={styles.projectNoMedia}>
            <span>{g.card.noPreview}</span>
          </div>
        )}
      </div>

      <div className={styles.projectContent}>
        <div className={styles.projectMeta}>
          <span className={styles.projectCategory}>
            {displayCategory}
          </span>

          <div className={styles.projectMetaRight}>
            {showPopularBadge && (
              <span className={styles.projectReactBadge}>
                {g.card.reactBadge.replace("{{count}}", String(reactionTotal))}
              </span>
            )}

            {project.date && (
              <span className={styles.projectDate}>
                {project.date}
              </span>
            )}
          </div>
        </div>

        <h3 className={styles.projectTitle}>
          {project.title}
        </h3>

        {project.description && (
          <p className={styles.projectDescription}>
            {project.description}
          </p>
        )}

        {(project.status || project.organization?.name) && (
          <div className={styles.projectInfo}>
            {project.status && (
              <span
                className={`${styles.projectStatus} ${
                  project.status.toLowerCase() === "completed"
                    ? styles.statusCompleted
                    : styles.statusProgress
                }`}
              >
                <span />
                {project.status.replace(/-/g, " ")}
              </span>
            )}

            {project.organization?.name && (
              <span className={styles.projectOrganization}>
                {project.organization.name}
              </span>
            )}
          </div>
        )}

        {project.subType.length > 0 && (
          <div className={styles.projectTags}>
            {project.subType.map((tag, index) => (
              <span key={`${tag}-${index}`}>{tag}</span>
            ))}
          </div>
        )}

        {project.technology.length > 0 && (
          <div className={styles.projectTechnology}>
            <span className={styles.projectLabel}>
              {g.card.techLabel}
            </span>

            <div className={styles.projectTags}>
              {project.technology.map((tag, index) => (
                <span key={`${tag}-${index}`}>{tag}</span>
              ))}
            </div>
          </div>
        )}

        {project.award.length > 0 && (
          <div className={styles.projectAwards}>
            <span className={styles.projectLabel}>
              {g.card.awardsLabel}
            </span>

            <div className={styles.awardList}>
              {project.award.map((award, index) => (
                <AwardItem
                  key={`${award.image}-${index}`}
                  award={award}
                  g={g}
                />
              ))}
            </div>
          </div>
        )}

        <div className={styles.projectFooter}>
          <div className={styles.projectActions}>
            {project.file && (
              <button
                type="button"
                onClick={handleReadMarkdown}
                disabled={readingFile}
                className={styles.projectReadButton}
              >
                <FaBookOpen size="1.2rem" />
                <span>
                  {readingFile ? g.card.loadingReadButton : g.card.readButton}
                </span>
              </button>
            )}

            {project.link && (
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.projectVisitButton}
              >
                {getButtonIcon(project.buttonText, g.card.visitButton)}
                <span>{project.buttonText || g.card.visitButton}</span>
                <span>↗</span>
              </a>
            )}
          </div>

          <span className={styles.projectId}>
            #{project.id.slice(0, 8)}
          </span>
        </div>

        <Reaction
          projectId={project.id}
          title={project.title}
          canAddComment={project.comment}
          commentVisitorId={visitorId}
        />
      </div>
    </article>
  );
}

function GalleryContent() {
  const { t } = useLang() as { t: LangDictionary };
  const g = t.gallery;
  const searchParams = useSearchParams();

  const initialId = (searchParams.get("id") || "").trim();
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category")
    ? canonicalCategoryKey(searchParams.get("category") || "") || "all"
    : "all";
  const initialStatus = parseStatusParam(searchParams.get("status"));
  const initialPreset = parsePresetParam(searchParams.get("filter"));
  const initialSort =
    initialPreset === "popular"
      ? "popular"
      : initialPreset === "latest"
        ? "newest"
        : parseSortParam(searchParams.get("sort"));

  const [visitorId, setVisitorId] = useState("");
  const [images, setImages] = useState<GalleryCarouselItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [projectError, setProjectError] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [projectIdParam, setProjectIdParam] = useState(initialId);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatus);
  const [presetFilter, setPresetFilter] = useState<PresetFilter>(initialPreset);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [visibleCount, setVisibleCount] = useState(INITIAL_LIMIT);

  const urlReadyRef = useRef(false);
  const targetCardRef = useRef<HTMLDivElement | null>(null);
  const loadMoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSingleIdMode = Boolean(projectIdParam);

  useEffect(() => {
    setVisitorId(getOrCreateVisitorId());
    setNowMs(Date.now());
    lyp.styles("default");
    urlReadyRef.current = true;

    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 60 * 1000);

    return () => {
      clearInterval(interval);
      if (loadMoreTimerRef.current) {
        clearTimeout(loadMoreTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!urlReadyRef.current) return;

    const url = new URL(window.location.href);
    const params = url.searchParams;

    if (projectIdParam) {
      params.set("id", projectIdParam);
    } else {
      params.delete("id");
    }

    if (search.trim()) {
      params.set("search", search.trim());
    } else {
      params.delete("search");
    }

    if (category && category !== "all") {
      params.set("category", category);
    } else {
      params.delete("category");
    }

    if (statusFilter !== "all") {
      params.set("status", statusFilter);
    } else {
      params.delete("status");
    }

    if (presetFilter !== "all") {
      params.set("filter", presetFilter);
    } else {
      params.delete("filter");
    }

    if (sortBy !== "newest") {
      params.set("sort", sortBy);
    } else {
      params.delete("sort");
    }

    const nextHref = `${url.pathname}${url.search}${url.hash}`;
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextHref !== currentHref) {
      window.history.replaceState(null, "", nextHref);
    }
  }, [projectIdParam, search, category, statusFilter, presetFilter, sortBy]);

  useEffect(() => {
    let mounted = true;

    async function loadImages() {
      try {
        const response = await fetch(
          "https://cdn.rifaldo.my.id/gallery/best.json",
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status}`);
        }

        const data: ImageFeatured[] = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("JSON harus berupa array");
        }

        const formatted: GalleryCarouselItem[] = data
          .map((item) => {
            const src = item.Image || item.src;
            const alt = item.Alt || item.alt || item.title || g.featured.defaultAlt;
            const date = item.Date || item.date || "";

            if (!isValidUrl(src)) return null;

            return {
              src,
              alt,
              title: alt,
              subtitle: date,
            };
          })
          .filter((item): item is GalleryCarouselItem => item !== null);

        if (mounted) {
          setImages(formatted);
        }
      } catch (error) {
        console.error("Featured images error:", error);
      }
    }

    loadImages();

    return () => {
      mounted = false;
    };
  }, [g.featured.defaultAlt]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProjects() {
      setLoading(true);
      setProjectError(false);

      try {
        const response = await fetch(PROJECT_URL, {
          signal: controller.signal,
          cache: "default",
        });

        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status}`);
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid project data");
        }

        const formatted = data
          .map(normalizeProject)
          .filter((item): item is Project => item !== null);

        if (!controller.signal.aborted) {
          setProjects(formatted);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Project loading error:", error);
          setProjectError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProjects();

    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadReactionCounts() {
      try {
        const { data, error } = await supabase
          .from("interactions")
          .select("project_id, reaction")
          .not("reaction", "is", null);

        if (error || !data || !active) return;

        const map: Record<string, number> = {};
        data.forEach((row: { project_id?: unknown; reaction?: unknown }) => {
          if (typeof row.project_id === "string" && row.reaction) {
            map[row.project_id] = (map[row.project_id] || 0) + 1;
          }
        });

        setReactionCounts(map);
      } catch (error) {
        console.error("Reaction count error:", error);
      }
    }

    loadReactionCounts();

    return () => {
      active = false;
    };
  }, [projects.length, sortBy, presetFilter]);

  const categories = useMemo(() => {
    const grouped = new Map<string, string[]>();

    projects.forEach((project) => {
      const key = canonicalCategoryKey(project.type);
      if (!key) return;

      const list = grouped.get(key) || [];
      list.push(project.type.trim());
      grouped.set(key, list);
    });

    return Array.from(grouped.entries())
      .map(
        ([key, samples]) =>
          [key, formatCategoryLabel(key, samples)] as [string, string]
      )
      .sort((a, b) => a[1].localeCompare(b[1]));
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (projectIdParam) {
      return projects.filter(
        (project) => project.id.trim() === projectIdParam.trim()
      );
    }

    const query = search.trim().toLocaleLowerCase("en-US");

    const matched = projects.filter((project) => {
      const matchesCategory =
        category === "all" ||
        canonicalCategoryKey(project.type) === category;

      const matchesStatus =
        statusFilter === "all" ||
        normalizeStatusKey(project.status) === statusFilter;

      const matchesPreset =
        presetFilter === "all" ||
        presetFilter === "latest" ||
        presetFilter === "popular" ||
        (presetFilter === "completed" &&
          normalizeStatusKey(project.status) === "completed") ||
        (presetFilter === "in-progress" &&
          normalizeStatusKey(project.status) === "in-progress") ||
        (presetFilter === "has-media" && project.media.length > 0) ||
        (presetFilter === "awarded" && project.award.length > 0);

      const matchesSearch =
        !query ||
        project.title.toLocaleLowerCase("en-US").includes(query) ||
        project.description.toLocaleLowerCase("en-US").includes(query) ||
        project.technology.some((tech) =>
          tech.toLocaleLowerCase("en-US").includes(query)
        );

      return matchesCategory && matchesStatus && matchesPreset && matchesSearch;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "popular") {
        const diff = (reactionCounts[b.id] || 0) - (reactionCounts[a.id] || 0);
        if (diff !== 0) return diff;
        return parseProjectDate(b.date) - parseProjectDate(a.date);
      }

      if (sortBy === "oldest") {
        return parseProjectDate(a.date) - parseProjectDate(b.date);
      }

      return parseProjectDate(b.date) - parseProjectDate(a.date);
    });
  }, [
    projects,
    projectIdParam,
    search,
    category,
    statusFilter,
    presetFilter,
    sortBy,
    reactionCounts,
  ]);

  const visibleProjects = useMemo(
    () => filteredProjects.slice(0, visibleCount),
    [filteredProjects, visibleCount]
  );

  useEffect(() => {
    if (!loading && projectIdParam && filteredProjects.length > 0) {
      const timer = setTimeout(() => {
        targetCardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 120);

      return () => clearTimeout(timer);
    }
  }, [loading, projectIdParam, filteredProjects]);

  const remainingCount = Math.max(0, filteredProjects.length - visibleCount);
  const pendingSkeletonCount = Math.min(INITIAL_LIMIT, remainingCount);

  const handleSearch = (value: string) => {
    setProjectIdParam("");
    setSearch(value);
    setVisibleCount(INITIAL_LIMIT);
  };

  const handleCategory = (value: string) => {
    setProjectIdParam("");
    setCategory(value);
    setVisibleCount(INITIAL_LIMIT);
  };

  const handleStatus = (value: StatusFilter) => {
    setProjectIdParam("");
    setStatusFilter(value);
    setVisibleCount(INITIAL_LIMIT);
  };

  const handlePreset = (value: PresetFilter) => {
    setProjectIdParam("");
    setPresetFilter(value);
    if (value === "popular") {
      setSortBy("popular");
    } else if (value === "latest") {
      setSortBy("newest");
    } else if (value === "completed") {
      setStatusFilter("completed");
    } else if (value === "in-progress") {
      setStatusFilter("in-progress");
    }
    setVisibleCount(INITIAL_LIMIT);
  };

  const handleSort = (value: SortOption) => {
    setProjectIdParam("");
    setSortBy(value);
    setVisibleCount(INITIAL_LIMIT);
  };

  const handleResetAll = () => {
    setProjectIdParam("");
    setSearch("");
    setCategory("all");
    setStatusFilter("all");
    setPresetFilter("all");
    setSortBy("newest");
    setVisibleCount(INITIAL_LIMIT);
  };

  const handleLoadMore = () => {
    if (loadingMore || visibleCount >= filteredProjects.length) return;

    setLoadingMore(true);

    if (loadMoreTimerRef.current) {
      clearTimeout(loadMoreTimerRef.current);
    }

    loadMoreTimerRef.current = setTimeout(() => {
      setVisibleCount((current) => current + INITIAL_LIMIT);
      setLoadingMore(false);
    }, 450);
  };

  return (
    <div className={styles.page} lang={t.lang}>
      <main className={styles.main}>
        {!isSingleIdMode && (
          <>
            <section className={styles.zeroSection}>
              <div className={styles.ocean}>
                <div className={styles.sun}></div>
                <WaveLayer wave={backWaves[0]} />
                <div className={styles.ship}>
                  <img src="/image/ship.png" alt={g.hero.boatAlt} />
                </div>
                <WaveLayer wave={backWaves[1]} />
                <WaveLayer wave={backWaves[2]} />
                {frontWaves.map((wave) => (
                  <WaveLayer key={wave.id} wave={wave} />
                ))}
                <div className={styles.dock}>
                  <h1>{g.hero.title}</h1>
                  <img src="/image/crane.png" alt={g.hero.boatAlt} />
                </div>
              </div>
              <p>{t.home.hero.scrolldown}</p>
            </section>

            <section className={styles.featuredSection}>
              <h2>{g.featured.eyebrow}</h2>
              <h1>{g.featured.title}</h1>

              <div className={styles.featuredCarousel}>
                {images.length > 0 ? (
                  <FlexCarousel
                    items={images}
                    preset="liquid"
                    intro="rise"
                    cardHeight={0.5}
                    gap={12}
                    squeeze={0.2}
                    focusOnClick
                    captions
                    fit="natural"
                    radius={0}
                    lensWidth={0.74}
                    lensHeight={1.18}
                    tilt={62}
                    roundness={1}
                    bend={0.34}
                    reach={0.38}
                    curl="twist"
                    dispersion={0.45}
                    liquid={0}
                    followCursor={false}
                    autoplay={true}
                    interval={4}
                    captureWheel={false}
                  />
                ) : (
                  <div className={styles.featuredLoading}>
                    <div className={styles.skeleton} />
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        <section className={styles.projectSection} id="projects">
          {isSingleIdMode ? (
            <div className={styles.singleBackBar}>
              <button
                type="button"
                onClick={handleResetAll}
                className={styles.backToAllBtn}
              >
                {g.section.backButton}
              </button>
            </div>
          ) : (
            <>
              <div className={styles.projectHeader}>
                <div>
                  <span className={styles.projectEyebrow}>
                    {g.section.eyebrow}
                  </span>

                  <h2>{g.section.title}</h2>

                  <p>{g.section.subtitle}</p>
                </div>

                {!loading && !projectError && (
                  <div className={styles.projectTotal}>
                    <strong>{filteredProjects.length}</strong>
                    <span>{g.section.projectsUnit}</span>
                  </div>
                )}
              </div>

              <div className={styles.projectToolbar}>
                <div className={styles.projectSearch}>
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle
                      cx="10.8"
                      cy="10.8"
                      r="6.8"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="m16 16 4.2 4.2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>

                  <input
                    type="search"
                    placeholder={g.toolbar.searchPlaceholder}
                    value={search}
                    onChange={(event) => handleSearch(event.target.value)}
                    aria-label={g.toolbar.searchAriaLabel}
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => handleSearch("")}
                      aria-label={g.toolbar.clearSearchAriaLabel}
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className={styles.projectFilter}>
                  <div className={styles.filterGroup}>
                    <label htmlFor="project-category">
                      {g.toolbar.categoryLabel}
                    </label>

                    <select
                      id="project-category"
                      value={category}
                      onChange={(event) => handleCategory(event.target.value)}
                    >
                      <option value="all">{g.toolbar.categoryAll}</option>

                      {categories.map(([value, label]) => (
                        <option value={value} key={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.filterGroup}>
                    <label htmlFor="project-status">
                      {g.toolbar.statusLabel}
                    </label>

                    <select
                      id="project-status"
                      value={statusFilter}
                      onChange={(event) =>
                        handleStatus(event.target.value as StatusFilter)
                      }
                    >
                      <option value="all">{g.toolbar.statusAll}</option>
                      <option value="completed">
                        {g.toolbar.statusCompleted}
                      </option>
                      <option value="in-progress">
                        {g.toolbar.statusInProgress}
                      </option>
                    </select>
                  </div>

                  <div className={styles.filterGroup}>
                    <label htmlFor="project-preset">
                      {g.toolbar.filterLabel}
                    </label>

                    <select
                      id="project-preset"
                      value={presetFilter}
                      onChange={(event) =>
                        handlePreset(event.target.value as PresetFilter)
                      }
                    >
                      <option value="all">{g.toolbar.filterDefault}</option>
                      <option value="latest">{g.toolbar.filterLatest}</option>
                      <option value="popular">{g.toolbar.filterPopular}</option>
                      <option value="completed">
                        {g.toolbar.filterCompleted}
                      </option>
                      <option value="in-progress">
                        {g.toolbar.filterInProgress}
                      </option>
                      <option value="has-media">
                        {g.toolbar.filterHasMedia}
                      </option>
                      <option value="awarded">
                        {g.toolbar.filterAwarded}
                      </option>
                    </select>
                  </div>

                  <div className={styles.filterGroup}>
                    <label htmlFor="project-sort">
                      {g.toolbar.sortLabel}
                    </label>

                    <select
                      id="project-sort"
                      value={sortBy}
                      onChange={(event) =>
                        handleSort(event.target.value as SortOption)
                      }
                    >
                      <option value="newest">{g.toolbar.sortNewest}</option>
                      <option value="popular">{g.toolbar.sortPopular}</option>
                      <option value="oldest">{g.toolbar.sortOldest}</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          {loading ? (
            <ProjectSkeleton
              count={isSingleIdMode ? 1 : INITIAL_LIMIT}
              single={isSingleIdMode}
              ariaLabel={g.state.loadingAriaLabel}
            />
          ) : projectError ? (
            <div className={styles.projectEmpty}>
              <span>{g.state.errorTitle}</span>
              <p>{g.state.errorDescription}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
              >
                {g.state.retryButton}
              </button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className={styles.projectEmpty}>
              <span>{g.state.emptyTitle}</span>
              <p>
                {isSingleIdMode
                  ? g.state.emptyIdDescription.replace("{{id}}", projectIdParam)
                  : g.state.emptyDefaultDescription}
              </p>
              <button
                type="button"
                onClick={handleResetAll}
              >
                {isSingleIdMode
                  ? g.state.emptyBackButton
                  : g.state.emptyResetButton}
              </button>
            </div>
          ) : (
            <>
              <div
                className={
                  isSingleIdMode ? styles.singleProjectGrid : styles.projectGrid
                }
              >
                {visibleProjects.map((project) => (
                  <div
                    key={project.id}
                    ref={
                      isSingleIdMode && project.id.trim() === projectIdParam.trim()
                        ? (el) => {
                            targetCardRef.current = el;
                          }
                        : undefined
                    }
                  >
                    <ProjectCard
                      project={project}
                      reactionTotal={reactionCounts[project.id] || 0}
                      showPopularBadge={sortBy === "popular"}
                      visitorId={visitorId}
                      comingSoonLabel={getComingSoonLabel(
                        project.date,
                        nowMs,
                        g.card.comingSoon
                      )}
                      g={g}
                    />
                  </div>
                ))}

                {!isSingleIdMode &&
                  loadingMore &&
                  Array.from({ length: pendingSkeletonCount }).map((_, index) => (
                    <ProjectSkeletonCard key={`skeleton-more-${index}`} />
                  ))}
              </div>

              {!isSingleIdMode && (
                <div className={styles.projectLoadMore}>
                  <span>
                    {g.state.showingSummary
                      .replace("{{shown}}", String(visibleProjects.length))
                      .replace("{{total}}", String(filteredProjects.length))}
                  </span>

                  {visibleCount < filteredProjects.length && (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        g.state.loadingMoreButton
                      ) : (
                        <>
                          {g.state.loadMoreButton} <span>↓</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default function GalleryClient() {
  return (
    <Suspense fallback={<ProjectSkeleton />}>
      <GalleryContent />
    </Suspense>
  );
}
