"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shareModule = void 0;
const express_1 = require("express");
const pool_1 = require("../../core/db/pool");
function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
exports.shareModule = {
    id: 'share',
    version: '1.0.0',
    dependsOn: ['feed'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/p/:id', async (req, res, next) => {
            try {
                const post = await (0, pool_1.queryOne)(`SELECT p.id, p.caption, pr.handle, pr.display_name
           FROM posts p JOIN profiles pr ON pr.user_id = p.author_id
           WHERE p.id = $1`, [req.params.id]);
                const title = post ? `@${escapeHtml(post.handle)} on QICTOK` : 'QICTOK Clip';
                const desc = post ? escapeHtml(post.caption || 'Watch on QICTOK') : 'Open in the QICTOK app';
                const deepLink = `qictok://p/${encodeURIComponent(req.params.id)}`;
                res.status(200).type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title}</title>
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <style>
    body { margin:0; background:#05060A; color:#F4F6FB; font-family:system-ui,-apple-system,sans-serif; display:grid; place-items:center; min-height:100vh; }
    .card { padding:28px; border-radius:22px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); max-width:380px; text-align:center; }
    .wordmark { letter-spacing:5px; font-size:14px; color:#5CE1FF; margin-bottom:14px; }
    a { display:inline-block; margin-top:16px; padding:12px 24px; border-radius:999px; background:#5CE1FF; color:#05060A; text-decoration:none; font-weight:700; }
  </style>
</head>
<body>
  <div class="card">
    <div class="wordmark">QICTOK</div>
    <h2>${title}</h2>
    <p>${desc}</p>
    <a href="${deepLink}">Open in QICTOK</a>
  </div>
</body>
</html>`);
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map