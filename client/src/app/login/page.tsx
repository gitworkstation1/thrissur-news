// client/src/app/login/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Loader2, ShieldAlert } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const [done, setDone] = useState(false);
  const [attempt, setAttempt] = useState(0); // a wrong password nudges the card once per try
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Shows or hides what was typed, keeping the cursor where it was
  const toggleVisible = () => {
    const input = inputRef.current;
    const at = input?.selectionStart ?? null;
    setVisible((v) => !v);
    requestAnimationFrame(() => {
      input?.focus();
      if (at !== null) input?.setSelectionRange(at, at);
    });
  };

  useEffect(() => {
    if (attempt > 0) inputRef.current?.focus();
  }, [attempt]);

  const fail = (message: string) => {
    setError(message);
    setAttempt((n) => n + 1);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        // Success! Redirect to the dashboard
        setVisible(false);
        setDone(true);
        router.push('/dashboard');
        router.refresh(); // Force a hard refresh to bypass caching
      } else {
        fail("That password isn't right. Try again.");
      }
    } catch (err) {
      fail("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-page flex flex-col justify-center items-center p-4 max-md:min-h-0 max-md:justify-start max-md:pb-16 max-md:pt-6">
      <div key={attempt} className={`relative w-full max-w-md overflow-hidden bg-tile p-8 max-md:p-6 rounded-3xl border border-line shadow-float ${error ? "nudge" : attempt === 0 ? "pop-in" : ""}`}>
        {/* The red rule on top fills up while signing in */}
        <span aria-hidden="true" className={`absolute left-0 top-0 h-1 w-full origin-left bg-brand transition-transform ease-glide ${done ? "scale-x-100 duration-240" : isLoading ? "scale-x-75 duration-[1800ms]" : "scale-x-0 duration-240"}`} />

        <div className="flex justify-center mb-6">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-240 ${done ? "bg-green-600 text-white" : "bg-brand/10 text-accent"}`}>
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 11V7.500a4 4 0 0 1 8 0V11" className={`transition-transform duration-240 ease-swift [transform-box:fill-box] [transform-origin:100%_100%] ${done ? "-translate-y-0.5 rotate-[24deg]" : ""}`} />
              <rect x="5" y="11" width="14" height="9.500" rx="3" />
              <path d="M12 14.800v2" />
            </svg>
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-fg tracking-tight mb-2">
            Fides<span className="text-accent">News</span>
          </h1>
          <p className="text-sm text-fg2">CCA - For Admin Use Only</p>
        </div>

        {error && (
          <div role="alert" className="mb-6 p-4 bg-brand/10 rounded-xl flex items-center gap-3 text-accent text-sm font-semibold">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-fg">Password</label>
            <div className="relative">
              <input
                ref={inputRef}
                id="admin-password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => setCaps(e.getModifierState("CapsLock"))}
                onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
                onBlur={() => setCaps(false)}
                aria-invalid={Boolean(error)}
                aria-describedby={caps ? "caps-note" : undefined}
                placeholder="Enter password"
                required
                className="h-14 w-full rounded-xl border border-line bg-fill pl-5 pr-16 text-base font-medium text-fg !outline-none transition duration-[120ms] placeholder:text-fg2 focus:border-brand focus:bg-tile focus:ring-4 focus:ring-brand/15"
              />
              <button
                type="button"
                onClick={toggleVisible}
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                className="absolute right-1 top-1 flex h-12 w-12 items-center justify-center rounded-lg text-fg2 transition-colors hover:bg-fill hover:text-fg"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  <path d="M4 4l16 16" pathLength={1} strokeDasharray="1" className="transition-[stroke-dashoffset] duration-240 ease-glide" style={{ strokeDashoffset: visible ? 1 : 0 }} />
                </svg>
              </button>
            </div>
            {caps && <p id="caps-note" className="mt-2 text-sm text-fg2">Caps Lock is on.</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading || done}
            className="group w-full h-14 flex items-center justify-center gap-2 bg-brand hover:bg-brand-deep text-white text-base font-semibold rounded-xl transition duration-[120ms] active:scale-[0.98] disabled:cursor-default"
          >
            {done ? (
              <><Check className="w-5 h-5" /> Signed in</>
            ) : isLoading ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Signing in</>
            ) : (
              <>Sign in <ArrowRight className="w-5 h-5 transition-transform duration-[120ms] group-hover:translate-x-1" /></>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
