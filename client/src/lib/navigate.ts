// Tells the page skeleton that a new page was asked for (see components/layout/PageSkeleton).
// Links are noticed automatically; call this next to router.push().
export const NAVIGATE_EVENT = "fides-navigate";
export function announce(href: string) {
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: href }));
}
