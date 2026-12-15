"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.followerCounts = exports.demoConsents = exports.demoInterests = exports.stories = exports.follows = exports.posts = exports.places = exports.users = exports.DEMO_PHONE = void 0;
/** Deterministic demo data matching the six QICTOK mockups. Shared by the seed script and docs. */
const CLIPS = [
    'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
    'https://www.w3schools.com/html/mov_bbb.mp4',
    'https://flutter.github.io/assets-for-api-docs/assets/videos/bee.mp4',
    'https://vjs.zencdn.net/v/oceans.mp4',
    'https://www.w3schools.com/html/movie.mp4',
    'https://raw.githubusercontent.com/mediaelement/mediaelement-files/master/big_buck_bunny.mp4',
];
let clipN = 0;
const clip = () => CLIPS[clipN++ % CLIPS.length];
const img = (_seed) => null;
const avatar = (_n) => null;
exports.DEMO_PHONE = '+919000000001';
exports.users = [
    { id: '00000000-0000-4000-8000-000000000001', phone: exports.DEMO_PHONE, handle: 'you', name: 'You', avatar: avatar(12), bio: 'Demo account', onboarded: true },
    { id: '00000000-0000-4000-8000-000000000002', phone: '+919000000002', handle: 'ananya', name: 'Ananya Rao', avatar: avatar(47), bio: 'Travel, food and art. Tokyo was a dream.', onboarded: true },
    { id: '00000000-0000-4000-8000-000000000003', phone: '+919000000003', handle: 'maya.eats', name: 'Maya', avatar: avatar(45), bio: 'Night markets everywhere.', onboarded: true },
    { id: '00000000-0000-4000-8000-000000000004', phone: '+919000000004', handle: 'riya', name: 'Riya Sharma', avatar: avatar(44), bio: 'Dance and sunsets.', onboarded: true },
    { id: '00000000-0000-4000-8000-000000000005', phone: '+919000000005', handle: 'karan', name: 'Karan Mehta', avatar: avatar(33), bio: 'Mountains at 5 AM.', onboarded: true },
    { id: '00000000-0000-4000-8000-000000000006', phone: '+919000000006', handle: 'leah', name: 'Leah Park', avatar: avatar(49), bio: 'Music and city nights.', onboarded: true },
    { id: '00000000-0000-4000-8000-000000000007', phone: '+919000000007', handle: 'alpine.lens', name: 'Arjun (Alpine Lens)', avatar: avatar(59), bio: 'Sunrise chaser in the Himalayas.', onboarded: true },
];
exports.places = [
    { id: '00000000-0000-4000-9000-000000000001', name: 'Kedarkantha', region: 'Uttarakhand', country: 'India', tags: ['mountains', 'sunrise', 'travel', 'nature'] },
    { id: '00000000-0000-4000-9000-000000000002', name: 'Spiti Valley', region: 'Himachal Pradesh', country: 'India', tags: ['mountains', 'travel', 'nature'] },
    { id: '00000000-0000-4000-9000-000000000003', name: 'Mount Fuji', region: 'Shizuoka', country: 'Japan', tags: ['mountains', 'sunrise', 'travel'] },
    { id: '00000000-0000-4000-9000-000000000004', name: 'Tokyo', region: 'Tokyo', country: 'Japan', tags: ['city', 'travel', 'street_food'] },
    { id: '00000000-0000-4000-9000-000000000005', name: 'Charminar Night Bazaar', region: 'Hyderabad', country: 'India', tags: ['street_food', 'food', 'city'] },
    { id: '00000000-0000-4000-9000-000000000006', name: 'Goa Beaches', region: 'Goa', country: 'India', tags: ['beach', 'sunset', 'calm'] },
];
const u = (i) => exports.users[i].id;
const p = (i) => exports.places[i].id;
exports.posts = [
    { id: '00000000-0000-4000-a000-000000000001', author: u(2), caption: 'Night market', tags: ['street_food', 'food', 'night', 'city'], place: p(4), video: clip(), thumb: img('nightmarket') },
    { id: '00000000-0000-4000-a000-000000000002', author: u(6), caption: 'Sunrise over Kedarkantha', tags: ['mountains', 'sunrise', 'travel', 'nature'], place: p(0), video: clip(), thumb: img('kedarkantha') },
    { id: '00000000-0000-4000-a000-000000000003', author: u(4), caption: 'First light on the ridge', tags: ['mountains', 'sunrise', 'travel'], place: p(1), video: clip(), thumb: img('ridge') },
    { id: '00000000-0000-4000-a000-000000000004', author: u(1), caption: 'Tokyo trip, day 3', tags: ['travel', 'city', 'street_food'], place: p(3), video: clip(), thumb: img('tokyo') },
    { id: '00000000-0000-4000-a000-000000000005', author: u(3), caption: 'Rooftop dance at sunset', tags: ['dance', 'sunset', 'music', 'friends'], place: null, video: clip(), thumb: img('rooftop') },
    { id: '00000000-0000-4000-a000-000000000006', author: u(3), caption: 'Calm evening by the sea', tags: ['sunset', 'calm', 'beach'], place: p(5), video: clip(), thumb: img('goasunset') },
    { id: '00000000-0000-4000-a000-000000000007', author: u(5), caption: 'City lights, lofi set', tags: ['music', 'city', 'calm', 'lofi'], place: p(3), video: clip(), thumb: img('citylights') },
    { id: '00000000-0000-4000-a000-000000000008', author: u(1), caption: 'Ramen I still dream about', tags: ['food', 'travel'], place: p(3), video: clip(), thumb: img('ramen') },
    { id: '00000000-0000-4000-a000-000000000009', author: u(1), caption: 'My style this season', tags: ['fashion', 'art'], place: null, video: clip(), thumb: img('style') },
    { id: '00000000-0000-4000-a000-000000000010', author: u(6), caption: 'Mount Fuji at dawn', tags: ['mountains', 'sunrise', 'travel'], place: p(2), video: clip(), thumb: img('fuji') },
    { id: '00000000-0000-4000-a000-000000000011', author: u(5), caption: 'My playlist for late nights', tags: ['music', 'calm'], place: null, video: clip(), thumb: img('playlist') },
    { id: '00000000-0000-4000-a000-000000000012', author: u(2), caption: 'Biryani at the night bazaar', tags: ['street_food', 'food'], place: p(4), video: clip(), thumb: img('biryani') },
];
/** [follower, followee] */
exports.follows = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 3], [1, 6], [2, 1], [3, 1], [4, 6], [5, 1], [6, 1],
];
exports.stories = [
    { id: '00000000-0000-4000-b000-000000000001', author: u(0), caption: 'Hello QICTOK', image: clip() },
    { id: '00000000-0000-4000-b000-000000000002', author: u(3), caption: 'Practice day', image: clip() },
    { id: '00000000-0000-4000-b000-000000000003', author: u(4), caption: 'Base camp', image: clip() },
    { id: '00000000-0000-4000-b000-000000000004', author: u(5), caption: 'Studio', image: clip() },
    { id: '00000000-0000-4000-b000-000000000005', author: u(1), caption: 'Shibuya crossing', image: clip() },
];
exports.demoInterests = [
    { tag: 'street_food', weight: 2.0 },
    { tag: 'travel', weight: 1.6 },
    { tag: 'sunset', weight: 1.2 },
    { tag: 'music', weight: 0.8 },
];
/** Demo consents: biometrics ON so the emotion demo works. Real users start with everything OFF. */
exports.demoConsents = { camera: true, microphone: true, biometrics: true, health: true, location: false, notifications: true };
/** Synthetic follower counts so profiles look like the mockup (e.g. Ananya Rao, 1.2M followers). */
exports.followerCounts = { ananya: 1_200_000, 'maya.eats': 340_000, 'alpine.lens': 512_000, riya: 88_000, karan: 64_000, leah: 150_000 };
//# sourceMappingURL=seedData.js.map