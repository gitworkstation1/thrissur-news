import type { Metadata } from "next";
import { fetchArticles } from "@/lib/api";
import { Article } from "@/lib/types";
import Link from "next/link";
import Image from "@/components/ui/SafeImage";
import React from "react";
import Morph from "@/components/ui/Morph";
import { Play } from "lucide-react";
import StoryTime from "@/components/ui/StoryTime";
import { langOf } from "@/lib/format";
import { DEFAULT_OG_IMAGE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

import PageTransition from "@/components/layout/PageTransition";
import CategoryMenu from "@/components/layout/CategoryMenu";
import BreakingNewsCarousel from "@/components/sections/BreakingNewsCarousel";
import QuickReadButton from "@/components/ui/QuickReadButton";
import BookmarkButton from "@/components/ui/BookmarkButton";
import PlacesMenu from "@/components/layout/PlacesMenu";
import HomeAdCard from "@/components/ad/HomeAdCard";
import ShowsSection from "@/components/sections/ShowsSection";
import LiveTVSection from "@/components/sections/LiveTVSection";


export const revalidate = 60;

type HomeProps = { searchParams: Promise<{ category?: string; ward?: string }> };

// Each section and area gets its own title and address in Google, instead of all counting as the home page
export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
  const { category, ward } = await searchParams;
  const cat = category && category !== "News" ? category : "";
  if (!cat && !ward) {
    return { title: { absolute: "Fides News | Thrissur Local Updates" }, description: SITE_DESCRIPTION, alternates: { canonical: "/" } };
  }
  const title = cat && ward ? `${cat} news from ${ward}` : cat ? `${cat} news from Thrissur` : `${ward} news`;
  const description = `The latest ${cat ? `${cat.toLowerCase()} ` : ""}stories from ${ward || "across Thrissur"}, reported by Fides News.`;
  const query = new URLSearchParams({ ...(cat && { category: cat }), ...(ward && { ward }) });
  const url = `/?${query}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} | ${SITE_NAME}`, description, url, images: [{ url: DEFAULT_OG_IMAGE, alt: SITE_NAME }] },
  };
}

export default async function Home({ searchParams }: HomeProps) {
  const resolvedParams = await searchParams;
  const selectedCategory = resolvedParams?.category;
  const selectedWard = resolvedParams?.ward;

  let globalData = { articles: [] as Article[] };
  let localData = { articles: [] as Article[] };
  let adsData = { articles: [] as any[] };

  try {
    globalData = await fetchArticles(
      selectedCategory,
      "",
      1,
      20,
      "published",
      "All Places",
    );

    adsData = await fetchArticles(
      "Advertisement",
      "",
      1,
      15,
      "published",
      "All Places",
    );

    if (selectedWard && selectedWard !== "All Places") {
      localData = await fetchArticles(
        selectedCategory,
        "",
        1,
        15,
        "published",
        selectedWard,
      );
    } else {
      localData = globalData;
    }
  } catch (err) {
    console.error(err);
  }

  const activeAds = adsData.articles || [];
  const heroAds = activeAds.filter(
    (ad) => ad.location?.landmark === "Homepage Hero",
  );
  const shuffledHeroAds = heroAds.sort(() => 0.5 - Math.random());
  const leftAd = shuffledHeroAds[0] || null;
  const rightAd = shuffledHeroAds[1] || null;

  const allGlobalArticles = (globalData.articles || []).filter(
    (a) => a.category !== "Shorts" && a.category !== "Advertisement",
  );

  if (localData.articles) {
    localData.articles = localData.articles.filter(
      (a) => a.category !== "Shorts" && a.category !== "Advertisement",
    );
  }

  let carouselArticles = allGlobalArticles.filter((a) => a.isBreaking);

  const MIN_CAROUSEL_SLIDES = 5;
  if (carouselArticles.length < MIN_CAROUSEL_SLIDES) {
    const nonBreakingNews = allGlobalArticles.filter((a) => !a.isBreaking);
    const neededSlides = MIN_CAROUSEL_SLIDES - carouselArticles.length;
    const fillerArticles = nonBreakingNews.slice(0, neededSlides);
    carouselArticles = [...carouselArticles, ...fillerArticles];
  }

  const topTenNews = allGlobalArticles.slice(0, 10);
  const mainArticle = topTenNews[0];
  const scrollingArticles = topTenNews.slice(1);

  const mainHasVideo =
    mainArticle?.body?.includes("<iframe") ||
    mainArticle?.media?.some(
      (m: any) => m.type === "video" || m.type === "youtube-short",
    );

  const shownArticleIds = new Set(topTenNews.map((a) => a._id));
  const remainingGlobalArticles = allGlobalArticles.filter(
    (a) => !shownArticleIds.has(a._id),
  );

  let localFeedArticles: Article[] = [];
  let moreStoriesArticles: Article[] = [];
  let editorsPickArticles: Article[] = [];

  if (selectedWard && selectedWard !== "All Places") {
    localFeedArticles = localData.articles
      ? localData.articles.slice(0, 15)
      : [];
    moreStoriesArticles = remainingGlobalArticles.slice(0, 8);
    editorsPickArticles = remainingGlobalArticles.slice(8, 16);
  } else {
    // With few stories, everything is already in the Top Ten - show the latest ones here
    // instead of an empty "No recent updates" box.
    localFeedArticles =
      remainingGlobalArticles.length > 0 ? remainingGlobalArticles.slice(0, 10) : allGlobalArticles.slice(0, 10);
    moreStoriesArticles = remainingGlobalArticles.slice(10, 18);
    editorsPickArticles = remainingGlobalArticles.slice(18, 26);
  }

  if (editorsPickArticles.length === 0) {
    editorsPickArticles = allGlobalArticles.slice(0, 6);
  }

  // A story can appear in several columns; only its first appearance animates into the article
  const seen = new Set<string>();
  const firstTime = (id: string) => !seen.has(id) && Boolean(seen.add(id));

  const transitionKey = `${selectedCategory || "News"}-${selectedWard || "AllPlaces"}`;
  const globalKey = selectedCategory || "News";
  const localKey = `${selectedCategory || "News"}-${selectedWard || "AllPlaces"}`;

  const pageTitle =
    selectedCategory && selectedCategory !== "News" ? `${selectedCategory} news` : selectedWard ? `${selectedWard} news` : "Fides News: the latest from Thrissur";
  // A section with no stories yet: say so once, instead of showing several empty boxes
  const isEmpty = allGlobalArticles.length === 0;

  return (
    <div className="page-root relative z-40 w-full overflow-visible pb-24">
      <h1 className="sr-only">{pageTitle}</h1>
      <CategoryMenu />

      <PageTransition transitionKey={globalKey}>
        <div
          id="hero-top-ten"
          className="max-w-[96%] max-md:max-w-none mx-auto px-4 py-6 max-md:pt-4 max-md:pb-0 flex flex-col lg:flex-row gap-8 max-md:gap-0 lg:gap-10 lg:h-[728px] xl:h-[768px]"
        >
          {/* CAROUSEL & DESKTOP AD CONTAINER */}
          <div className="w-full lg:w-[65%] shrink-0 flex flex-col h-full min-h-0">
            {/* ⚡ THE FIX: Removed shadow-sm from this wrapper so it doesn't bleed under the carousel border! */}
            <div className="w-full flex-1 min-h-0 relative rounded-2xl overflow-hidden">
              {isEmpty ? (
                <EmptySection name={selectedCategory} />
              ) : (
                <BreakingNewsCarousel articles={carouselArticles} />
              )}
            </div>

            {/* === ADVERTISEMENT SECTION (hidden when no sponsor has booked this slot) === */}
            {(leftAd || rightAd) && (
              <div className="w-full shrink-0 pt-6 max-md:pt-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs max-md:text-sm font-semibold text-fg2">
                    Advertisement
                  </span>
                </div>

                <div className={`grid grid-cols-1 gap-4 ${leftAd && rightAd ? "md:grid-cols-2" : ""}`}>
                  {[leftAd, rightAd].filter(Boolean).map((ad: any) => (
                    <a
                      key={ad._id}
                      href={ad.externalLink || "#"}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="group relative block w-full h-[100px] sm:h-[120px] bg-page border border-line rounded-2xl overflow-hidden hover:shadow-md transition-shadow duration-240"
                    >
                      {ad.media?.[0]?.url ? (
                        <Image
                          src={ad.media[0].url}
                          alt={ad.headline || "Advertisement"}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center p-4 bg-gradient-to-r from-gray-900 to-gray-800">
                          <h3 className="text-white font-bold text-center text-base">{ad.headline}</h3>
                        </div>
                      )}
                      <div className="absolute top-0 right-0 bg-black/60 text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-bl-lg z-10">
                        Sponsored
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* TOP TEN NEWS CONTAINER */}
          <div className="w-full lg:w-[35%] flex flex-col h-full min-h-0 mt-8 lg:mt-0">
            {/* ⚡ NEW COMPACT LIVE TV WIDGET */}
            <LiveTVSection />
            {!isEmpty && (
              <div className="mb-4 max-md:mb-3 shrink-0">
                <h2 className="section-title">Top ten news</h2>
              </div>
            )}

            {/* ⚡ THE FIX: Removed shadow-sm here too, making it completely flat and perfectly matching the carousel box! */}
            <div className={`border border-line rounded-2xl bg-tile overflow-hidden flex flex-col flex-1 min-h-0 lg:block lg:overflow-y-auto hide-top10-scroll ${isEmpty ? "hidden" : ""}`}>
              {/* Main Article */}
              {mainArticle && (
                <Link
                  href={`/full-coverage/${mainArticle._id}`}
                  className="block relative border-b border-line p-4 bg-tile flex-shrink-0 z-20 group cursor-pointer hover:bg-fill transition-colors"
                >
                  <span className="absolute -right-2 -bottom-4 text-[110px] leading-none font-semibold text-accent opacity-5 dark:opacity-[0.03] z-0 pointer-events-none select-none tracking-tight transition group-hover:scale-[1.03]">
                    1
                  </span>

                  <div className="relative z-10 flex flex-col gap-3">
                    <Morph id={mainArticle._id} on={firstTime(mainArticle._id)}>
<div className="relative overflow-hidden rounded-xl">
                      <Image
                        src={
                          mainArticle.media?.[0]?.url ||
                          "/placeholder.svg"
                        }
                        width={600}
                        height={337}
                        priority
                        className="w-full h-44 max-md:h-52 lg:h-28 object-cover group-hover:scale-[1.03] transition-transform duration-240 ease-glide"
                        alt={mainArticle.headline}
                      />
                      {/* MAIN ARTICLE PLAY ICON */}
                      {mainHasVideo && (
                        <div className="absolute bottom-3 left-3 z-10 w-12 h-12 flex items-center justify-center rounded-full bg-brand shadow-[0_4px_10px_rgba(0,0,0,0.25)] dark:shadow-[0_4px_10px_rgba(0,0,0,0.4)] transform group-hover:scale-[1.03] transition-transform duration-240">
                          <Play className="w-5 h-5 text-white fill-white ml-1" />
                        </div>
                      )}
                      <BookmarkButton
                        article={mainArticle}
                        className="absolute top-3 right-3 bg-white/95 dark:bg-black/80 backdrop-blur-md p-2.5 max-md:h-11 max-md:w-11 rounded-full shadow-lg hover:scale-[1.03] transition-transform z-20"
                      />
                    </div>
</Morph>
                    <div>
                      <span className="text-xs max-md:text-sm text-accent font-semibold border-t-[3px] border-[#e3000f] pt-1 inline-block mb-1 ">
                        {mainArticle.category || "Latest"}{" "}
                        {mainArticle.location?.ward &&
                          `• ${mainArticle.location.ward}`}
                      </span>
                      <h3 lang={langOf(mainArticle.headline)} className="font-bold text-lg leading-snug max-md:leading-[1.4] text-fg group-hover:text-accent transition-colors">
{mainArticle.headline}
                      </h3>
                      <p className="text-xs max-md:text-sm text-fg2 mt-2">
<StoryTime value={mainArticle.createdAt} />
</p>
                    </div>
                  </div>
                </Link>
              )}

              <style
                dangerouslySetInnerHTML={{
                  __html: `
                .hide-top10-scroll::-webkit-scrollbar {
                  display: none !important;
                  width: 0 !important;
                  height: 0 !important;
                }
                .hide-top10-scroll {
                  -ms-overflow-style: none !important;
                  scrollbar-width: none !important;
                }
              `,
                }}
              />

              {/* The lead story and the other nine scroll together as one list on computers */}
              <div className="flex-1 relative min-h-0">
                <div className="flex flex-col">
                  {scrollingArticles.map((item, idx) => {
                    const hasVideo =
                      item.body?.includes("<iframe") ||
                      item.media?.some(
                        (m: any) =>
                          m.type === "video" || m.type === "youtube-short",
                      );

                    return (
                      <Link
                        href={`/full-coverage/${item._id}`}
                        key={item._id}
                        className="block relative border-b border-line p-4 last:border-0 group cursor-pointer hover:bg-fill transition-colors overflow-hidden"
                      >
                        <span className="absolute -right-2 -bottom-4 text-[110px] leading-none font-semibold text-accent opacity-5 dark:opacity-[0.03] z-0 pointer-events-none select-none tracking-tight transition group-hover:scale-[1.03]">
                          {idx + 2}
                        </span>
                        <div className="relative z-10 flex gap-4 items-start">
                          <Morph id={item._id} on={firstTime(item._id)}>
<div className="relative flex-shrink-0 overflow-hidden rounded-xl ">
                            <Image
                              src={
                                item.media?.[0]?.url ||
                                "/placeholder.svg"
                              }
                              width={96}
                              height={64}
                              className="w-24 h-16 max-md:h-18 object-cover group-hover:scale-[1.03] transition-transform duration-240 ease-glide"
                              alt={item.headline}
                            />
                            {/* SCROLLING ARTICLE PLAY ICON */}
                            {hasVideo && (
                              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                <div className="w-8 h-8 flex items-center justify-center rounded-full bg-[#e3000f]/95 backdrop-blur-sm shadow-md transform group-hover:scale-[1.03] transition-transform duration-240">
                                  <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                                </div>
                              </div>
                            )}
                          </div>
</Morph>

                          <div className="flex-1 pr-8 max-md:min-w-0 max-md:pr-9">
                            <span className="text-xs max-md:text-sm text-accent font-semibold border-[#e3000f] pt-0.5 inline-block mb-1 ">
                              {item.category || "Latest"}{" "}
                              {item.location?.ward && `• ${item.location.ward}`}
                            </span>
                            <h3 lang={langOf(item.headline)} className="font-semibold text-sm max-md:text-base leading-tight max-md:leading-[1.45] line-clamp-2 max-md:line-clamp-3 text-fg group-hover:text-accent transition-colors">
{item.headline}
                            </h3>
                            <p className="text-xs max-md:text-sm text-fg2 mt-1">
<StoryTime value={item.createdAt} />
</p>
                          </div>
                          <BookmarkButton
                            article={item}
                            className="absolute top-0 right-0 p-1 max-md:-top-3 max-md:-right-3 max-md:h-11 max-md:w-11"
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
              <div aria-hidden="true" className="more-below pointer-events-none sticky bottom-0 z-20 -mt-8 h-8 bg-gradient-to-t from-tile to-transparent max-lg:hidden" />
            </div>
          </div>
        </div>
      </PageTransition>

      {/* --- WIDE DIVIDER (Doesn't touch corners) --- */}
      <div className="w-[92%] lg:w-[96%] mx-auto border-b border-line my-10 max-md:hidden"></div>

      <div className="max-w-[96%] max-md:max-w-none mx-auto px-4 py-10 mt-4 max-md:mt-0 max-md:pt-8 max-md:pb-4">
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-md:gap-12 lg:gap-12 items-start ${isEmpty ? "hidden" : ""}`}>
          {/* COLUMN 1: PLACES FEED */}
          <div className="flex flex-col">
            {/* Top Ad Space (Mobile Only) */}
            <div className="mb-6 w-full md:hidden">
              <HomeAdCard />
            </div>

            <PlacesMenu />

            <PageTransition transitionKey={localKey}>
              <div className="flex flex-col flex-1">
                {localFeedArticles.length > 0 ? (
                  localFeedArticles.map((item, index) => {
                    const hasVideo =
                      item.body?.includes("<iframe") ||
                      item.media?.some(
                        (m: any) =>
                          m.type === "video" || m.type === "youtube-short",
                      );

                    return (
                      <React.Fragment key={item._id}>
                        {/* Inject Ad after every 4th article (All Screens) */}
                        {index > 0 && index % 4 === 0 && (
                          <div className="pb-6">
                            <HomeAdCard />
                          </div>
                        )}
                        <Link
                          href={`/full-coverage/${item._id}`}
                          className="group cursor-pointer flex gap-4 items-start border-b border-line pb-6 mb-6 max-md:pb-4 max-md:mb-4 last:border-0 last:mb-0 last:pb-0"
                        >
                          <Morph id={item._id} on={firstTime(item._id)}>
<div className="relative flex-shrink-0 overflow-hidden rounded-xl ">
                            <Image
                              src={
                                item.media?.[0]?.url ||
                                "/placeholder.svg"
                              }
                              width={128}
                              height={96}
                              className="w-32 h-24 max-md:w-28 max-md:h-21 object-cover group-hover:scale-[1.03] transition-transform duration-240 ease-glide"
                              alt={item.headline}
                            />
                            {/* LOCAL FEED PLAY ICON */}
                            {hasVideo && (
                              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                <div className="w-8 h-8 flex items-center justify-center rounded-full bg-[#e3000f]/95 backdrop-blur-sm shadow-md transform group-hover:scale-[1.03] transition-transform duration-240">
                                  <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                                </div>
                              </div>
                            )}
                          </div>
</Morph>

                          <div className="flex-1">
                            <span className="text-xs max-md:text-sm text-accent font-semibold mb-1 block">
                              {item.category} • {item.location?.ward}
                            </span>
                            <h3 lang={langOf(item.headline)} className="font-bold text-base leading-snug max-md:leading-[1.45] max-md:line-clamp-3 text-fg group-hover:text-accent transition-colors mb-2">
{item.headline}
                            </h3>
                            <p className="text-xs max-md:text-sm text-fg2">
<StoryTime value={item.createdAt} />
</p>
                          </div>
                        </Link>
                      </React.Fragment>
                    );
                  })
                ) : (
                  <p className="text-sm text-fg2 italic bg-page p-6 rounded-xl border border-line text-center">
                    {selectedWard && selectedWard !== "All Places"
                      ? `No recent updates from ${selectedWard} yet.`
                      : "No recent updates available."}
                  </p>
                )}
              </div>
            </PageTransition>
          </div>

          {/* COLUMN 2: MORE STORIES */}
          <div className="flex flex-col md:border-l md:border-line md:pl-8 lg:pl-12">
            <div className="flex items-center gap-2 mb-6 max-md:mb-5">
              <h2 className="section-title">
                More Stories
              </h2>
            </div>

            <PageTransition transitionKey={localKey}>
              <div className="flex flex-col">
                {moreStoriesArticles.length > 0 ? (
                  moreStoriesArticles.map((item, index) => {
                    const hasVideo =
                      item.body?.includes("<iframe") ||
                      item.media?.some(
                        (m: any) =>
                          m.type === "video" || m.type === "youtube-short",
                      );

                    return (
                      <React.Fragment key={item._id}>
                        {/* Inject Ad after every 4th article (All Screens) */}
                        {index > 0 && index % 4 === 0 && (
                          <div className="pb-6">
                            <HomeAdCard />
                          </div>
                        )}
                        <Link
                          href={`/full-coverage/${item._id}`}
                          className="group cursor-pointer flex gap-4 items-center mb-6 pb-6 max-md:pb-4 max-md:mb-4 max-md:items-start border-b border-line last:border-0 last:mb-0 last:pb-0"
                        >
                          <Morph id={item._id} on={firstTime(item._id)}>
<div className="relative flex-shrink-0 overflow-hidden rounded-xl ">
                            <Image
                              src={
                                item.media?.[0]?.url ||
                                "/placeholder.svg"
                              }
                              width={112}
                              height={80}
                              className="w-28 h-20 max-md:h-21 object-cover transition-transform duration-240 ease-glide group-hover:scale-[1.03]"
                              alt={item.headline}
                            />
                            {/* MORE STORIES PLAY ICON */}
                            {hasVideo && (
                              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                <div className="w-8 h-8 flex items-center justify-center rounded-full bg-[#e3000f]/95 backdrop-blur-sm shadow-md transform group-hover:scale-[1.03] transition-transform duration-240">
                                  <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                                </div>
                              </div>
                            )}
                          </div>
</Morph>

                          <div className="flex-1">
                            <span className="text-xs max-md:text-sm text-accent font-semibold mb-1 block">
                              {item.category || "Latest"} •{" "}
                              {item.location?.ward}
                            </span>
                            <h3 lang={langOf(item.headline)} className="font-bold text-sm max-md:text-base leading-snug max-md:leading-[1.45] line-clamp-2 max-md:line-clamp-3 text-fg group-hover:text-accent transition-colors mb-1">
{item.headline}
                            </h3>
                            <p className="text-xs max-md:text-sm text-fg2">
<StoryTime value={item.createdAt} />
</p>
                          </div>
                        </Link>
                      </React.Fragment>
                    );
                  })
                ) : (
                  <p className="rounded-xl border border-line bg-tile p-6 text-center text-sm text-fg2">
                    More stories coming soon! Stay tuned for the latest updates.
                  </p>
                )}
              </div>
            </PageTransition>
          </div>
          

          {/* COLUMN 3: EDITOR'S PICK */}
          <div className="flex flex-col lg:border-l lg:border-line lg:pl-12">
            <div className="flex items-center gap-2 mb-6 max-md:mb-5">
              <h2 className="section-title">
                Editor&apos;s Pick
              </h2>
            </div>

            <PageTransition transitionKey={localKey}>
              <div className="flex flex-col">
                {editorsPickArticles.length > 0 ? (
                  editorsPickArticles.map((item, index) => {
                    const hasVideo =
                      item.body?.includes("<iframe") ||
                      item.media?.some(
                        (m: any) =>
                          m.type === "video" || m.type === "youtube-short",
                      );

                    return (
                      <React.Fragment key={`editor-${item._id}`}>
                        {/* Inject Ad after every 4th article (All Screens) */}
                        {index > 0 && index % 4 === 0 && (
                          <div className="pb-6">
                            <HomeAdCard />
                          </div>
                        )}
                        <Link
                          href={`/full-coverage/${item._id}`}
                          className="group cursor-pointer flex gap-4 items-center mb-6 pb-6 max-md:pb-4 max-md:mb-4 max-md:items-start border-b border-line last:border-0 last:mb-0 last:pb-0"
                        >
                          <Morph id={item._id} on={firstTime(item._id)}>
<div className="relative flex-shrink-0 overflow-hidden rounded-xl ">
                            <Image
                              src={
                                item.media?.[0]?.url ||
                                "/placeholder.svg"
                              }
                              width={112}
                              height={80}
                              className="w-28 h-20 max-md:h-21 object-cover transition-transform duration-240 ease-glide group-hover:scale-[1.03]"
                              alt={item.headline}
                            />
                            {/* EDITORS PICK PLAY ICON */}
                            {hasVideo && (
                              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                <div className="w-8 h-8 flex items-center justify-center rounded-full bg-[#e3000f]/95 backdrop-blur-sm shadow-md transform group-hover:scale-[1.03] transition-transform duration-240">
                                  <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                                </div>
                              </div>
                            )}
                          </div>
</Morph>

                          <div className="flex-1">
                            <span className="text-xs max-md:text-sm text-accent font-semibold mb-1 block">
                              {item.category || "Latest"} •{" "}
                              {item.location?.ward}
                            </span>
                            <h3 lang={langOf(item.headline)} className="font-bold text-sm max-md:text-base leading-snug max-md:leading-[1.45] line-clamp-2 max-md:line-clamp-3 text-fg group-hover:text-accent transition-colors mb-1">
{item.headline}
                            </h3>
                            <p className="text-xs max-md:text-sm text-fg2">
<StoryTime value={item.createdAt} />
</p>
                          </div>
                        </Link>
                      </React.Fragment>
                    );
                  })
                ) : (
                  <p className="text-sm text-fg2 italic">
                    Editor's picks coming soon!
                  </p>
                )}
              </div>
            </PageTransition>
          </div>
        </div>
      </div>

      {/* --- INJECTED SHOWS SECTION --- */}
      <ShowsSection />
    </div>
  );
}

const POPULAR = ["Local", "Crime", "Politics", "Sports", "Business"];

function EmptySection({ name }: { name?: string }) {
  return (
    <div className="flex h-full min-h-72 flex-col items-center justify-center rounded-2xl border border-line bg-tile p-8 text-center">
      <h2 className="text-xl font-bold text-fg">{name ? `No ${name} stories yet` : "No stories to show right now"}</h2>
      <p className="mt-2 text-sm text-fg2">{name ? "New stories appear here as soon as they are published. Meanwhile, try:" : "Our news server may be waking up. Try again in a minute."}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="flex h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep">Latest news</Link>
        {POPULAR.filter((c) => c !== name).slice(0, 4).map((c) => (
          <Link key={c} href={`/?category=${c}`} className="flex h-11 items-center rounded-full bg-fill px-5 text-sm font-semibold text-fg hover:bg-fill-strong">{c}</Link>
        ))}
      </div>
    </div>
  );
}
