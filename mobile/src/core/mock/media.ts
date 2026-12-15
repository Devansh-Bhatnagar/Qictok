import type { ConsentMap } from '../state/session';
import type { UserSummary } from '../state/sessionStore';

const C = [
  'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4',
  'https://www.w3schools.com/html/mov_bbb.mp4',
  'https://flutter.github.io/assets-for-api-docs/assets/videos/bee.mp4',
  'https://vjs.zencdn.net/v/oceans.mp4',
  'https://www.w3schools.com/html/movie.mp4',
];

export const DEMO_USER: UserSummary = {
  id: '00000000-0000-4000-8000-000000000001',
  phone: '+919000000001',
  handle: 'you',
  displayName: 'You',
  avatarUrl: null,
  bio: 'Exploring QICTOK ambient feed',
  onboarded: true,
};

export const MOCK_CONSENTS: ConsentMap = {
  camera: true,
  microphone: true,
  biometrics: true,
  health: true,
  location: false,
  notifications: true,
};

export const MOCK_CREATORS = [
  { id: '00000000-0000-4000-8000-000000000002', handle: 'ananya', displayName: 'Ananya Rao', bio: 'Travel, food and art. Tokyo was a dream.', followersCount: 1200000, followingCount: 312, isFollowing: true },
  { id: '00000000-0000-4000-8000-000000000003', handle: 'maya.eats', displayName: 'Maya', bio: 'Night markets everywhere.', followersCount: 340000, followingCount: 198, isFollowing: true },
  { id: '00000000-0000-4000-8000-000000000004', handle: 'riya', displayName: 'Riya Sharma', bio: 'Dance and sunsets.', followersCount: 88000, followingCount: 420, isFollowing: true },
  { id: '00000000-0000-4000-8000-000000000005', handle: 'karan', displayName: 'Karan Mehta', bio: 'Mountains at 5 AM.', followersCount: 64000, followingCount: 140, isFollowing: true },
  { id: '00000000-0000-4000-8000-000000000006', handle: 'leah', displayName: 'Leah Park', bio: 'Music and city nights.', followersCount: 150000, followingCount: 210, isFollowing: true },
  { id: '00000000-0000-4000-8000-000000000007', handle: 'alpine.lens', displayName: 'Arjun (Alpine Lens)', bio: 'Sunrise chaser in the Himalayas.', followersCount: 512000, followingCount: 95, isFollowing: false },
];

export const MOCK_FEED_ITEMS = [
  {
    score: 0.96,
    reason: 'Fits relaxed evening · #street_food',
    post: {
      id: '00000000-0000-4000-a000-000000000001',
      kind: 'video',
      caption: 'Charminar Night Bazaar skewers & neon steam',
      tags: ['street_food', 'food', 'night', 'city'],
      aiTags: ['street_food', 'city'],
      placeName: 'Charminar Night Bazaar',
      createdAt: new Date().toISOString(),
      accentColor: '#5CE1FF',
      media: { url: C[0], thumbnailUrl: null, durationMs: 15000, width: 1080, height: 1920 },
    },
    author: { id: MOCK_CREATORS[1].id, handle: 'maya.eats', displayName: 'Maya', avatarUrl: null, following: true },
  },
  {
    score: 0.93,
    reason: 'Matches interest #mountains · #sunrise',
    post: {
      id: '00000000-0000-4000-a000-000000000002',
      kind: 'video',
      caption: 'Sunrise over Kedarkantha peak at -4°C',
      tags: ['mountains', 'sunrise', 'travel', 'nature'],
      aiTags: ['mountains', 'sunrise'],
      placeName: 'Kedarkantha',
      createdAt: new Date().toISOString(),
      accentColor: '#FFD8A8',
      media: { url: C[1], thumbnailUrl: null, durationMs: 18000, width: 1080, height: 1920 },
    },
    author: { id: MOCK_CREATORS[5].id, handle: 'alpine.lens', displayName: 'Arjun (Alpine Lens)', avatarUrl: null, following: false },
  },
  {
    score: 0.9,
    reason: 'Evening unwind · #sunset',
    post: {
      id: '00000000-0000-4000-a000-000000000005',
      kind: 'video',
      caption: 'Rooftop dance at sunset in Mumbai',
      tags: ['dance', 'sunset', 'music', 'friends'],
      aiTags: ['dance', 'sunset'],
      placeName: 'Mumbai Rooftop',
      createdAt: new Date().toISOString(),
      accentColor: '#FF7AC6',
      media: { url: C[2], thumbnailUrl: null, durationMs: 16000, width: 1080, height: 1920 },
    },
    author: { id: MOCK_CREATORS[2].id, handle: 'riya', displayName: 'Riya Sharma', avatarUrl: null, following: true },
  },
  {
    score: 0.88,
    reason: 'Following @ananya · #travel',
    post: {
      id: '00000000-0000-4000-a000-000000000004',
      kind: 'video',
      caption: 'Tokyo trip, day 3 — rain reflections in Shibuya',
      tags: ['travel', 'city', 'street_food'],
      aiTags: ['travel', 'city'],
      placeName: 'Tokyo',
      createdAt: new Date().toISOString(),
      accentColor: '#9B7BFF',
      media: { url: C[3], thumbnailUrl: null, durationMs: 14000, width: 1080, height: 1920 },
    },
    author: { id: MOCK_CREATORS[0].id, handle: 'ananya', displayName: 'Ananya Rao', avatarUrl: null, following: true },
  },
  {
    score: 0.85,
    reason: 'Curated lofi mood · #music',
    post: {
      id: '00000000-0000-4000-a000-000000000007',
      kind: 'video',
      caption: 'City lights, analog lofi modular set',
      tags: ['music', 'city', 'calm', 'lofi'],
      aiTags: ['music', 'lofi'],
      placeName: 'Tokyo',
      createdAt: new Date().toISOString(),
      accentColor: '#5CE1FF',
      media: { url: C[4], thumbnailUrl: null, durationMs: 20000, width: 1080, height: 1920 },
    },
    author: { id: MOCK_CREATORS[4].id, handle: 'leah', displayName: 'Leah Park', avatarUrl: null, following: true },
  },
];

export const MOCK_STORIES = [
  { storyId: 'st-1', authorId: DEMO_USER.id, handle: 'you', displayName: 'Your Story', caption: 'Evening walk', mediaUrl: C[0], mediaKind: 'video', seen: false, isMine: true },
  { storyId: 'st-2', authorId: MOCK_CREATORS[0].id, handle: 'ananya', displayName: 'Ananya', caption: 'Shibuya crossing', mediaUrl: C[1], mediaKind: 'video', seen: false, isMine: false },
  { storyId: 'st-3', authorId: MOCK_CREATORS[1].id, handle: 'maya.eats', displayName: 'Maya', caption: 'Dumpling steam', mediaUrl: C[2], mediaKind: 'video', seen: false, isMine: false },
  { storyId: 'st-4', authorId: MOCK_CREATORS[2].id, handle: 'riya', displayName: 'Riya', caption: 'Golden hour rehearsal', mediaUrl: C[3], mediaKind: 'video', seen: true, isMine: false },
  { storyId: 'st-5', authorId: MOCK_CREATORS[3].id, handle: 'karan', displayName: 'Karan', caption: 'Base camp at dawn', mediaUrl: C[4], mediaKind: 'video', seen: true, isMine: false },
];

export const MOCK_CONVERSATIONS = [
  {
    id: 'conv-1',
    peerId: MOCK_CREATORS[0].id,
    peerHandle: 'ananya',
    peerName: 'Ananya Rao',
    lastMessage: 'Did you try that Shibuya ramen spot?',
    lastType: 'text',
    lastMessageAt: new Date(Date.now() - 180_000).toISOString(),
    unreadCount: 2,
    autoDeleteSeconds: 86400,
    memberStatus: 'active',
  },
  {
    id: 'conv-2',
    peerId: MOCK_CREATORS[1].id,
    peerHandle: 'maya.eats',
    peerName: 'Maya',
    lastMessage: 'Voice message · 0:06',
    lastType: 'voice',
    lastMessageAt: new Date(Date.now() - 3600_000).toISOString(),
    unreadCount: 0,
    autoDeleteSeconds: null,
    memberStatus: 'active',
  },
  {
    id: 'conv-3',
    peerId: MOCK_CREATORS[5].id,
    peerHandle: 'alpine.lens',
    peerName: 'Arjun (Alpine Lens)',
    lastMessage: 'Hey! Loved your sunrise stitch from Kedarkantha.',
    lastType: 'text',
    lastMessageAt: new Date(Date.now() - 7200_000).toISOString(),
    unreadCount: 1,
    autoDeleteSeconds: null,
    memberStatus: 'request',
  },
];

export const MOCK_NOTIFICATIONS = [
  { id: 'n-1', kind: 'reaction', title: 'Ananya Rao reacted 🔥', body: 'Loved your Kedarkantha sunrise reel', readAt: null, createdAt: new Date(Date.now() - 300_000).toISOString() },
  { id: 'n-2', kind: 'follow', title: 'New follower', body: '@alpine.lens started following you', readAt: null, createdAt: new Date(Date.now() - 1800_000).toISOString() },
  { id: 'n-3', kind: 'message', title: 'New message', body: 'Ananya Rao: Did you try that Shibuya ramen spot?', readAt: new Date().toISOString(), createdAt: new Date(Date.now() - 3600_000).toISOString() },
];

export const MOCK_CALL_HISTORY = [
  { id: 'call-1', peerId: MOCK_CREATORS[0].id, peerHandle: 'ananya', peerName: 'Ananya Rao', type: 'video', status: 'ended', direction: 'incoming', createdAt: new Date(Date.now() - 5400_000).toISOString() },
  { id: 'call-2', peerId: MOCK_CREATORS[3].id, peerHandle: 'karan', peerName: 'Karan Mehta', type: 'voice', status: 'missed', direction: 'incoming', createdAt: new Date(Date.now() - 86400_000).toISOString() },
];
