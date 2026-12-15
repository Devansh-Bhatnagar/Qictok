/**
 * Seeds demo data. Idempotent: rows use fixed UUIDs and ON CONFLICT DO NOTHING.
 * Run after migrations: npm run seed (or `npm run seed:dev` with tsx)
 */
import { pool } from './pool';
import { demoConsents, demoInterests, followerCounts, follows, places, posts, stories, users } from './seedData';

async function main() {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    for (const u of users) {
      await c.query('INSERT INTO users (id, phone) VALUES ($1, $2) ON CONFLICT DO NOTHING', [u.id, u.phone]);
      await c.query(
        `INSERT INTO profiles (user_id, handle, display_name, avatar_url, bio, onboarded, followers_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id) DO UPDATE SET avatar_url = EXCLUDED.avatar_url`,
        [u.id, u.handle, u.name, u.avatar, u.bio, u.onboarded, followerCounts[u.handle] ?? 0],
      );
    }
    for (const p of places) {
      await c.query('INSERT INTO places (id, name, region, country, tags) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING', [
        p.id, p.name, p.region, p.country, p.tags,
      ]);
    }
    let minutesAgo = 10;
    for (const p of posts) {
      const created = new Date(Date.now() - minutesAgo * 60_000);
      minutesAgo += 95;
      const r = await c.query(
        `INSERT INTO posts (id, author_id, kind, caption, tags, place_id, created_at) VALUES ($1, $2, 'video', $3, $4, $5, $6)
         ON CONFLICT DO NOTHING`,
        [p.id, p.author, p.caption, p.tags, p.place, created],
      );
      if (r.rowCount) {
        await c.query(
          `INSERT INTO media (post_id, kind, url, thumbnail_url, duration_ms, width, height) VALUES ($1, 'video', $2, $3, 15000, 1280, 720)`,
          [p.id, p.video, p.thumb],
        );
      } else {
        await c.query(`UPDATE media SET url = $2, kind = 'video' WHERE post_id = $1`, [p.id, p.video]);
      }
    }
    for (const [a, b] of follows) {
      const r = await c.query('INSERT INTO follows (follower_id, followee_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [users[a].id, users[b].id]);
      if (r.rowCount) await c.query('UPDATE profiles SET following_count = following_count + 1 WHERE user_id = $1', [users[a].id]);
    }
    for (const s of stories) {
      const r = await c.query('INSERT INTO stories (id, author_id, caption) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [s.id, s.author, s.caption]);
      if (r.rowCount) await c.query(`INSERT INTO media (story_id, kind, url) VALUES ($1, 'video', $2)`, [s.id, s.image]);
      else {
        await c.query(`UPDATE stories SET expires_at = now() + interval '24 hours' WHERE id = $1`, [s.id]);
        await c.query(`UPDATE media SET url = $2, kind = 'video' WHERE story_id = $1`, [s.id, s.image]);
      }
    }
    for (const i of demoInterests) {
      await c.query('INSERT INTO interests (user_id, tag, weight) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [users[0].id, i.tag, i.weight]);
    }
    for (const [kind, granted] of Object.entries(demoConsents)) {
      await c.query('INSERT INTO consents (user_id, kind, granted) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [users[0].id, kind, granted]);
    }
    const trending = [posts[1].id, posts[1].id, posts[4].id, posts[0].id, posts[5].id];
    for (const [i, postId] of trending.entries()) {
      await c.query(
        `INSERT INTO reactions (id, user_id, post_id, type, source, input_method)
         VALUES ($1, $2, $3, 'fire', 'explicit', 'long_press') ON CONFLICT DO NOTHING`,
        [`00000000-0000-4000-c000-00000000000${i + 1}`, users[(i % 5) + 2].id, postId],
      );
    }
    await c.query('COMMIT');
    console.log(`Seeded ${users.length} users, ${places.length} places, ${posts.length} posts, ${stories.length} stories.`);
    console.log(`Demo login: phone ${users[0].phone}, OTP = OTP_MOCK_CODE (default 123456).`);
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
