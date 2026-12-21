
"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

import { useTransition } from "@/components/Transition";
import { useLang } from "@/contexts/Language";

import FlexCarousel from "@/components/FlexCarousel";

interface ImageFeatured {
  Image?: string;
  Alt?: string;
  Date?: string;
  src?: string;
  alt?: string;
  date?: string;
  title?: string;
}

interface CarouselItem {
  src: string;
  alt: string;
  title: string;
  subtitle: string;
}

const backWaves = [
  { id: "back-1", name: "back", color: "#BFD7DC", y: 185, amplitude: 2, duration: "32s" },
  { id: "back-2", name: "back", color: "#97BAC3", y: 215, amplitude: 3, duration: "26s" },
  { id: "back-3", name: "back", color: "#74A0AA", y: 250, amplitude: 5, duration: "22s" },
];

const frontWaves = [
  { id: "front-1", name: "front", color: "#517E8A", y: 280, amplitude: 6, duration: "16s" },
];

function WaveLayer({
  wave,
  flipVertical = false,
  staticY,
}: {
  wave: (typeof backWaves)[number] | (typeof frontWaves)[number];
  flipVertical?: boolean;
  staticY?: number;
}) {
  const y = staticY !== undefined ? staticY : wave.y;
  const endY = flipVertical ? 0 : 320;
  const amp = flipVertical ? -wave.amplitude : wave.amplitude;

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
              d={`M0 ${y} C75 ${y - amp}, 150 ${y - amp}, 225 ${y} S375 ${y + amp}, 450 ${y} S600 ${y - amp}, 675 ${y} S825 ${y + amp}, 900 ${y} V${endY} H0 Z`}
            />
          </svg>
        ))}
      </div>
    </div>
  );
}

export default function Works() {
  const { t } = useLang();

  const [images, setImages] = useState<CarouselItem[]>([]);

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

        const formatted = data
          .map((item) => {
            const src = item.Image || item.src;
            const alt = item.Alt || item.alt || item.title || "Featured Project";
            const date = item.Date || item.date || "";

            if (!src || typeof src !== "string") return null;

            try {
              const url = new URL(src);
              if (!["http:", "https:"].includes(url.protocol)) return null;
            } catch {
              return null;
            }

            return {
              src,
              alt,
              title: alt,
              subtitle: date,
            };
          })
          .filter((item): item is CarouselItem => item !== null);

        if (mounted) {
          setImages(formatted);
          console.log("Featured images loaded:", formatted);
        }
      } catch (error) {
        console.error("Featured images error:", error);
      }
    }

    loadImages();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <section className={styles.zeroSection}>
          <div className={styles.ocean}>
            <div className={styles.sun}></div>

            <WaveLayer wave={backWaves[0]} />

            <h1 className={styles.rifaldo}>
              {t.home.hero.greeting}
            </h1>

            <WaveLayer wave={backWaves[1]} />

            <h1 className={styles.saputra}>
              {t.home.hero.name}
            </h1>

            <WaveLayer wave={backWaves[2]} />

            <div className={styles.boat}>
              <img src="/image/boat.png" alt="Boat" />
            </div>

            {frontWaves.map((wave) => (
              <WaveLayer key={wave.id} wave={wave} />
            ))}
          </div>

          <p>{t.home.hero.scrolldown}</p>
        </section>

        <div className={styles.waveTransition}>
          <svg viewBox="0 0 900 320" preserveAspectRatio="none">
            <path
              fill="#517E8A"
              d="M0 60 C75 66, 150 66, 225 60 S375 54, 450 60 S600 66, 675 60 S825 54, 900 60 V0 H0 Z"
            />
          </svg>
        </div>

        <section className={styles.featuredSection}>
          <h2>My Best Project in a Long Time</h2>
          <h1>Featured Projects</h1>

          <div
            style={{
              width: "100%",
              height: "600px",
              position: "relative",
            }}
          >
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
                autoplay={false}
                interval={4}
                captureWheel
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                Loading projects...
              </div>
            )}
          </div>
        </section>

        <section className={styles.experienceSection}></section>
      </main>
    </div>
  );
}
