"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.voiceSearchModule = void 0;
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const queryParser_1 = require("../../core/lib/queryParser");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const stt_1 = require("./stt");
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const textSearchSchema = zod_1.z.object({
    text: zod_1.z.string().trim().min(1).max(400).optional(),
    mood: zod_1.z.string().max(32).optional(),
    dayOfWeek: zod_1.z.coerce.number().int().min(0).max(6).optional(),
});
exports.voiceSearchModule = {
    id: 'voice-search',
    version: '1.0.0',
    dependsOn: ['feed'],
    register(app) {
        const r = (0, express_1.Router)();
        r.post('/search/voice', auth_1.requireAuth, upload.single('audio'), async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(textSearchSchema, req.body ?? {});
                let transcript = {
                    text: body.text ?? '',
                    provider: 'client-text',
                    confidence: 1.0,
                };
                if (req.file) {
                    transcript = await (0, stt_1.transcribeAudio)(req.file.buffer, req.file.mimetype);
                }
                else if (!transcript.text) {
                    transcript = await (0, stt_1.transcribeAudio)(Buffer.alloc(0), 'audio/mp4');
                }
                const placesAll = await (0, pool_1.query)('SELECT id, name, region, country, tags FROM places');
                const parsed = (0, queryParser_1.parseQuery)(transcript.text, placesAll.map((p) => p.name));
                const searchTerms = Array.from(new Set([...parsed.topics, ...parsed.placeHints.map((n) => n.toLowerCase())]));
                const videos = await (0, pool_1.query)(`SELECT p.id, p.caption, p.tags, p.ai_tags, p.created_at,
                  pr.handle, pr.display_name, pr.avatar_url,
                  pl.name AS place_name,
                  m.url AS media_url, m.thumbnail_url, m.duration_ms
           FROM posts p
           JOIN profiles pr ON pr.user_id = p.author_id
           LEFT JOIN places pl ON pl.id = p.place_id
           LEFT JOIN LATERAL (SELECT url, thumbnail_url, duration_ms FROM media WHERE post_id = p.id LIMIT 1) m ON true
           WHERE ($1::text[] = '{}')
              OR (p.tags && $1::text[])
              OR (p.ai_tags && $1::text[])
              OR (lower(p.caption) ILIKE ANY($2::text[]))
           ORDER BY p.created_at DESC
           LIMIT 20`, [searchTerms, searchTerms.map((t) => `%${t}%`)]);
                const creators = await (0, pool_1.query)(`SELECT DISTINCT pr.user_id AS id, pr.handle, pr.display_name AS "displayName", pr.avatar_url AS "avatarUrl", pr.bio, pr.followers_count AS "followersCount"
           FROM profiles pr
           JOIN posts p ON p.author_id = pr.user_id
           WHERE ($1::text[] = '{}') OR (p.tags && $1::text[]) OR (p.ai_tags && $1::text[])
           ORDER BY pr.followers_count DESC
           LIMIT 10`, [searchTerms]);
                const places = placesAll.filter((pl) => searchTerms.length === 0 ||
                    pl.tags.some((t) => searchTerms.includes(t)) ||
                    searchTerms.some((t) => pl.name.toLowerCase().includes(t)));
                await (0, pool_1.query)(`INSERT INTO feed_events (user_id, event, mood, context) VALUES ($1, 'search', $2, $3)`, [uid, body.mood ?? null, JSON.stringify({ transcript: transcript.text, topics: parsed.topics })]);
                const dayLabel = body.dayOfWeek === 6 || body.dayOfWeek === 0 ? 'Weekend' : 'Context';
                const contextChip = `${dayLabel}${body.mood ? ` · ${body.mood}` : ''} · ${parsed.topics.slice(0, 2).join(', ') || 'discover'}`;
                res.json({
                    transcript,
                    parsed,
                    contextChip,
                    results: {
                        videos,
                        creators,
                        places,
                    },
                });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map