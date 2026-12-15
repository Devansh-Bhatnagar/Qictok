"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.permissionsModule = exports.CONSENT_KINDS = void 0;
exports.getConsentMap = getConsentMap;
exports.hasConsent = hasConsent;
const express_1 = require("express");
const zod_1 = require("zod");
const pool_1 = require("../../core/db/pool");
const auth_1 = require("../../core/middleware/auth");
const errors_1 = require("../../core/middleware/errors");
const context_1 = require("../../core/modules/context");
exports.CONSENT_KINDS = [
    'camera',
    'microphone',
    'biometrics',
    'health',
    'location',
    'notifications',
];
const consentPatchSchema = zod_1.z.object({
    camera: zod_1.z.boolean().optional(),
    microphone: zod_1.z.boolean().optional(),
    biometrics: zod_1.z.boolean().optional(),
    health: zod_1.z.boolean().optional(),
    location: zod_1.z.boolean().optional(),
    notifications: zod_1.z.boolean().optional(),
});
async function getConsentMap(uid) {
    const rows = await (0, pool_1.query)('SELECT kind, granted FROM consents WHERE user_id = $1', [uid]);
    const map = {
        camera: false,
        microphone: false,
        biometrics: false,
        health: false,
        location: false,
        notifications: false,
    };
    for (const row of rows)
        map[row.kind] = row.granted;
    return map;
}
async function hasConsent(uid, kind) {
    const row = await (0, pool_1.queryOne)('SELECT granted FROM consents WHERE user_id = $1 AND kind = $2', [uid, kind]);
    return Boolean(row?.granted);
}
exports.permissionsModule = {
    id: 'permissions',
    version: '1.0.0',
    dependsOn: ['core-auth'],
    register(app) {
        context_1.services.provide('permissions.hasConsent', hasConsent);
        const r = (0, express_1.Router)();
        r.get('/me/consents', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                res.json({ consents: await getConsentMap(uid) });
            }
            catch (e) {
                next(e);
            }
        });
        r.put('/me/consents', auth_1.requireAuth, async (req, res, next) => {
            try {
                const uid = (0, auth_1.userId)(req);
                const patch = (0, errors_1.parse)(consentPatchSchema, req.body);
                for (const kind of exports.CONSENT_KINDS) {
                    const val = patch[kind];
                    if (typeof val === 'boolean') {
                        await (0, pool_1.query)(`INSERT INTO consents (user_id, kind, granted, updated_at)
               VALUES ($1, $2, $3, now())
               ON CONFLICT (user_id, kind) DO UPDATE SET granted = EXCLUDED.granted, updated_at = now()`, [uid, kind, val]);
                    }
                }
                res.json({ consents: await getConsentMap(uid) });
            }
            catch (e) {
                next(e);
            }
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map