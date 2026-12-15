/**
 * Rule-based natural-language query parser for voice search.
 * "Show me travel creators filming mountain sunrises" ->
 *   { wants: ['creators'], topics: ['travel', 'mountains', 'sunrise'], ... }
 */
export type ResultKind = 'videos' | 'creators' | 'places';

export interface ParsedQuery {
  raw: string;
  normalized: string;
  wants: ResultKind[];
  topics: string[];
  placeHints: string[];
  timeOfDay?: 'sunrise' | 'morning' | 'afternoon' | 'sunset' | 'night';
  moodHint?: string;
}

const TOPIC_SYNONYMS: Record<string, string[]> = {
  travel: ['travel', 'trip', 'trips', 'journey', 'explore', 'backpacking', 'adventure'],
  mountains: ['mountain', 'mountains', 'peak', 'peaks', 'himalaya', 'himalayas', 'trek', 'trekking', 'hike', 'hiking'],
  sunrise: ['sunrise', 'sunrises', 'dawn'],
  sunset: ['sunset', 'sunsets', 'dusk', 'golden hour'],
  street_food: ['street food', 'night market', 'food stall', 'food stalls'],
  food: ['food', 'cooking', 'recipe', 'recipes', 'eat', 'eating', 'dinner', 'noodles'],
  dance: ['dance', 'dancing', 'choreography'],
  music: ['music', 'song', 'songs', 'playlist', 'concert'],
  fashion: ['fashion', 'style', 'outfit', 'outfits', 'sneakers'],
  art: ['art', 'painting', 'drawing', 'design'],
  beach: ['beach', 'ocean', 'sea', 'waves', 'coast'],
  city: ['city', 'cities', 'street', 'streets', 'urban', 'tokyo'],
  nature: ['nature', 'forest', 'lake', 'lakes', 'river', 'wildlife'],
  calm: ['calm', 'relaxing', 'chill', 'peaceful', 'cozy'],
};

const WANT_WORDS: Record<ResultKind, string[]> = {
  creators: ['creator', 'creators', 'people', 'person', 'who', 'influencer', 'influencers', 'accounts'],
  videos: ['video', 'videos', 'clip', 'clips', 'reel', 'reels', 'watch'],
  places: ['place', 'places', 'where', 'spot', 'spots', 'destination', 'destinations', 'location'],
};

function hasPhrase(text: string, phrase: string): boolean {
  return new RegExp(`(^|\\W)${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\W|$)`).test(text);
}

export function parseQuery(raw: string, knownPlaces: string[] = []): ParsedQuery {
  const normalized = raw.toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim();

  const topics = Object.entries(TOPIC_SYNONYMS)
    .filter(([, words]) => words.some((w) => hasPhrase(normalized, w)))
    .map(([topic]) => topic);

  let wants = (Object.keys(WANT_WORDS) as ResultKind[]).filter((k) => WANT_WORDS[k].some((w) => hasPhrase(normalized, w)));
  if (wants.length === 0) wants = ['videos', 'creators', 'places'];

  const placeHints = knownPlaces.filter((p) => hasPhrase(normalized, p.toLowerCase()));

  let timeOfDay: ParsedQuery['timeOfDay'];
  if (topics.includes('sunrise')) timeOfDay = 'sunrise';
  else if (topics.includes('sunset')) timeOfDay = 'sunset';
  else if (hasPhrase(normalized, 'night')) timeOfDay = 'night';
  else if (hasPhrase(normalized, 'morning')) timeOfDay = 'morning';

  return {
    raw,
    normalized,
    wants,
    topics,
    placeHints,
    timeOfDay,
    moodHint: topics.includes('calm') ? 'relaxed' : undefined,
  };
}
