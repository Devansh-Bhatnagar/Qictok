"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.arEffectsModule = exports.AR_EFFECTS_CATALOG = void 0;
const express_1 = require("express");
const auth_1 = require("../../core/middleware/auth");
exports.AR_EFFECTS_CATALOG = [
    { id: 'none', name: 'Off', trigger: 'always', intensity: 0 },
    { id: 'halo_crown', name: 'Cyan Halo', trigger: 'smile', intensity: 0.8 },
    { id: 'prism_trails', name: 'Prism Trails', trigger: 'motion', intensity: 0.7 },
    { id: 'spark_eyes', name: 'Starlight Eyes', trigger: 'blink', intensity: 0.6 },
    { id: 'beat_aura', name: 'Beat Aura', trigger: 'audio_peak', intensity: 0.9 },
];
exports.arEffectsModule = {
    id: 'ar-effects',
    version: '1.0.0',
    dependsOn: ['creator-upload'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/effects/config', auth_1.requireAuth, (_req, res) => {
            res.json({ effects: exports.AR_EFFECTS_CATALOG });
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map