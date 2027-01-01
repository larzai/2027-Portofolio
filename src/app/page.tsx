"use client";

import { useRef, useEffect, useState, useMemo } from "react";
import Image from "next/image";
import styles from "./page.module.css";

import { useTransition } from "@/components/Transition";
import { useLang } from "@/contexts/Language";

import InfiniteSpiral from "@/components/InfiniteSpiral";
import lyp from "@rifaldosaputra/lycaxia-popup";

interface ImageFeatured {
  Image: string;
  Alt: string;
  Date: string;
}

interface WaveConfig {
  id: string;
  name: string;
  color: string;
  y: number;
  amplitude: number;
  duration: string;
}

interface WaveLayerProps {
  wave: WaveConfig;
  staticY?: number;
}

interface Experience {
  number: string;
  title: string;
  description: string;
  side: "top" | "bottom";
}

interface Point2D {
  x: number;
  y: number;
}

const EXPERIENCE_GAP = 460;

const experiences: Experience[] = [
  {
    number: "01",
    title: "Programming & Software Development",
    description:
      "Memulai perjalanan di dunia pemrograman sejak kelas 6 Sekolah Dasar dengan mempelajari HTML sebagai langkah awal mengenal pengembangan teknologi. Seiring waktu, mulai memperluas pemahaman ke berbagai bahasa pemrograman, konsep logika, serta pengembangan perangkat lunak melalui pembelajaran dan proyek mandiri.",
    side: "top",
  },
  {
    number: "02",
    title: "Backend & System Development",
    description:
      "Mengeksplorasi pengembangan sistem di sisi server, termasuk pemrosesan data, pengelolaan API, integrasi database, dan komunikasi antarkomponen aplikasi. Berfokus pada pemahaman bagaimana sebuah sistem bekerja di balik antarmuka serta bagaimana setiap komponennya saling terhubung.",
    side: "bottom",
  },
  {
    number: "03",
    title: "Open Source & Package Development",
    description:
      "Mengembangkan proyek dan library JavaScript secara mandiri, termasuk Lycaxia, serta mempelajari proses distribusi perangkat lunak melalui npm. Pengalaman ini mencakup pengelolaan repository, pengembangan fitur, dokumentasi, versioning, dan pemeliharaan package.",
    side: "top",
  },
  {
    number: "04",
    title: "Electronics & Embedded Systems",
    description:
      "Mempelajari penerapan pemrograman pada perangkat keras melalui mikrokontroler, sensor, dan berbagai komponen elektronik. Mengeksplorasi pengembangan sistem berbasis ESP32, integrasi perangkat, serta penerapan logika pemrograman dalam membangun perangkat elektronik interaktif.",
    side: "bottom",
  },
  {
    number: "05",
    title: "UI/UX & Digital Design",
    description:
      "Mengeksplorasi perancangan pengalaman dan antarmuka digital dengan memperhatikan struktur visual, tipografi, komposisi, konsistensi, serta interaksi pengguna. Menggabungkan pemahaman teknis dan kreativitas dalam menghasilkan desain yang fungsional dan memiliki identitas visual.",
    side: "top",
  },
  {
    number: "06",
    title: "Technical Research & Exploration",
    description:
      "Memperluas wawasan melalui eksplorasi teknologi, studi dokumentasi, eksperimen teknis, dan pemahaman konsep komputasi. Memiliki ketertarikan terhadap berbagai bidang teknologi, termasuk keamanan informasi, kriptografi, dan pengembangan sistem digital.",
    side: "bottom",
  },
  {
    number: "07",
    title: "Digital Project Management",
    description:
      "Mengelola pengembangan proyek pribadi mulai dari perumusan ide, perencanaan kebutuhan, pemilihan teknologi, hingga implementasi dan pemeliharaan. Mengembangkan kemampuan dalam mengorganisasi pekerjaan, menentukan prioritas, serta menjaga keberlanjutan proyek.",
    side: "top",
  },
  {
    number: "08",
    title: "Creative Technology & Multimedia",
    description:
      "Mengeksplorasi perpaduan teknologi dan kreativitas melalui desain grafis, videografi, serta produksi konten digital. Mengembangkan pemahaman mengenai proses kreatif, pengolahan media, dan pemanfaatan teknologi sebagai sarana untuk menghasilkan karya visual.",
    side: "bottom",
  },
  {
    number: "09",
    title: "Academic & Technical Education",
    description:
      "Menempuh pendidikan di bidang Rekayasa Perangkat Lunak (RPL) untuk memperdalam pemahaman mengenai teknologi informasi secara sistematis. Mengembangkan kompetensi melalui pembelajaran akademik, praktik pemrograman, pemecahan masalah, serta penerapan konsep rekayasa perangkat lunak.",
    side: "top",
  },
];

const backWaves: WaveConfig[] = [
  { id: "back-1", name: "back", color: "#BFD7DC", y: 185, amplitude: 2, duration: "32s" },
  { id: "back-2", name: "back", color: "#97BAC3", y: 215, amplitude: 3, duration: "26s" },
  { id: "back-3", name: "back", color: "#74A0AA", y: 250, amplitude: 5, duration: "22s" },
];

const frontWaves: WaveConfig[] = [
  { id: "front-1", name: "front", color: "#517E8A", y: 280, amplitude: 6, duration: "16s" },
];

function cubicBezierPoint(t: number, p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D): Point2D {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function cubicBezierTangent(t: number, p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D): Point2D {
  const u = 1 - t;
  return {
    x:
      3 * u * u * (p1.x - p0.x) +
      6 * u * t * (p2.x - p1.x) +
      3 * t * t * (p3.x - p2.x),
    y:
      3 * u * u * (p1.y - p0.y) +
      6 * u * t * (p2.y - p1.y) +
      3 * t * t * (p3.y - p2.y),
  };
}

function WaveLayer({ wave, staticY }: WaveLayerProps) {
  const y = staticY !== undefined ? staticY : wave.y;
  const endY = 320;
  const amp = wave.amplitude;

  return (
    <div className={`${styles.wave} ${styles[wave.name]}`}>
      <div
        className={styles.waveTrack}
        style={{ animationDuration: wave.duration }}
      >
        {[0, 1, 2].map((item) => (
          <svg key={item} viewBox="0 0 900 320" preserveAspectRatio="none">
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

export default function Home() {
  const { go } = useTransition();
  const { t } = useLang();

  const [images, setImages] = useState<ImageFeatured[]>([]);
  const [activeExperience, setActiveExperience] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(1200);

  const logged = useRef(false);
  const experienceSectionRef = useRef<HTMLElement>(null);
  const experienceTrackRef = useRef<HTMLDivElement>(null);
  const experiencePathRef = useRef<SVGPathElement>(null);
  const animationFrame = useRef<number | null>(null);

  const edgePadding = viewportWidth / 2;
  const travelDistance = (experiences.length - 1) * EXPERIENCE_GAP;
  const experienceWidth = travelDistance + viewportWidth;

  const experiencePoints = useMemo<Point2D[]>(
    () =>
      experiences.map((experience, index) => ({
        x: edgePadding + index * EXPERIENCE_GAP,
        y: experience.side === "top" ? 500 : 360,
      })),
    [edgePadding]
  );

  const timelinePath = useMemo(() => {
    return experiencePoints
      .map((point, index) => {
        if (index === 0) return `M ${point.x} ${point.y}`;

        const previous = experiencePoints[index - 1];
        const middleX = (previous.x + point.x) / 2;

        return `C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
      })
      .join(" ");
  }, [experiencePoints]);

  const boatTransformStyle = useMemo(() => {
    if (experiencePoints.length === 0) {
      return { left: "0px", top: "50%", transform: "translate(-50%, -65%)" };
    }

    if (experiencePoints.length === 1) {
      const only = experiencePoints[0];
      return {
        left: `${only.x}px`,
        top: `${(only.y / 900) * 100}%`,
        transform: "translate(-50%, -65%)",
      };
    }

    const segmentCount = experiencePoints.length - 1;
    const scaled = Math.max(0, Math.min(segmentCount - 0.00001, scrollProgress * segmentCount));
    const segmentIndex = Math.floor(scaled);
    const localT = scaled - segmentIndex;

    const p0 = experiencePoints[segmentIndex];
    const p3 = experiencePoints[segmentIndex + 1];
    const midX = (p0.x + p3.x) / 2;
    const p1: Point2D = { x: midX, y: p0.y };
    const p2: Point2D = { x: midX, y: p3.y };

    const pos = cubicBezierPoint(localT, p0, p1, p2, p3);
    const tan = cubicBezierTangent(localT, p0, p1, p2, p3);
    const angleDeg = (Math.atan2(tan.y, tan.x) * 180) / Math.PI;
    const clampedAngle = Math.max(-18, Math.min(18, angleDeg));

    return {
      left: `${pos.x}px`,
      top: `${(pos.y / 900) * 100}%`,
      transform: `translate(-50%, -65%) rotate(${clampedAngle.toFixed(2)}deg)`,
    };
  }, [experiencePoints, scrollProgress]);

  useEffect(() => {
    if (!logged.current) {
      logged.current = true;
      lyp.info({
        Mess: "Website ini sedang dalam proses pembuatan dengan status 66%",
      });
    }

    fetch("https://cdn.rifaldo.my.id/gallery/best.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setImages(data);
        }
      })
      .catch((err) => console.error("Fetch Error:", err));
  }, []);

  useEffect(() => {
    const updateViewport = () => {
      setViewportWidth(window.innerWidth);
    };

    updateViewport();
    window.addEventListener("resize", updateViewport);

    return () => {
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  useEffect(() => {
    const section = experienceSectionRef.current;
    const track = experienceTrackRef.current;
    const path = experiencePathRef.current;

    if (!section || !track || !path) return;

    const maxScroll = Math.max(0, travelDistance);

    const updateDimensions = () => {
      section.style.height = `${window.innerHeight + maxScroll}px`;
      updateScroll();
    };

    const updateScroll = () => {
      const rect = section.getBoundingClientRect();
      const distance = Math.max(0, Math.min(maxScroll, -rect.top));
      const progress = maxScroll > 0 ? distance / maxScroll : 0;
      const maxProgress = experiences.length - 1;
      const currentProgress = progress * maxProgress;

      track.style.transform = `translate3d(${-distance}px, 0, 0)`;
      path.style.strokeDashoffset = `${1 - progress}`;
      setScrollProgress(progress);

      const activeIndex = Math.min(
        experiences.length - 1,
        Math.max(0, Math.round(currentProgress))
      );

      setActiveExperience((previous) =>
        previous === activeIndex ? previous : activeIndex
      );
    };

    const handleScroll = () => {
      if (animationFrame.current !== null) return;

      animationFrame.current = requestAnimationFrame(() => {
        updateScroll();
        animationFrame.current = null;
      });
    };

    updateDimensions();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateDimensions);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateDimensions);

      if (animationFrame.current !== null) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, [travelDistance, viewportWidth]);

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <section className={styles.zeroSection}>
          <div className={styles.ocean}>
            <div className={styles.sun}></div>
            <WaveLayer wave={backWaves[0]} />
            <h1 className={styles.rifaldo}>{t.home.hero.greeting}</h1>
            <WaveLayer wave={backWaves[1]} />
            <h1 className={styles.saputra}>{t.home.hero.name}</h1>
            <WaveLayer wave={backWaves[2]} />

            <div className={styles.boat}>
              <Image
                src="/image/boat.png"
                alt="Boat"
                width={250}
                height={180}
                unoptimized
                priority
              />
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

        <section className={styles.aboutSection}>
          <div className={styles.aboutHeader}>
            <span>PERKENALAN SINGKAT SAYA</span>
            <button type="button" onClick={() => go("/about")}>
              KETAHUI SAYA LEBIH JAUH
            </button>
          </div>
          <div className={styles.aboutContent}>
            <h2>TENTANG SAYA</h2>
            <p>Saya adalah seorang pelajar yang memiliki ketertarikan besar pada teknologi, khususnya pengembangan perangkat lunak dan dunia informatika. Saya senang mengeksplorasi ide, mempelajari hal baru, serta mengembangkan berbagai proyek sebagai ruang untuk bereksperimen, berkarya, dan terus bertumbuh. Bagi saya, teknologi bukan sekadar alat, melainkan bidang yang menyimpan banyak kemungkinan untuk menciptakan sesuatu yang bermanfaat.</p>
          </div>
          <div className={styles.tagDiv}>
            <span>IT Professional</span>
            <span>Designer Graphic</span>
            <span>Electronics</span>
          </div>
        </section>

        <section className={styles.featuredSection}>
          <h2>My Best Project in a Long Time</h2>
          <h1>Featured Projects</h1>
          <div>
            <div
              style={{
                height: "100vh",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <InfiniteSpiral
                items={images}
                animationMode="auto"
                speed={0.55}
                radius={170}
                cardWidth={130}
                cardHeight={165}
                verticalSpacing={80}
                perspective={1000}
                cardRadius={10}
                centerScale={1.2}
                edgeBlur={6}
                cardsPerTurn={7}
                pauseOnHover
                direction="down"
                rotation={0}
                cardTilt={0}
                edgeFade={0.3}
                imageFit="cover"
                grayscale={0}
              />
            </div>
          </div>
        </section>

        <section
          className={styles.experienceSection}
          ref={experienceSectionRef}
        >
          <div className={styles.experienceSticky}>
            <div className={styles.experienceDecoration}></div>
            <div className={styles.experienceDecorationTwo}></div>

            <div className={styles.experienceHeader}>
              <span>MY JOURNEY</span>
              <h2>
                Explore My <em>Experience.</em>
              </h2>
              <p>A journey of learning, exploring, and creating.</p>
            </div>

            <div
              className={styles.experienceTrack}
              ref={experienceTrackRef}
              style={{ width: `${experienceWidth}px` }}
            >
              <svg
                className={styles.experienceTimeline}
                viewBox={`0 0 ${experienceWidth} 900`}
                preserveAspectRatio="none"
              >
                <path
                  className={styles.experienceTimelineBase}
                  d={timelinePath}
                />
                <path
                  ref={experiencePathRef}
                  className={styles.experienceTimelineProgress}
                  pathLength="1"
                  d={timelinePath}
                />
              </svg>

              <div
                className={styles.experienceBoat}
                style={boatTransformStyle}
              >
                <Image
                  src="/image/boat.png"
                  alt="Journey boat"
                  width={64}
                  height={46}
                  unoptimized
                />
              </div>

              {experiences.map((experience, index) => {
                const point = experiencePoints[index];

                return (
                  <div
                    className={`${styles.experienceItem} ${
                      activeExperience === index ? styles.experienceActive : ""
                    }`}
                    key={`${experience.number}-${experience.title}`}
                    style={{
                      left: `${point.x}px`,
                      top: `${(point.y / 900) * 100}%`,
                    }}
                  >
                    <div className={styles.experienceNode}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                    </div>

                    <div
                      className={`${styles.experienceConnector} ${
                        experience.side === "top"
                          ? styles.connectorTop
                          : styles.connectorBottom
                      }`}
                    ></div>

                    <article
                      className={`${styles.experienceCard} ${
                        experience.side === "top"
                          ? styles.cardTop
                          : styles.cardBottom
                      }`}
                    >
                      <div className={styles.experienceContent}>
                        <div className={styles.experienceCardTop}>
                          <span className={styles.experienceCategory}>
                            {experience.number}
                          </span>
                          <span className={styles.experienceDivider}></span>
                        </div>

                        <h3>{experience.title}</h3>

                        <p>{experience.description}</p>

                        <span className={styles.experienceMore}>
                          {t.home.experience.ej}
                        </span>
                      </div>
                    </article>

                    <span className={styles.experienceNumber}>
                      {String(index + 1).padStart(2, "0")} /{" "}
                      {String(experiences.length).padStart(2, "0")}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className={styles.experienceScrollHint}>
              <span className={styles.experienceScrollIcon}></span>
              <span>{t.home.experience.ste}</span>
            </div>

            <div className={styles.experienceProgress}>
              <span>{String(activeExperience + 1).padStart(2, "0")}</span>
              <span> / {String(experiences.length).padStart(2, "0")}</span>
            </div>
          </div>
        </section>
        <section className={styles.contactSection}>
          <span>Kontak Saya</span>
          <h2>Hubungi <em>Saya</em></h2>
          <p>Anda dapat menghubungi melalui berbagai platform.</p>
        </section>
      </main>
    </div>
  );
}
