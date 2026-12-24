import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "@/components/ui/SafeImage";
import { Clock } from "lucide-react";
import AutoScrollToTop from "@/components/ui/AutoScrollToTop";
import ArticleNavbar from "@/components/layout/ArticleNavbar";
import StoryActions from "@/components/ui/StoryActions";
import StoryTime from "@/components/ui/StoryTime";
import Morph from "@/components/ui/Morph";
import GoogleAd from "@/components/ad/GoogleAd";
import ArticlePopUpAd from "@/components/ad/ArticlePopUpAd";
import { fetchArticleById, fetchArticles } from "@/lib/api";
import { sanitizeIntoBlocks } from "@/lib/sanitize";
import { formatDetailedDate, langOf, plainTextSummary, readTimeMinutes, wasUpdated } from "@/lib/format";
import { DEFAULT_OG_IMAGE, PLACEHOLDER_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

// Rendered on the server and cached for 60s: readers see the story immediately,
// and Google / WhatsApp / Facebook see the full text and the correct preview.
export const revalidate = 60;

type Params = { params: Promise<{ id: string }> };

// One fetch per request, shared by generateMetadata and the page
const getArticle = cache(async (id: string) => {
  const article: any = await fetchArticleById(id).catch(() => null);
  // Never show unpublished drafts to the public
  if (!article || article.status === "draft") return null;
  return article;
});

const firstImage = (article: any) =>
  article.media?.find((m: any) => m?.type === "image" && m?.url)?.url as string | undefined;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const article = await getArticle(id);
  if (!article) return { title: "Story not found", robots: { index: false } };

  const description = plainTextSummary(article.body || article.content) || article.headline;
  const image = firstImage(article) || DEFAULT_OG_IMAGE;
  const url = `/full-coverage/${article._id}`;

  return {
    title: article.headline,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: article.headline,
      description,
      siteName: SITE_NAME,
      publishedTime: article.createdAt,
      modifiedTime: article.updatedAt,
      section: article.category,
      images: [{ url: image, alt: article.headline }],
    },
    twitter: { card: "summary_large_image", title: article.headline, description, images: [image] },
  };
}

export default async function FullCoveragePage({ params }: Params) {
  const { id } = await params;
  const article = await getArticle(id);
  if (!article) notFound();

  // Related stories and ads load in parallel; a failure in either never breaks the story
  const [relatedData, adsData] = await Promise.all([
    fetchArticles(article.category, "", 1, 4, "published", "All Places").catch(() => ({ articles: [] as any[] })),
    fetchArticles("Advertisement", "", 1, 10, "published", "All Places").catch(() => ({ articles: [] as any[] })),
  ]);

  const relatedArticles = (relatedData.articles || [])
    .filter((a: any) => a._id !== article._id && a.category !== "Shorts" && a.category !== "Advertisement")
    .slice(0, 3);

  const ads: any[] = adsData.articles || [];
  const sidebarAd = ads.find((ad) => ad.location?.landmark === "Sidebar Banner");
  const inlineAd = ads.find((ad) => ad.location?.landmark === "Article Inline");
  const popUpAd = ads.find((ad) => ad.location?.landmark === "Full Coverage Pop-up");
  const isDevelopment = process.env.NODE_ENV === "development";

  const imageMedia = article.media?.filter((m: any) => m.type === "image") || [];
  const reporterName = article.credits?.reporter?.name || article.reportedBy;
  const photographerName = article.credits?.photographer?.name || article.photographedBy;
  const hasKeyPoints = Array.isArray(article.keyPoints) && article.keyPoints.length > 0;
  const showCreditsBox = reporterName || photographerName;

  // Sanitized body split into blocks, with an ad slot after every 4th paragraph (max 2)
  const blocks = sanitizeIntoBlocks(article.body || article.content);
  let paragraphCount = 0;
  const bodyBlocks = blocks.map((block, index) => {
    if (block.isParagraph) paragraphCount++;
    const showAd = block.isParagraph && paragraphCount % 4 === 0 && paragraphCount <= 8 && index !== blocks.length - 1;
    return { ...block, showAd };
  });
  const canShowInlineSlot = Boolean(inlineAd) || isDevelopment;

  // Structured data so Google can show the story as a news result
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.headline,
    description: plainTextSummary(article.body || article.content),
    image: [firstImage(article) || `${SITE_URL}${DEFAULT_OG_IMAGE}`],
    datePublished: article.createdAt,
    dateModified: article.updatedAt || article.createdAt,
    articleSection: article.category,
    inLanguage: "ml",
    mainEntityOfPage: `${SITE_URL}/full-coverage/${article._id}`,
    author: reporterName ? [{ "@type": "Person", name: reporterName }] : [{ "@type": "Organization", name: SITE_NAME }],
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/fides-logo.png` } },
  };

  return (
    <div className="w-full min-h-screen bg-page pb-24 max-md:pb-10 selection:bg-red-200 dark:selection:bg-red-900/50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <ArticlePopUpAd ad={popUpAd} />
      <AutoScrollToTop />
      {/* Pass only what the navbar needs (not the whole body) to keep the page payload small */}
      <ArticleNavbar
        article={{
          _id: article._id,
          headline: article.headline,
          category: article.category,
          media: imageMedia.slice(0, 1),
          location: article.location,
          createdAt: article.createdAt,
        }}
      />

      <div className="w-full pt-20 max-md:pt-16">
        <header className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 max-md:pb-5">
          <nav aria-label="Breadcrumb" className="text-xs max-md:text-sm text-fg2 mb-6 max-md:mb-2 max-md:items-center flex gap-2">
            <Link href="/" className="hover:text-accent transition-colors max-md:py-3">Home</Link>
            <span aria-hidden="true">|</span>
            {article.category ? (
              <Link href={`/?category=${encodeURIComponent(article.category)}`} className="hover:text-accent transition-colors max-md:py-3">
                {article.category}
              </Link>
            ) : (
              <span>News</span>
            )}
          </nav>
          <h1 lang={langOf(article.headline)} className="max-w-5xl text-story md:text-3xl lg:text-4xl font-bold text-fg leading-[1.38] md:leading-[1.3] lg:leading-[1.3] mb-6 max-md:mb-4 text-pretty">
            {article.headline}
          </h1>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 border-y border-line py-3 text-sm text-fg2">
            <time dateTime={article.createdAt} className="whitespace-nowrap">Published {formatDetailedDate(article.createdAt)}</time>
            {wasUpdated(article.createdAt, article.updatedAt) && (
              <span className="whitespace-nowrap font-medium text-fg">Updated <StoryTime value={article.updatedAt} /></span>
            )}
            <span className="hidden sm:inline-block text-gray-300 dark:text-gray-600">•</span>
            <span className="flex items-center gap-2 whitespace-nowrap font-bold text-fg">
              <Clock className="w-4 h-4 text-accent" />
              {readTimeMinutes(article.body)} min read
            </span>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 max-md:gap-10 mt-4 max-md:mt-0">
          <article className="lg:col-span-6">

            {/* Credits - only shown if credits exist */}
            {showCreditsBox && (
              <div className="flex flex-col sm:flex-row gap-4 max-md:flex-row max-md:flex-wrap mb-8 max-md:mb-5 p-4 rounded-2xl bg-tile border border-line">
                {reporterName && (
                  <Credit label="Reporter" name={reporterName} avatarUrl={article.credits?.reporter?.avatarUrl} />
                )}
                {reporterName && photographerName && (
                  <div className="hidden sm:block w-px h-10 bg-gray-200 dark:bg-gray-700/50"></div>
                )}
                {photographerName && (
                  <Credit label="Photographer" name={photographerName} avatarUrl={article.credits?.photographer?.avatarUrl} />
                )}
              </div>
            )}

            {/* Photos with individual credits */}
            {imageMedia.length > 0 && (
              <div className="space-y-8 mb-8 max-md:mb-6">
                {imageMedia.map((img: any, index: number) => {
                  const photoCredit = img.credit || photographerName;
                  const caption = img.caption?.trim();
                  return (
                    <figure key={index} className="w-full flex flex-col gap-2">
                      <Morph id={article._id} on={index === 0}>
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-fill">
                        <Image
                          src={img.url}
                          alt={imageMedia.length > 1 ? `${article.headline} - Image ${index + 1}` : article.headline}
                          fill
                          priority={index === 0}
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover"
                        />
                      </div>
                      </Morph>
                      {(caption || photoCredit) && (
                        <figcaption className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-fg2 ${caption ? "justify-between" : "justify-end"}`}>
                          {caption && <span lang={langOf(caption)} className="min-w-0 flex-1 basis-60 leading-relaxed">{caption}</span>}
                          {photoCredit && <span>Photo: <span className="font-medium text-fg">{photoCredit}</span></span>}
                        </figcaption>
                      )}
                    </figure>
                  );
                })}
              </div>
            )}

            {/* Phones and tablets: the summary comes before the story. On wide screens it sits beside it. */}
            {hasKeyPoints && <KeyTakeaways points={article.keyPoints} className="mb-8 lg:hidden" />}

            <div lang={langOf(article.body || article.content)} className="article-body prose dark:prose-invert max-w-none prose-a:text-accent prose-img:rounded-xl">
              {bodyBlocks.map((block, index) => (
                <div key={index} className="w-full">
                  <div dangerouslySetInnerHTML={{ __html: block.html }} />

                  {block.showAd && canShowInlineSlot && (
                    <div className="my-10 flex justify-center w-full not-prose">
                      {inlineAd ? (
                        <a href={inlineAd.externalLink || "#"} target="_blank" rel="noopener noreferrer sponsored" className="block w-full max-w-[728px] h-[90px] md:h-[120px] rounded-xl overflow-hidden hover:shadow-md transition-shadow relative bg-fill group">
                          <Image
                            src={inlineAd.media?.[0]?.url || PLACEHOLDER_IMAGE}
                            alt={inlineAd.headline || "Advertisement"}
                            fill
                            sizes="(max-width: 768px) 100vw, 728px"
                            className="object-cover"
                          />
                          <div className="absolute top-0 right-0 bg-black/60 text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-bl-lg z-10">Sponsored</div>
                          {!inlineAd.media?.[0]?.url && (
                            <div className="absolute inset-0 flex items-center justify-center p-4 bg-gradient-to-r from-gray-900 to-gray-800">
                              <h3 className="text-white font-bold text-center text-lg">{inlineAd.headline}</h3>
                            </div>
                          )}
                        </a>
                      ) : (
                        <div className="w-[320px] h-[50px] md:w-[728px] md:h-[90px] bg-gray-50/50 dark:bg-white/[0.02] border border-dashed border-line rounded-2xl flex items-center justify-center text-center">
                          <span className="text-xs max-md:text-sm text-fg2 font-medium tracking-[0.2em] select-none">Advertisement (dev only)</span>
                        </div>
                      )}
                    </div>
                  )}

                  {block.showAd && !canShowInlineSlot && (
                    <div className="my-10 flex justify-center w-full not-prose empty:hidden">
                      <GoogleAd adSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE || ""} className="w-[320px] h-[50px] md:w-[728px] md:h-[90px]" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <StoryActions article={{ _id: article._id, headline: article.headline, category: article.category, media: imageMedia.slice(0, 1), location: article.location, createdAt: article.createdAt }} />
          </article>

          <aside className="lg:col-span-6 space-y-8">
            {hasKeyPoints && <KeyTakeaways points={article.keyPoints} className="max-lg:hidden" />}

            <div className="flex justify-center w-full sticky top-24 empty:hidden">
              {sidebarAd ? (
                <a href={sidebarAd.externalLink || "#"} target="_blank" rel="noopener noreferrer sponsored" className="block w-[300px] h-[600px] rounded-2xl overflow-hidden hover:shadow-md transition-shadow relative bg-fill group">
                  <Image
                    src={sidebarAd.media?.[0]?.url || PLACEHOLDER_IMAGE}
                    alt={sidebarAd.headline || "Advertisement"}
                    fill
                    sizes="300px"
                    className="object-cover"
                  />
                  <div className="absolute top-0 right-0 bg-black/60 text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-bl-lg z-10">Sponsored</div>
                  {!sidebarAd.media?.[0]?.url && (
                    <div className="absolute inset-0 flex items-center justify-center p-6 bg-gradient-to-b from-gray-900 to-gray-800">
                      <h3 className="text-white font-bold text-center text-xl">{sidebarAd.headline}</h3>
                    </div>
                  )}
                </a>
              ) : isDevelopment ? (
                <div className="w-[300px] h-[600px] bg-gray-50/50 dark:bg-white/[0.02] border border-dashed border-line rounded-2xl flex items-center justify-center text-center">
                  <span className="text-xs max-md:text-sm text-fg2 font-medium tracking-[0.2em] select-none">Advertisement (dev only)</span>
                </div>
              ) : (
                <GoogleAd adSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || ""} className="w-[300px] h-[600px]" />
              )}
            </div>
          </aside>
        </div>

        {relatedArticles.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16 pt-12 max-md:mt-12 max-md:pt-8 border-t border-line ">
            <h2 className="section-title mb-6">More in {article.category}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedArticles.map((related: any) => (
                <Link href={`/full-coverage/${related._id}`} key={related._id} className="group block">
                  <div className="relative aspect-video rounded-xl overflow-hidden mb-4 bg-fill">
                    <Image
                      src={related.media?.[0]?.url || PLACEHOLDER_IMAGE}
                      alt={related.headline}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-240 ease-glide"
                    />
                  </div>
                  <h3 lang={langOf(related.headline)} className="font-bold text-lg leading-snug max-md:leading-[1.42] mb-2 group-hover:text-accent transition-colors">{related.headline}</h3>
                  <StoryTime value={related.createdAt} short className="text-sm text-fg2" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Credit({ label, name, avatarUrl }: { label: string; name: string; avatarUrl?: string }) {
  return (
    <div className="flex items-center gap-3 flex-1">
      {avatarUrl ? (
        <div className="w-10 h-10 relative rounded-full overflow-hidden shrink-0 ">
          <Image src={avatarUrl} alt={name} fill sizes="40px" className="object-cover" />
        </div>
      ) : (
        <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800 flex items-center justify-center shrink-0 border border-white/20">
          <span className="text-fg2 font-bold text-sm">{name.charAt(0).toUpperCase()}</span>
        </div>
      )}
      <div className="flex flex-col">
        <span className="text-xs max-md:text-sm font-bold text-fg2 ">{label}</span>
        <span className="text-sm font-medium text-fg">{name}</span>
      </div>
    </div>
  );
}

function KeyTakeaways({ points, className = "" }: { points: string[]; className?: string }) {
  return (
    <section aria-label="Key takeaways" className={`rounded-3xl border border-line bg-tile p-6 md:p-8 ${className}`}>
      <h2 className="section-title mb-4">Key Takeaways</h2>
      <ul className="space-y-3">
        {points.map((point, index) => (
          <li key={index} lang={langOf(point)} className="flex items-baseline gap-3 text-base leading-relaxed text-fg">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 -translate-y-0.5 rounded-full bg-brand" />
            {point}
          </li>
        ))}
      </ul>
    </section>
  );
}
