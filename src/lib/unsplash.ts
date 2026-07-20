export type UnsplashImage = {
  url: string;
  alt: string;
  photographer: string;
  photographerUrl: string;
  unsplashUrl: string;
};

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "you",
  "with",
  "that",
  "this",
  "have",
  "from",
  "your",
  "when",
  "what",
  "about",
  "their",
  "there",
  "which",
  "those",
  "these",
  "them",
  "will",
  "just",
  "than",
  "then",
  "into",
  "every",
  "some",
  "only",
  "more",
  "also",
  "most",
  "many",
  "such",
  "over",
  "after",
  "before",
  "while",
  "because",
  "through",
  "during",
  "between",
  "under",
  "among",
  "about",
  "being",
  "while",
  "shall",
  "know",
  "life",
]);

function extractTheme(text: string): string {
  const allWords = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));

  if (allWords.length === 0) {
    return "motivation";
  }

  const uniqueWords = Array.from(new Set(allWords));
  return uniqueWords.slice(0, 3).join(",");
}

export async function fetchThemedPhoto(text: string): Promise<UnsplashImage | null> {
  const query = extractTheme(text)
    .split(",")
    .map((term) => encodeURIComponent(term))
    .join(",");
  const url = `https://source.unsplash.com/random/1600x900/?${query}&sig=${Date.now()}`;

  return {
    url,
    alt: `Motivational scene for: ${query}`,
    photographer: "Unsplash",
    photographerUrl: "https://unsplash.com",
    unsplashUrl: `https://unsplash.com/s/photos/${encodeURIComponent(query)}`,
  };
}
