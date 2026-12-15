import path from 'node:path';
import express, { Router } from 'express';
import { z } from 'zod';
import { config } from '../../core/config';
import { queryOne, withTransaction } from '../../core/db/pool';
import { parseQuery } from '../../core/lib/queryParser';
import { createUploadTarget, publicUrlFor, writeLocal } from '../../core/lib/storage';
import { requireAuth, userId } from '../../core/middleware/auth';
import { HttpError, parse } from '../../core/middleware/errors';
import type { BackendModule } from '../../core/modules/types';

const uploadUrlSchema = z.object({
  contentType: z.string().min(3).max(120).default('video/mp4'),
  kind: z.enum(['video', 'image']).default('video'),
});

const createPostSchema = z.object({
  caption: z.string().max(400).default(''),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
  placeId: z.string().uuid().optional(),
  filterId: z.string().max(40).optional(),
  arEffectId: z.string().max(40).optional(),
  backgroundId: z.string().max(40).optional(),
  musicTrack: z.string().max(80).optional(),
  media: z.object({
    kind: z.enum(['video', 'image']).default('video'),
    url: z.string().url().max(1000),
    thumbnailUrl: z.string().url().max(1000).optional(),
    durationMs: z.number().int().min(100).max(600_000).optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  }),
});

function extFromContentType(ct: string, kind: 'video' | 'image'): string {
  if (ct.includes('png')) return 'png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return 'jpg';
  if (ct.includes('webp')) return 'webp';
  if (ct.includes('quicktime') || ct.includes('mov')) return 'mov';
  return kind === 'image' ? 'jpg' : 'mp4';
}

export const creatorUploadModule: BackendModule = {
  id: 'creator-upload',
  version: '1.0.0',
  dependsOn: ['core-auth'],
  migrationsDir: `${__dirname}/migrations`,
  register(app) {
    const r = Router();

    app.use('/uploads', express.static(path.resolve(config.storage.localDir)));

    r.post('/media/upload-url', requireAuth, async (req, res, next) => {
      try {
        const body = parse(uploadUrlSchema, req.body ?? {});
        const contentType = body.contentType ?? 'video/mp4';
        const kind = body.kind ?? 'video';
        const ext = extFromContentType(contentType, kind);
        const target = await createUploadTarget('posts', ext, contentType);
        res.json({
          ...target,
          mode: target.dev ? 'local' : 's3',
          method: 'PUT',
          headers: { 'content-type': contentType },
        });
      } catch (e) {
        next(e);
      }
    });

    r.put(
      '/media/local/*key',
      requireAuth,
      express.raw({ type: '*/*', limit: '60mb' }),
      async (req, res, next) => {
        try {
          const rawKey = (req.params as Record<string, string | string[]>).key;
          const key = Array.isArray(rawKey) ? rawKey.join('/') : rawKey;
          if (!key || key.includes('..')) {
            throw new HttpError(400, 'invalid_storage_key');
          }
          const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body ?? '');
          writeLocal(key, buf);
          res.status(200).json({ ok: true, key, publicUrl: publicUrlFor(key) });
        } catch (e) {
          next(e);
        }
      },
    );

    r.post('/posts', requireAuth, async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(createPostSchema, req.body);
        const parsed = parseQuery(body.caption ?? '');
        const normTags = Array.from(
          new Set((body.tags ?? []).map((t) => t.toLowerCase().replace(/^#/, '').replace(/\s+/g, '_'))),
        );
        const aiTags = Array.from(new Set([...parsed.topics, ...normTags])).slice(0, 8);

        const created = await withTransaction(async (client) => {
          const postRes = await client.query<any>(
            `INSERT INTO posts (author_id, kind, caption, tags, ai_tags, place_id, filter_id, ar_effect_id, background_id, music_track)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id, author_id, kind, caption, tags, ai_tags, place_id, filter_id, ar_effect_id, background_id, music_track, created_at`,
            [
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
            ],
          );
          const post = postRes.rows[0];
          const mediaRes = await client.query<any>(
            `INSERT INTO media (post_id, kind, url, thumbnail_url, duration_ms, width, height)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, kind, url, thumbnail_url, duration_ms, width, height`,
            [
              post.id,
              body.media.kind,
              body.media.url,
              body.media.thumbnailUrl ?? null,
              body.media.durationMs ?? 15000,
              body.media.width ?? 1080,
              body.media.height ?? 1920,
            ],
          );
          return { ...post, media: mediaRes.rows[0] };
        });

        res.status(201).json(created);
      } catch (e) {
        next(e);
      }
    });

    r.get('/posts/:id', requireAuth, async (req, res, next) => {
      try {
        const post = await queryOne<any>(
          `SELECT p.*, pr.handle, pr.display_name, pr.avatar_url,
                  m.url AS media_url, m.thumbnail_url, m.duration_ms, m.width, m.height
           FROM posts p
           JOIN profiles pr ON pr.user_id = p.author_id
           LEFT JOIN LATERAL (SELECT url, thumbnail_url, duration_ms, width, height FROM media WHERE post_id = p.id LIMIT 1) m ON true
           WHERE p.id = $1`,
          [req.params.id],
        );
        if (!post) throw new HttpError(404, 'post_not_found');
        res.json({ post });
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
