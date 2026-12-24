import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sudoku",
  description: "Play a quick game of Sudoku.",
  alternates: { canonical: "/games/sudoku" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
