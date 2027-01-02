"use client"
import Link from "next/link";
import TextLoop from './TextLoop';

import "./styles/Footer.css";

export default function Footer() {
  return (
    
    <section className="footerSection">
<TextLoop
  text="React ✦ Bits"
  shape="wave"
  speed={85}
  direction="forward"
  separator="✦"
  curviness={36}
  tilt={0}
  fontSize={40}
  fontWeight={800}
  letterSpacing={1.5}
  uppercase
  ribbon
  ribbonColor="#70aebe"
  ribbonWidth={70}
  edgeFade={0}
  cross
  crossAngle={29}
  draggable
  scrollBoost={1.5}
  outline={false}
  pauseOnHover
  outlineWidth={1.5}
  color="#120f17"
/>
<svg style={{ marginBottom: "-15px" }} viewBox="0 0 900 70" preserveAspectRatio="none">
  <path
    fill="#517E8A"
    d="M0 10 C75 4, 150 4, 225 10 S375 16, 450 10 S600 4, 675 10 S825 16, 900 10 V70 H0 Z"
  />
</svg>


      <footer className="footer">
        <div className="footerTop">
          <div className="footerBrand">
            <h2>RIFALDO.</h2>
            <p>
              Building ideas into digital experiences through technology,
              creativity, and continuous learning.
            </p>
          </div>

          <div className="footerNavigation">
            <div className="footerGroup">
              <h3>Navigation</h3>
              <a href="/">Home</a>
              <a href="/about">About</a>
              <a href="/gallery">Gallery</a>
              <a href="/contact">Contact</a>
            </div>

            <div className="footerGroup">
              <h3>Connect</h3>
              <a href="https://github.com/larzai" target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
              <a href="mailto:hello@rifaldo.my.id">Email ↗</a>
            </div>
          </div>
        </div>

        <div className="footerBottom">
          <span>© {new Date().getFullYear()} Rifaldo Saputra.</span>
          <span>Designed & Developed with curiosity.</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </section>
  );
}