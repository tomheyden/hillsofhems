import { createNavigation } from "next-intl/navigation";

import { routing } from "./routing";

// Drop-in replacements for next/link, useRouter, etc. that preserve the active
// locale segment.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
