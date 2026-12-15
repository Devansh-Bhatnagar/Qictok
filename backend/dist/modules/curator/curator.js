"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildContext = buildContext;
exports.curateFeed = curateFeed;
exports.learnFromReaction = learnFromReaction;
exports.rerankAndPush = rerankAndPush;
const pool_1 = require("../../core/db/pool");
const hub_1 = require("../../core/realtime/hub");
const MOOD_TAG_BOOST = {
    relaxed: ['calm', 'sunset', 'lofi', 'nature', 'beach', 'music', 'food'],
    focused: ['lofi', 'art', 'city', 'mountains'],
    joyful: ['dance', 'music', 'friends', 'street_food', 'sunrise'],
    curious: ['travel', 'street_food', 'mountains', 'city', 'art'],
    tired: ['calm', 'lofi', 'sunset', 'beach'],
};
function partOfDay(hour) {
    if (hour >= 5 && hour < 10)
        return { label: 'Morning', tags: ['sunrise', 'mountains', 'calm'] };
    if (hour >= 10 && hour < 17)
        return { label: 'Daytime', tags: ['travel', 'city', 'art', 'food'] };
    if (hour >= 17 && hour < 21)
        return { label: 'Evening', tags: ['sunset', 'street_food', 'dance', 'beach'] };
    return { label: 'Night', tags: ['night', 'lofi', 'music', 'city', 'street_food'] };
}
function buildContext(ctx) {
    const hour = ctx.localHour ?? new Date().getHours();
    const mood = ctx.mood ?? (hour >= 20 || hour < 6 ? 'relaxed' : 'curious');
    const loc = ctx.locationType ?? 'home';
    const day = ctx.dayOfWeek ?? new Date().getDay();
    const pod = partOfDay(hour);
    const moodLabel = mood === 'relaxed'
        ? 'Evening unwind'
        : mood === 'joyful'
            ? 'High energy'
            : mood === 'focused'
                ? 'Deep focus'
                : mood === 'tired'
                    ? 'Gentle pace'
                    : 'Discovery mode';
    const contextLabel = `${pod.label} · ${loc === 'home' ? 'At home' : loc}`;
    return { hour, mood, loc, day, pod, moodLabel, contextLabel };
}
async function curateFeed(ctx) {
    const c = buildContext(ctx);
    const limit = Math.min(Math.max(ctx.limit ?? 15, 1), 30);
    const [interests, followingRows, postsRows] = await Promise.all([
        (0, pool_1.query)('SELECT tag, weight FROM interests WHERE user_id = $1', [
            ctx.userId,
        ]),
        (0, pool_1.query)('SELECT followee_id FROM follows WHERE follower_id = $1', [
            ctx.userId,
        ]),
        (0, pool_1.query)(`SELECT p.id, p.author_id, p.kind, p.caption, p.tags, p.ai_tags, p.place_id, p.created_at,
              pr.handle, pr.display_name, pr.avatar_url,
              pl.name AS place_name,
              m.url AS media_url, m.hls_url, m.thumbnail_url, m.duration_ms, m.width, m.height
       FROM posts p
       JOIN profiles pr ON pr.user_id = p.author_id
       LEFT JOIN places pl ON pl.id = p.place_id
       LEFT JOIN LATERAL (
         SELECT url, hls_url, thumbnail_url, duration_ms, width, height
         FROM media WHERE post_id = p.id ORDER BY created_at ASC LIMIT 1
       ) m ON true
       WHERE NOT EXISTS (
         SELECT 1 FROM reactions r
         WHERE r.user_id = $1 AND r.post_id = p.id AND r.type = 'dislike'
           AND r.created_at > now() - interval '1 hour'
       )
       ORDER BY p.created_at DESC
       LIMIT 60`, [ctx.userId]),
    ]);
    const interestMap = new Map(interests.map((i) => [i.tag, Number(i.weight)]));
    const followSet = new Set(followingRows.map((f) => f.followee_id));
    const moodBoostTags = new Set(MOOD_TAG_BOOST[c.mood] ?? []);
    const podTags = new Set(c.pod.tags);
    const scored = postsRows.map((row) => {
        const allTags = Array.from(new Set([...(row.tags ?? []), ...(row.ai_tags ?? [])]));
        let interestScore = 0;
        let matchedTag = allTags[0] ?? 'curated';
        for (const t of allTags) {
            const w = interestMap.get(t) ?? 0;
            if (w > 0) {
                interestScore += w * 0.22;
                matchedTag = t;
            }
        }
        const moodHits = allTags.filter((t) => moodBoostTags.has(t)).length;
        const podHits = allTags.filter((t) => podTags.has(t)).length;
        const followBoost = followSet.has(row.author_id) ? 0.28 : 0;
        const recencyHours = Math.max(0.5, (Date.now() - new Date(row.created_at).getTime()) / 3600_000);
        const recency = 0.25 / Math.sqrt(recencyHours);
        const score = Math.min(0.99, Number((0.35 + interestScore + moodHits * 0.14 + podHits * 0.1 + followBoost + recency).toFixed(4)));
        const reason = moodHits > 0
            ? `Fits ${c.mood} ${c.pod.label.toLowerCase()} · #${matchedTag}`
            : followBoost > 0
                ? `Following @${row.handle}`
                : `Curated · #${matchedTag}`;
        return {
            score,
            reason,
            post: {
                id: row.id,
                kind: row.kind,
                caption: row.caption,
                tags: row.tags ?? [],
                aiTags: row.ai_tags ?? [],
                placeName: row.place_name ?? null,
                createdAt: row.created_at,
                media: {
                    url: row.media_url ?? '',
                    hlsUrl: row.hls_url ?? null,
                    thumbnailUrl: row.thumbnail_url ?? null,
                    durationMs: row.duration_ms ?? 15000,
                    width: row.width ?? 1080,
                    height: row.height ?? 1920,
                },
            },
            author: {
                id: row.author_id,
                handle: row.handle,
                displayName: row.display_name,
                avatarUrl: row.avatar_url ?? null,
                following: followSet.has(row.author_id),
            },
        };
    });
    scored.sort((a, b) => b.score - a.score);
    return {
        context: {
            mood: c.mood,
            moodLabel: c.moodLabel,
            contextLabel: c.contextLabel,
            localHour: c.hour,
            locationType: c.loc,
        },
        items: scored.slice(0, limit),
        nextCursor: null,
    };
}
async function learnFromReaction(uid, postId, delta) {
    const rows = await (0, pool_1.query)('SELECT tags FROM posts WHERE id = $1', [postId]);
    const tags = rows[0]?.tags ?? [];
    for (const tag of tags) {
        await (0, pool_1.query)(`INSERT INTO interests (user_id, tag, weight)
       VALUES ($1, $2, GREATEST(0.2, LEAST(4.0, 1.0 + $3)))
       ON CONFLICT (user_id, tag) DO UPDATE
       SET weight = GREATEST(0.2, LEAST(4.0, interests.weight + $3)), updated_at = now()`, [uid, tag, delta]);
    }
}
async function rerankAndPush(uid, ctx = {}, reason = 'context_shift') {
    const feed = await curateFeed({ userId: uid, ...ctx });
    (0, hub_1.emitToUser)(uid, {
        type: 'feed:rerank',
        reason,
        context: feed.context,
        items: feed.items,
    });
    return feed;
}
//# sourceMappingURL=curator.js.map