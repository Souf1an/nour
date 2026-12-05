import { notFound } from "next/navigation";

// This segment always 404s, so there is no UI for instant-navigation validation to check.
export const instant = false;

// Any unknown path under a locale renders the localized not-found page
// (inside the locale layout, so header, footer and translations are present).
export default function CatchAll() {
  notFound();
}
