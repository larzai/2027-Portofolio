import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Montserrat } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

import Transition from "@/components/Transition";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { LangProvider } from "@/contexts/Language";

const heathergreen = localFont({
  src: "../../public/fonts/heathergreen.otf",
  variable: "--font-heathergreen",
});

const amoria = localFont({
  src: "../../public/fonts/amoria.otf",
  variable: "--font-amoria",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

const SITE_URL = "https://www.rifaldo.my.id";
const DEFAULT_TITLE = "Rifaldo Saputra — Portofolio";
const DEFAULT_DESCRIPTION =
  "Rifaldo Saputra Portofolio tentang, jalan, dan karya.";
const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/thumbnail.png`;

export const viewport: Viewport = {
  themeColor: "#517E8A",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s — Rifaldo Saputra",
  },
  description: DEFAULT_DESCRIPTION,
  icons: {
    icon: "/assets/tab-icon.png",
    shortcut: "/assets/tab-icon.png",
    apple: "/assets/tab-icon.png",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Rifaldo Saputra Portofolio",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} ${montserrat.variable} ${heathergreen.variable} ${amoria.variable}`}
    >
      <body>
        <LangProvider>
          <Transition>
            <Navigation />
            {children}
            <Footer />
          </Transition>
        </LangProvider>
      </body>
    </html>
  );
}
