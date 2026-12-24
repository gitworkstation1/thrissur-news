import { fetchArticles } from "@/lib/api";
import { Article } from "@/lib/types";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import InteractiveShortCard from "@/components/cards/InteractiveShortCard";
import InteractiveAdCard from "@/components/cards/InteractiveAdCard";


export const revalidate = 60;

// ⚡ THE HYBRID FALLBACK FUNCTION
const getQuickReadSummary = (article: Article) => {
  // 1. Use the editorial summary if the reporter wrote one
  if (article.quickSummary && article.quickSummary.trim() !== "") {
    return article.quickSummary;
  }

  // 2. Fallback: Strip HTML from the main 'body' and truncate
  if (!article.body) return "";

  const strippedText = article.body.replace(/(<([^>]+)>)/gi, "");
  const cleanText = strippedText.replace(/\s+/g, " ").trim();

  if (cleanText.length > 250) {
    return cleanText.substring(0, 250) + "...";
  }

  return cleanText;
};

export const metadata = {
  title: "Flash Read",
  description: "Quick summaries of the latest Thrissur stories.",
  alternates: { canonical: "/quick-read" },
};

export default async function QuickReadPage() {
  let data = { articles: [] as Article[] };
  try {
    data = await fetchArticles();
  } catch (err) {
    console.error(err);
  }

  const articles = data.articles || [];

  return (
    <div data-own-bar className="fixed inset-0 max-md:top-14 bg-page z-50 flex justify-center selection:bg-[#e3000f]/30">
      <Link
        href="/"
        aria-label="Back to home"
        className="absolute top-20 left-6 max-md:top-6 max-md:left-7 z-60 bg-white/80 dark:bg-black/40 backdrop-blur-md p-3 rounded-full text-fg border border-line hover:bg-gray-100 dark:hover:bg-black/60 transition active:scale-95 "
      >
        <ArrowLeft className="w-6 h-6 max-md:w-5 max-md:h-5" />
      </Link>

      {/* Inside your QuickReadPage return statement */}
      <div className="w-full md:max-w-none h-dvh max-md:h-full overflow-y-auto snap-y snap-mandatory scroll-smooth bg-page hide-scrollbar">
        <h1 className="sr-only">Flash read: quick summaries of the latest stories</h1>
        {articles.map((item, index) => {
          // ⚡ Check if the item is an advertisement (adjust property based on your API)
          if (item.category === "Advertisement") {
            return <InteractiveAdCard key={`ad-${item._id}`} ad={item} />;
          }

          // Otherwise, render the standard news card
          return (
            <InteractiveShortCard
              key={`article-${item._id}`}
              article={item as Article}
              priority={index === 0}
              summaryText={getQuickReadSummary(item as Article)}
            />
          );
        })}
      </div>
    </div>
  );
}
