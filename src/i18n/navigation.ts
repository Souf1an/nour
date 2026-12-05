import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Locale-aware wrappers: <Link href="/cart"> renders /fr/cart when the locale is fr.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
