export type ResultKind = 'videos' | 'creators' | 'places';

export interface ParsedQuery {
  raw: string;
  normalized: string;
  wants: ResultKind[];
  topics: string[];
  placeHints: string[];
}

const TOPIC_SYNONYMS: Record<string, string[]> = {
  travel: ['travel', 'trip', 'trips', 'explore', 'adventure'],
  mountains: ['mountain', 'mountains', 'peak', 'peaks', 'himalayas', 'trek', 'hike'],
  sunrise: ['sunrise', 'sunrises', 'dawn'],
  sunset: ['sunset', 'sunsets', 'golden hour'],
  street_food: ['street food', 'night market', 'food stall', 'biryani'],
  food: ['food', 'cooking', 'recipe', 'noodles', 'ramen'],
  dance: ['dance', 'dancing'],
  music: ['music', 'song', 'playlist', 'lofi'],
  fashion: ['fashion', 'style', 'outfit'],
  art: ['art', 'painting', 'design'],
  beach: ['beach', 'ocean', 'sea'],
  city: ['city', 'cities', 'tokyo', 'streets'],
  nature: ['nature', 'forest', 'lake'],
  calm: ['calm', 'relaxing', 'chill', 'peaceful'],
};

const WANT_WORDS: Record<ResultKind, string[]> = {
  creators: ['creator', 'creators', 'people', 'who', 'accounts'],
  videos: ['video', 'videos', 'clip', 'clips', 'watch'],
  places: ['place', 'places', 'where', 'spot', 'destination'],
};

export function parseQuery(raw: string, knownPlaces: string[] = []): ParsedQuery {
  const normalized = raw.toLowerCase().trim();
  const topics = Object.entries(TOPIC_SYNONYMS)
    .filter(([, words]) => words.some((w) => normalized.includes(w)))
    .map(([k]) => k);
  let wants = (Object.keys(WANT_WORDS) as ResultKind[]).filter((k) =>
    WANT_WORDS[k].some((w) => normalized.includes(w)),
  );
  if (wants.length === 0) wants = ['videos', 'creators', 'places'];
  const placeHints = knownPlaces.filter((p) => normalized.includes(p.toLowerCase()));
  return { raw, normalized, wants, topics, placeHints };
}
