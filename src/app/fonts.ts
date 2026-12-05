import { Geist, IBM_Plex_Sans_Arabic, Instrument_Serif, Noto_Naskh_Arabic } from "next/font/google";

// Self-hosted by next/font at build time: no runtime request to Google, no layout shift.
export const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

// Arabic faces aren't preloaded: browsers only download them when Arabic text renders,
// so EN/FR visitors don't pay for them.
export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-plex-arabic",
  display: "swap",
  preload: false,
});

export const naskhArabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500"],
  variable: "--font-naskh",
  display: "swap",
  preload: false,
});

export const fontVariables = [geist, instrumentSerif, plexArabic, naskhArabic]
  .map((f) => f.variable)
  .join(" ");
