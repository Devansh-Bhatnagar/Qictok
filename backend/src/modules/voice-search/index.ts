import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { query } from '../../core/db/pool';
import { parseQuery } from '../../core/lib/queryParser';
import { requireAuth, userId } from '../../core/middleware/auth';
import { parse } from '../../core/middleware/errors';
import type { BackendModule } from '../../core/modules/types';
import { transcribeAudio } from './stt';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const textSearchSchema = z.object({
  text: z.string().trim().min(1).max(400).optional(),
  mood: z.string().max(32).optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
});

export const voiceSearchModule: BackendModule = {
  id: 'voice-search',
  version: '1.0.0',
  dependsOn: ['feed'],
  register(app) {
    const r = Router();

    r.post('/search/voice', requireAuth, upload.single('audio'), async (req, res, next) => {
      try {
        const uid = userId(req);
        const body = parse(textSearchSchema, req.body ?? {});

        let transcript = {
          text: body.text ?? '',
          provider: 'client-text',
          confidence: 1.0,
        };

        if (req.file) {
          transcript = await transcribeAudio(req.file.buffer, req.file.mimetype);
        } else if (!transcript.text) {
          transcript = await transcribeAudio(Buffer.alloc(0), 'audio/mp4');
        }

        const placesAll = await query<{ id: string; name: string; region: string | null; country: string | null; tags: string[] }>(
          'SELECT id, name, region, country, tags FROM places',
        );
        const parsed = parseQuery(
          transcript.text,
          placesAll.map((p) => p.name),
        );

        const searchTerms = Array.from(new Set([...parsed.topics, ...parsed.placeHints.map((n: string) => n.toLowerCase())]));

        const videos = await query<any>(
          `SELECT p.id, p.caption, p.tags, p.ai_tags, p.created_at,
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
           LIMIT 20`,
          [searchTerms, searchTerms.map((t) => `%${t}%`)],
        );

        const creators = await query<any>(
          `SELECT DISTINCT pr.user_id AS id, pr.handle, pr.display_name AS "displayName", pr.avatar_url AS "avatarUrl", pr.bio, pr.followers_count AS "followersCount"
           FROM profiles pr
           JOIN posts p ON p.author_id = pr.user_id
           WHERE ($1::text[] = '{}') OR (p.tags && $1::text[]) OR (p.ai_tags && $1::text[])
           ORDER BY pr.followers_count DESC
           LIMIT 10`,
          [searchTerms],
        );

        const places = placesAll.filter(
          (pl) =>
            searchTerms.length === 0 ||
            pl.tags.some((t) => searchTerms.includes(t)) ||
            searchTerms.some((t) => pl.name.toLowerCase().includes(t)),
        );

        await query(
          `INSERT INTO feed_events (user_id, event, mood, context) VALUES ($1, 'search', $2, $3)`,
          [uid, body.mood ?? null, JSON.stringify({ transcript: transcript.text, topics: parsed.topics })],
        );

        const dayLabel =
          body.dayOfWeek === 6 || body.dayOfWeek === 0 ? 'Weekend' : 'Context';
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
      } catch (e) {
        next(e);
      }
    });

    app.use(r);
  },
};
