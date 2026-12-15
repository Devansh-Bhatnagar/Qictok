"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coreModule = void 0;
const express_1 = require("express");
const pool_1 = require("../../core/db/pool");
const hub_1 = require("../../core/realtime/hub");
exports.coreModule = {
    id: 'core',
    version: '1.0.0',
    dependsOn: [],
    register(app, ctx) {
        const r = (0, express_1.Router)();
        r.get('/health', async (_req, res) => {
            let db = 'down';
            try {
                await (0, pool_1.query)('SELECT 1');
                db = 'up';
            }
            catch {
                db = 'down';
            }
            res.status(db === 'up' ? 200 : 503).json({
                status: db === 'up' ? 'ok' : 'degraded',
                db,
                modules: ctx.enabled,
                wsClients: (0, hub_1.connectedUserCount)(),
                uptimeSec: Math.round(process.uptime()),
            });
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map