import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Obituaries",
  description: "Honouring the lives and legacies of those we've lost in our community.",
  alternates: { canonical: "/obituary" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
