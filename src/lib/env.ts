import { z } from "zod";

/**
 * Environment. The store runs without any secrets: the only setting is the public
 * site URL, used for absolute links in metadata, Open Graph and the sitemap.
 * NEXT_PUBLIC_* values must be referenced literally so Next can inline them.
 */
export const siteUrl = z
  .url()
  .default("http://localhost:3000")
  .parse(process.env.NEXT_PUBLIC_SITE_URL || undefined);
