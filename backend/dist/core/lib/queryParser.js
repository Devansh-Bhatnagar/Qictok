"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseQuery = parseQuery;
const TOPIC_SYNONYMS = {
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
const WANT_WORDS = {
    creators: ['creator', 'creators', 'people', 'person', 'who', 'influencer', 'influencers', 'accounts'],
    videos: ['video', 'videos', 'clip', 'clips', 'reel', 'reels', 'watch'],
    places: ['place', 'places', 'where', 'spot', 'spots', 'destination', 'destinations', 'location'],
};
function hasPhrase(text, phrase) {
    return new RegExp(`(^|\\W)${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\W|$)`).test(text);
}
function parseQuery(raw, knownPlaces = []) {
    const normalized = raw.toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim();
    const topics = Object.entries(TOPIC_SYNONYMS)
        .filter(([, words]) => words.some((w) => hasPhrase(normalized, w)))
        .map(([topic]) => topic);
    let wants = Object.keys(WANT_WORDS).filter((k) => WANT_WORDS[k].some((w) => hasPhrase(normalized, w)));
    if (wants.length === 0)
        wants = ['videos', 'creators', 'places'];
    const placeHints = knownPlaces.filter((p) => hasPhrase(normalized, p.toLowerCase()));
    let timeOfDay;
    if (topics.includes('sunrise'))
        timeOfDay = 'sunrise';
    else if (topics.includes('sunset'))
        timeOfDay = 'sunset';
    else if (hasPhrase(normalized, 'night'))
        timeOfDay = 'night';
    else if (hasPhrase(normalized, 'morning'))
        timeOfDay = 'morning';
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
//# sourceMappingURL=queryParser.js.map