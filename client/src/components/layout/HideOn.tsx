"use client";
import { usePathname } from "next/navigation";

// Hides its children on the given routes. `exact` matches a whole path, `prefixes` matches a path and everything under it.
export default function HideOn({
  exact = [],
  prefixes = [],
  children,
}: {
  exact?: string[];
  prefixes?: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "";
  if (exact.includes(pathname) || prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return <>{children}</>;
}
