"use client";

import { useCallback, useEffect, useState } from "react";

type UnsplashImage = {
  url: string;
  alt: string;
  photographer: string;
  photographerUrl: string;
  unsplashUrl: string;
};

type QuoteResponse = {
  text: string;
  author: string;
lifespan?: string | null;
image: UnsplashImage | null;
};

const FALLBACK_IMAGE = {
  url: "/great-wave.png",
  alt: "The Great Wave off Kanagawa by Katsushika Hokusai",
  photographer: "Art Institute of Chicago",
  photographerUrl: "https://unsplash.com/@artinstituteofchicago",
  unsplashUrl: "https://unsplash.com/photos/ygxDHwEn5X0",
};

export default function QuoteGenerator() {
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const loadQuote = useCallback(async () => {
    setLoading(true);
    setImageLoaded(false);
    setImageError(false);
    try {
      const response = await fetch("/api/quote");
      if (!response.ok) throw new Error("Failed to fetch quote");
      const data = (await response.json()) as QuoteResponse;
      setQuote(data);
    } catch {
      setQuote({
        text: "Every moment is a fresh beginning.",
        author: "T.S. Eliot",
        lifespan: "1888–1965",
        image: null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuote();
  }, [loadQuote]);

  const background = !imageError && quote?.image ? quote.image : FALLBACK_IMAGE;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div className="absolute inset-0 bg-[#1a1a2e]" />
      <img
        key={background.url}
        src={background.url}
        alt={background.alt}
        onLoad={() => setImageLoaded(true)}
        onError={() => setImageError(true)}
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
          imageLoaded ? "opacity-100" : "opacity-0"
        }`}
      />
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px]" />

      <div className="relative z-10 w-full max-w-2xl text-center">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.35em] text-white/60 sm:text-base">
          Daily Inspiration
        </p>

        <div className="rounded-2xl border border-white/10 bg-white/10 p-10 shadow-2xl backdrop-blur-md">
          {loading ? (
            <div className="space-y-4">
              <div className="mx-auto h-6 w-3/4 animate-pulse rounded bg-white/20" />
              <div className="mx-auto h-6 w-1/2 animate-pulse rounded bg-white/20" />
              <div className="mx-auto h-4 w-1/4 animate-pulse rounded bg-white/15" />
            </div>
          ) : (
            <>
              <blockquote className="text-2xl font-light leading-relaxed text-white md:text-3xl">
                &ldquo;{quote?.text}&rdquo;
              </blockquote>
              <p className="mt-6 text-sm font-medium tracking-wide text-white/70">
                — {quote?.author} <span className="text-white/50">({quote?.lifespan ?? "Unknown"})</span>
              </p>
            </>
          )}

          <button
            type="button"
            onClick={loadQuote}
            disabled={loading}
            className="mt-10 rounded-full border border-white/30 bg-white/10 px-8 py-3 text-sm font-medium text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Loading..." : "New Quote"}
          </button>
        </div>

        <p className="mt-6 text-xs text-white/40">
          Photo by{" "}
          <a
            href={background.photographerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-white/60"
          >
            {background.photographer}
          </a>{" "}
          on{" "}
          <a
            href={background.unsplashUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-white/60"
          >
            Unsplash
          </a>
        </p>
      </div>
    </main>
  );
}
