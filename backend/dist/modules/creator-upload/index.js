"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.creatorUploadModule = void 0;
const node_path_1 = __importDefault(require("node:path"));
const express_1 = __importStar(require("express"));
const zod_1 = require("zod");
const config_1 = require("../../core/config");
const pool_1 = require("../../core/db/pool");
const queryParser_1 = require("../../core/lib/queryParser");
const storage_1 = require("../../core/lib/storage");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const uploadUrlSchema = zod_1.z.object({
    contentType: zod_1.z.string().min(3).max(120).default('video/mp4'),
    kind: zod_1.z.enum(['video', 'image']).default('video'),
});
const createPostSchema = zod_1.z.object({
    caption: zod_1.z.string().max(400).default(''),
    tags: zod_1.z.array(zod_1.z.string().trim().min(1).max(32)).max(15).default([]),
    placeId: zod_1.z.string().uuid().optional(),
    filterId: zod_1.z.string().max(40).optional(),
    arEffectId: zod_1.z.string().max(40).optional(),
    backgroundId: zod_1.z.string().max(40).optional(),
    musicTrack: zod_1.z.string().max(80).optional(),
    media: zod_1.z.object({
        kind: zod_1.z.enum(['video', 'image']).default('video'),
        url: zod_1.z.string().url().max(1000),
        thumbnailUrl: zod_1.z.string().url().max(1000).optional(),
        durationMs: zod_1.z.number().int().min(100).max(600_000).optional(),
        width: zod_1.z.number().int().positive().optional(),
        height: zod_1.z.number().int().positive().optional(),
    }),
});
function extFromContentType(ct, kind) {
    if (ct.includes('png'))
        return 'png';
    if (ct.includes('jpeg') || ct.includes('jpg'))
        return 'jpg';
    if (ct.includes('webp'))
        return 'webp';
    if (ct.includes('quicktime') || ct.includes('mov'))
        return 'mov';
    return kind === 'image' ? 'jpg' : 'mp4';
}
exports.creatorUploadModule = {
    id: 'creator-upload',
    version: '1.0.0',
    dependsOn: ['core-auth'],
    migrationsDir: `${__dirname}/migrations`,
    register(app) {
        const r = (0, express_1.Router)();
        app.use('/uploads', express_1.default.static(node_path_1.default.resolve(config_1.config.storage.localDir)));
        r.post('/media/upload-url', auth_1.requireAuth, async (req, res, next) => {
            try {
                const body = (0, errors_1.parse)(uploadUrlSchema, req.body ?? {});
                const contentType = body.contentType ?? 'video/mp4';
                const kind = body.kind ?? 'video';
                const ext = extFromContentType(contentType, kind);
                const target = await (0, storage_1.createUploadTarget)('posts', ext, contentType);
                res.json({
                    ...target,
                    mode: target.dev ? 'local' : 's3',
                    method: 'PUT',
                    headers: { 'content-type': contentType },
                });
            }
            catch (e) {
                next(e);
            }
        });
        r.put('/media/local/*key', auth_1.requireAuth, express_1.default.raw({ type: '*/*', limit: '60mb' }), async (req, res, next) => {
            try {
                const rawKey = req.params.key;
                const key = Array.isArray(rawKey) ? rawKey.join('/') : rawKey;
                if (!key || key.includes('..')) {
                    throw new errors_1.HttpError(400, 'invalid_storage_key');
                }
                const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body ?? '');
                (0, storage_1.writeLocal)(key, buf);
                res.status(200).json({ ok: true, key, publicUrl: (0, storage_1.publicUrlFor)(key) });
            }
            catch (e) {
                next(e);
            }
        });
        r.post('/posts', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const body = (0, errors_1.parse)(createPostSchema, req.body);
                const parsed = (0, queryParser_1.parseQuery)(body.caption ?? '');
                const normTags = Array.from(new Set((body.tags ?? []).map((t) => t.toLowerCase().replace(/^#/, '').replace(/\s+/g, '_'))));
                const aiTags = Array.from(new Set([...parsed.topics, ...normTags])).slice(0, 8);
                const created = await (0, pool_1.withTransaction)(async (client) => {
                    const postRes = await client.query(`INSERT INTO posts (author_id, kind, caption, tags, ai_tags, place_id, filter_id, ar_effect_id, background_id, music_track)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id, author_id, kind, caption, tags, ai_tags, place_id, filter_id, ar_effect_id, background_id, music_track, created_at`, [
                        uid,
                        body.media.kind,
                        body.caption,
                        normTags,
                        aiTags,
                        body.placeId ?? null,
                        body.filterId ?? null,
                        body.arEffectId ?? null,
                        body.backgroundId ?? null,
                        body.musicTrack ?? null,
                    ]);
                    const post = postRes.rows[0];
                    const mediaRes = await client.query(`INSERT INTO media (post_id, kind, url, thumbnail_url, duration_ms, width, height)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, kind, url, thumbnail_url, duration_ms, width, height`, [
                        post.id,
                        body.media.kind,
                        body.media.url,
                        body.media.thumbnailUrl ?? null,
                        body.media.durationMs ?? 15000,
                        body.media.width ?? 1080,
                        body.media.height ?? 1920,
                    ]);
                    return { ...post, media: mediaRes.rows[0] };
                });
                res.status(201).json(created);
            }
            catch (e) {
                next(e);
            }
        });
        r.get('/posts/:id', auth_1.requireAuth, async (req, res, next) => {
            try {
                const post = await (0, pool_1.queryOne)(`SELECT p.*, pr.handle, pr.display_name, pr.avatar_url,
                  m.url AS media_url, m.thumbnail_url, m.duration_ms, m.width, m.height
           FROM posts p
           JOIN profiles pr ON pr.user_id = p.author_id
           LEFT JOIN LATERAL (SELECT url, thumbnail_url, duration_ms, width, height FROM media WHERE post_id = p.id LIMIT 1) m ON true
           WHERE p.id = $1`, [req.params.id]);
                if (!post)
                    throw new errors_1.HttpError(404, 'post_not_found');
                res.json({ post });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map