// client/src/components/cards/ShortCard.tsx
'use client';

import { useRef, useState, useEffect } from 'react';
import { Share2, Volume2, VolumeX, Check } from 'lucide-react';
import BookmarkButton from '../ui/BookmarkButton';

const getYouTubeId = (urlStr: string) => {
  if (!urlStr) return "";
  if (!urlStr.startsWith("http")) return urlStr; 
  return urlStr.split("/").pop()?.split("?")[0] || "";
};

export default function ShortCard({ short }: { short: any }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isVisible = useRef(false);
  const [isNear, setIsNear] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [copied, setCopied] = useState(false);
  
  const videoId = getYouTubeId(short.media?.[0]?.url);

  const send = (func: string) =>
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');

  // Only the video on screen and its direct neighbours have a YouTube player.
  // (All of them used to load at once, which made swiping stutter.)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const nearby = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), { rootMargin: '100% 0px' });
    const visible = new IntersectionObserver(
      ([entry]) => {
        isVisible.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          send('playVideo');
        } else {
          send('pauseVideo');
          send('mute');
          setIsMuted(true);
        }
      },
      { threshold: 0.5 }
    );
    nearby.observe(el);
    visible.observe(el);
    return () => {
      nearby.disconnect();
      visible.disconnect();
    };
  }, []);

  // The player ignores commands until it has finished starting, so ask again shortly after it loads
  const onPlayerLoad = () => {
    const play = () => isVisible.current && send('playVideo');
    play();
    setTimeout(play, 500);
    setTimeout(play, 1500);
  };

  const toggleMute = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      const command = isMuted ? 'unMute' : 'mute';
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: command, args: [] }), 
        '*'
      );
      setIsMuted(!isMuted);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/full-coverage/${short._id}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: short.headline,
          text: 'Check out this news short from FidesNews',
          url: url
        });
      } catch (err) {
        console.log('Share cancelled or failed');
      }
    } else {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!videoId) return null;

  return (
    <div ref={containerRef} className="w-full h-[100dvh] snap-start snap-always relative flex items-center justify-center bg-black">
      
      {isNear ? (
      <iframe
        ref={iframeRef}
        onLoad={onPlayerLoad}
        className="w-full max-w-md h-[100dvh] object-cover block bg-black pointer-events-auto"
        src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&mute=1&loop=1&playlist=${videoId}&controls=0&rel=0&modestbranding=1`}
        title={short.headline}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
      ) : (
        <div className="h-[100dvh] w-full max-w-md bg-cover bg-center" style={{ backgroundImage: `url(https://img.youtube.com/vi/${videoId}/hqdefault.jpg)` }} />
      )}

      <div className="absolute bottom-0 inset-x-0 max-w-md mx-auto p-6 pb-24 max-md:pb-[calc(2rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none flex items-end justify-between">
        
        <div className="flex-1 pr-4 pointer-events-auto">
          <span className="inline-block px-3 py-1 mb-3 text-xs max-md:text-sm font-semibold bg-brand text-white rounded-full">
            FidesNews
          </span>
          <h2 className="text-white text-xl font-bold leading-snug drop-shadow-lg">
            {short.headline}
          </h2>
        </div>

        <div className="flex flex-col gap-6 pointer-events-auto items-center">
          
          <button onClick={toggleMute} aria-label={isMuted ? "Unmute" : "Mute"} className="flex flex-col items-center gap-1 text-white hover:text-red-400 transition-colors group">
            <div className="p-3 bg-black/40 backdrop-blur-md rounded-full group-hover:bg-white/20 border border-white/10 shadow-lg">
              {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </div>
          </button>

          <div className="text-white hover:text-red-400 transition-colors group cursor-pointer flex flex-col items-center">
            <div className="p-0.5 bg-black/40 backdrop-blur-md rounded-full group-hover:bg-white/20 border border-white/10 shadow-lg flex items-center justify-center">
              <BookmarkButton article={short} className="h-11 w-11 [&_svg]:h-6 [&_svg]:w-6 [&_svg]:!text-white" />
            </div>
          </div>

          <button onClick={handleShare} aria-label={copied ? "Link copied" : "Share"} className="flex flex-col items-center gap-1 text-white hover:text-blue-400 transition-colors group">
            <div className="p-3 bg-black/40 backdrop-blur-md rounded-full group-hover:bg-white/20 border border-white/10 shadow-lg">
              {copied ? <Check className="w-6 h-6 text-green-400" /> : <Share2 className="w-6 h-6" />}
            </div>
          </button>

        </div>
      </div>
    </div>
  );
}