import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Breaking News",
  description: "Live updates and major headlines across Thrissur.",
  alternates: { canonical: "/breaking-news" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
