"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splashModule = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const errors_1 = require("../../core/middleware/errors");
const querySchema = zod_1.z.object({
    clientVersion: zod_1.z.string().max(32).optional(),
});
exports.splashModule = {
    id: 'splash',
    version: '1.0.0',
    dependsOn: ['core'],
    register(app, ctx) {
        const r = (0, express_1.Router)();
        r.get('/app/bootstrap', async (req, res, next) => {
            try {
                (0, errors_1.parse)(querySchema, req.query);
                let db = true;
                try {
                    await (0, pool_1.query)('SELECT 1');
                }
                catch {
                    db = false;
                }
                res.json({
                    app: 'QICTOK',
                    apiVersion: '1.0.0',
                    minClientVersion: '1.0.0',
                    maintenance: false,
                    db,
                    enabledModules: ctx.enabled,
                    serverTime: new Date().toISOString(),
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