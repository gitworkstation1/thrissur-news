import { Article } from "@/lib/types";
import Image from "@/components/ui/SafeImage";
import StoryTime from "@/components/ui/StoryTime";

export default function NewsCard({ article }: { article: Article }) {
  const imageUrl = article.media && article.media.length > 0 && article.media[0].type === 'image' 
    ? article.media[0].url 
    : '/placeholder.svg'; 


  const displayPlace = article.location?.landmark 
    ? `${article.location.landmark}, ${article.location.ward}` 
    : article.location?.ward;

  // ⚡ NEW: Detect if the headline contains Malayalam characters
  const isMalayalam = /[\u0D00-\u0D7F]/.test(article.headline || "");

  return (
    <div className="flex gap-4 p-4 border border-line rounded-2xl group cursor-pointer bg-tile transition duration-[120ms] hover:border-fg/20 overflow-hidden">
      
      {/* ⚡ THE FIX: Added min-w-0 to prevent long words from pushing the layout wide */}
      <div className="flex-1 flex flex-col justify-start min-w-0">
        {/* ⚡ Applied font-body here for meta strings to keep them readable */}
        <p className="font-body text-accent text-xs max-md:text-sm font-semibold mb-1 shrink-0">
          {article.category || 'Latest'}
        </p>
        
        {/* ⚡ THE FIX: Injected font-headline for sleek typography pairing */}
        <h2 
          lang={isMalayalam ? "ml" : "en"} // ⚡ Dynamic language attribute for hyphens
          className={`font-headline font-bold leading-[1.35] text-fg group-hover:text-accent transition-colors line-clamp-3 ${ // ⚡ Use automatic hyphens
 isMalayalam ? 'text-base max-md:leading-[1.45] md:text-lg tracking-normal' : 'text-base md:text-lg tracking-tight'
 }`}>
          {article.headline}
        </h2>
        
        {/* --- Credit Display in Card --- */}
        {article.credits && (article.credits.reporter || article.credits.photographer) && (
          <div className="flex items-center gap-2 mt-2 shrink-0">
            {(article.credits.reporter || article.credits.photographer) && (
              <div className="flex items-center gap-2 bg-fill py-0.5 px-2 rounded-full border border-line w-fit max-w-full">
                {(article.credits.reporter?.avatarUrl || article.credits.photographer?.avatarUrl) && (
                  <div className="w-3.5 h-3.5 relative rounded-full overflow-hidden shrink-0">
                    <Image 
                      src={article.credits.reporter?.avatarUrl || article.credits.photographer?.avatarUrl || ''} 
                      alt="Author" 
                      fill 
                      className="object-cover" 
                    />
                  </div>
                )}
                {/* ⚡ Styled reporter name with font-body font variant */}
                <span className="font-body text-xs max-md:text-sm font-bold text-fg2 truncate">
                  By {article.credits.reporter?.name || article.credits.photographer?.name}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ⚡ Styled date/location metrics with font-body font variant */}
        <p className="font-body text-fg2 text-xs max-md:text-sm mt-auto pt-2 font-medium shrink-0 truncate">
          {displayPlace && <>{displayPlace} • </>}<StoryTime value={article.createdAt} short />
        </p>
      </div>

      <Image
        src={imageUrl}
        alt={article.headline}
        width={120}
        height={120}
        className="w-[100px] h-[100px] md:w-[120px] md:h-[120px] object-cover rounded-xl shrink-0 bg-fill"
      />
    </div>
  );
}