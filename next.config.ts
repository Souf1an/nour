import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Cache Components: static shell is prerendered, request-dependent UI
  // (currency cookie, cart, session) streams in behind <Suspense>.
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      // Editorial imagery (Unsplash CDN). Removed once images move to Storage in Phase 2.
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" },
      // Supabase Storage (product images). Hostname is project-specific,
      // so we allow any Supabase project; narrow it once the project exists.
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
};

export default withNextIntl(nextConfig);
