"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.filtersModule = exports.FILTERS_CATALOG = void 0;
const express_1 = require("express");
const auth_1 = require("../../core/middleware/auth");
exports.FILTERS_CATALOG = [
    { id: 'none', name: 'Original', warmth: 0, contrast: 1, saturation: 1, glow: 0 },
    { id: 'neon_pulse', name: 'Neon Pulse', warmth: -0.1, contrast: 1.25, saturation: 1.35, glow: 0.4 },
    { id: 'golden_hour', name: 'Golden Hour', warmth: 0.35, contrast: 1.1, saturation: 1.2, glow: 0.25 },
    { id: 'noir_velvet', name: 'Noir Velvet', warmth: 0, contrast: 1.35, saturation: 0.15, glow: 0.1 },
    { id: 'aurora_mist', name: 'Aurora Mist', warmth: -0.2, contrast: 1.05, saturation: 1.15, glow: 0.5 },
    { id: 'retro_tape', name: 'Retro Tape', warmth: 0.25, contrast: 0.95, saturation: 0.85, glow: 0.15 },
];
exports.filtersModule = {
    id: 'filters',
    version: '1.0.0',
    dependsOn: ['creator-upload'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/filters/config', auth_1.requireAuth, (_req, res) => {
            res.json({ filters: exports.FILTERS_CATALOG });
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map