import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Saved News",
  robots: { index: false },
};

export default function SavedLayout({ children }: { children: React.ReactNode }) {
  return children;
}
