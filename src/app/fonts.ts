import { Amiri, Bodoni_Moda, IBM_Plex_Sans_Arabic, Inter_Tight } from "next/font/google";

// Self-hosted by next/font at build time: no runtime request to Google, no layout shift.

/** Display: a high-contrast didone with an optical-size axis, so headlines stay sharp
 *  at 10rem and captions stay readable at small sizes. */
export const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
});

/** UI and body text: a compact grotesk that stays quiet next to the didone. */
export const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

// Arabic faces aren't preloaded: browsers only download them when Arabic text renders,
// so EN/FR visitors don't pay for them.

/** Arabic display: a classical Naskh with the same calligraphic contrast as Bodoni. */
export const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-amiri",
  display: "swap",
  preload: false,
});

/** Arabic UI and body text. */
export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-plex-arabic",
  display: "swap",
  preload: false,
});

export const fontVariables = [bodoni, interTight, amiri, plexArabic]
  .map((f) => f.variable)
  .join(" ");
