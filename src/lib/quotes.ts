import { fetchThemedPhoto, type UnsplashImage } from "@/lib/unsplash";

export type Quote = {
  text: string;
  author: string;
};

export type QuoteResponse = Quote & {
  lifespan: string | null;
  image: UnsplashImage | null;
};

const FALLBACK_QUOTES: Quote[] = [
  {
    text: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
  },
  {
    text: "Believe you can and you're halfway there.",
    author: "Theodore Roosevelt",
  },
  {
    text: "It does not matter how slowly you go as long as you do not stop.",
    author: "Confucius",
  },
  {
    text: "Success is not final, failure is not fatal: it is the courage to continue that counts.",
    author: "Winston Churchill",
  },
  {
    text: "The future belongs to those who believe in the beauty of their dreams.",
    author: "Eleanor Roosevelt",
  },
];

export function getFallbackQuote(): Quote {
  return FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
}

function normalizeAuthor(author: string): string {
  return author
    .trim()
    .toLowerCase()
    .replace(/[\s\-–—]+/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
}

const AUTHOR_LIFESPANS: Record<string, string> = {
  "steve jobs": "1955–2011",
  "theodore roosevelt": "1858–1919",
  "confucius": "551–479 BCE",
  "winston churchill": "1874–1965",
  "eleanor roosevelt": "1884–1962",
  "t s eliot": "1888–1965",
  "ts eliot": "1888–1965",
  "t.s. eliot": "1888–1965",
  "arnold schwarzenegger": "1947–",
  "naval ravikant": "1974–",
  "morihei ueshiba": "1883–1969",
  "ameli a earhart": "1897–1939",
  "amelia earhart": "1897–1939",
  "oscar wilde": "1854–1900",
  "heraclitus": "535 BCE–470 BCE",
  "huang po": "800–850",
  "bodhidharma": "483–540",
  "mahatma gandhi": "1869–1948",
  "marcus aurelius": "121–180",
  "socrates": "470 BCE–399 BCE",
  "lao tzu": "0600 BCE–?",
};

function fetchJsonWithRetry<T = unknown>(url: string, retries = 2): Promise<T> {
  return new Promise(async (resolve, reject) => {
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const response = await fetch(url, {
          cache: "no-store",
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; QuoteGenerator/1.0; +https://example.com)",
            Accept: "application/json",
          },
        });

        if (response.status === 429 && attempt < retries) {
          await new Promise((resolveDelay) => setTimeout(resolveDelay, 500 * (attempt + 1)));
          continue;
        }

        if (!response.ok) {
          return reject(new Error(`Fetch failed ${response.status}`));
        }

        const data = (await response.json()) as T;
        return resolve(data);
      } catch (error) {
        if (attempt === retries) {
          return reject(error);
        }
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 500 * (attempt + 1)));
      }
    }
  });
}

function formatWikidataYear(time: string): string | null {
  const match = time.match(/^([+-]\d{4,})/);
  if (!match) return null;

  const year = Number(match[1]);
  if (Number.isNaN(year)) return null;
  if (year < 0) return `${Math.abs(year)} BCE`;
  return String(year);
}

async function getWikidataLifespanForAuthor(author: string): Promise<string | null> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=${encodeURIComponent(
    author
  )}&srlimit=1&utf8=1`;

  const searchData = await fetchJsonWithRetry<WikiSearchResult>(searchUrl);
  const results = searchData?.query?.search;
  if (!Array.isArray(results) || results.length === 0) return null;

  const pageTitle = results[0].title;
  const pageUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(
    pageTitle
  )}&prop=pageprops&ppprop=wikibase_item&utf8=1`;

  const pageData = await fetchJsonWithRetry<WikiPagePropsResult>(pageUrl);
  const pages = pageData?.query?.pages;
  const page = pages && Object.values(pages)[0];
  const wikibaseItem = page?.pageprops?.wikibase_item;
  if (!wikibaseItem) return null;

  const entityData = await fetchJsonWithRetry<WikidataEntityResult>(
    `https://www.wikidata.org/wiki/Special:EntityData/${encodeURIComponent(wikibaseItem)}.json`
  );
  const entity = entityData?.entities?.[wikibaseItem];
  const claims = entity?.claims;
  if (!claims) return null;

  const birthClaim = claims.P569?.[0]?.mainsnak?.datavalue?.value?.time;
  const deathClaim = claims.P570?.[0]?.mainsnak?.datavalue?.value?.time;
  const birthYear = birthClaim ? formatWikidataYear(birthClaim) : null;
  const deathYear = deathClaim ? formatWikidataYear(deathClaim) : null;

  if (!birthYear && !deathYear) return null;
  return deathYear ? `${birthYear ?? "Unknown"}–${deathYear}` : `${birthYear ?? "Unknown"}–`;
}

type WikiSearchResult = {
  query?: {
    search?: Array<{ title: string }>;
  };
};

type WikiPagePropsResult = {
  query?: {
    pages?: Record<string, { pageprops?: { wikibase_item?: string } }>;
  };
};

type WikidataEntityResult = {
  entities?: Record<
    string,
    {
      claims?: Record<string, Array<{ mainsnak?: { datavalue?: { value?: { time?: string } } } }>>;
    }
  >;
};

const lifespanCache: Record<string, string | null> = {};

export async function getAuthorLifespan(author: string): Promise<string | null> {
  const normalized = normalizeAuthor(author);
  if (!normalized || normalized === "unknown") return null;
  if (normalized in lifespanCache) return lifespanCache[normalized];

  const staticLifespan = AUTHOR_LIFESPANS[normalized] ?? null;
  if (staticLifespan) {
    lifespanCache[normalized] = staticLifespan;
    return staticLifespan;
  }

  try {
    const wikidataLifespan = await getWikidataLifespanForAuthor(author);
    lifespanCache[normalized] = wikidataLifespan;
    return wikidataLifespan;
  } catch {
    lifespanCache[normalized] = null;
    return null;
  }
}

async function fetchFromZenQuotes(): Promise<Quote | null> {
  const response = await fetch("https://zenquotes.io/api/random", {
    cache: "no-store",
  });

  if (!response.ok) return null;

  const data = (await response.json()) as Array<{ q: string; a: string }>;
  if (!data[0]) return null;

  return { text: data[0].q, author: data[0].a };
}

async function fetchFromTypeFit(): Promise<Quote | null> {
  const response = await fetch("https://type.fit/api/quotes", {
    cache: "no-store",
  });

  if (!response.ok) return null;

  const data = (await response.json()) as Array<{ text: string; author: string | null }>;
  const valid = data.filter((item) => item.text && item.author);
  if (valid.length === 0) return null;

  const pick = valid[Math.floor(Math.random() * valid.length)];
  return { text: pick.text, author: pick.author ?? "Unknown" };
}

export async function fetchRandomQuote(): Promise<Quote> {
  const sources = [fetchFromZenQuotes, fetchFromTypeFit];

  for (const source of sources) {
    try {
      const quote = await source();
      if (quote) return quote;
    } catch {
      continue;
    }
  }

  return getFallbackQuote();
}

export async function fetchQuoteWithImage(): Promise<QuoteResponse> {
  const quote = await fetchRandomQuote();
  const image = await fetchThemedPhoto(quote.text);
  const lifespan = await getAuthorLifespan(quote.author);

  return { ...quote, lifespan, image };
}
