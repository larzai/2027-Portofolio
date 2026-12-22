"use client";

import { useRef, useEffect, useState } from "react";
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
  flipVertical?: boolean;
  staticY?: number;
}

const backWaves: WaveConfig[] = [
  { id: "back-1", name: "back", color: "#BFD7DC", y: 185, amplitude: 2, duration: "32s" },
  { id: "back-2", name: "back", color: "#97BAC3", y: 215, amplitude: 3, duration: "26s" },
  { id: "back-3", name: "back", color: "#74A0AA", y: 250, amplitude: 5, duration: "22s" },
];

const frontWaves: WaveConfig[] = [
  { id: "front-1", name: "front", color: "#517E8A", y: 280, amplitude: 6, duration: "16s" },
];

function WaveLayer({ wave, flipVertical = false, staticY }: WaveLayerProps) {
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

export default function Home() {
  const { go } = useTransition();
  const { t } = useLang();

  const [images, setImages] = useState<ImageFeatured[]>([]);

  const logged = useRef(false);

  useEffect(() => {
    /*if (!logged.current) {
      logged.current = true;
      lyp.info({
        Mess: "Website ini sedang dalam proses pembuatan dengan status 40%"
      });
    }*/

    fetch("https://cdn.rifaldo.my.id/gallery/best.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
        return res.json();
      })
      .then((data) => setImages(data))
      .catch((err) => console.error("Fetch Error:", err));
  }, []);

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

        <section className={styles.aboutSection}>
          <div className={styles.aboutHeader}>
            <h2>Learn More About Me</h2>
            <button onClick={() => go("/about")}>Get to Know Me More</button>
          </div>
          <div className={styles.aboutContent}>
            <h1>ABOUT ME</h1>
            <p>I am a vocational high school student with an interest in technology and the digital world. Beyond IT, I also explore writing and visual arts as part of my creative interests. However, my primary focus remains on information technology, with the goal of becoming a well-rounded IT professional, particularly in cryptography and data security.</p>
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
            <div style={{ height: '100vh', position: 'relative', overflow: 'hidden' }}>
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
        <section className={styles.experienceSection}></section>
      </main>
    </div>
  );
}
