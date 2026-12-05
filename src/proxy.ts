import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Phase 1: locale negotiation + redirects (/ -> /en|/fr|/ar).
// Phase 4 will compose Supabase session refresh into this same proxy.
export default createMiddleware(routing);

export const config = {
  // Everything except API routes, Next internals, and files with an extension.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
