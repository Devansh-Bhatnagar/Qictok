"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.backgroundReplaceModule = exports.BACKGROUNDS_CATALOG = void 0;
const express_1 = require("express");
const auth_1 = require("../../core/middleware/auth");
exports.BACKGROUNDS_CATALOG = [
    { id: 'none', name: 'Real Scene', kind: 'none', accent: '#05060A' },
    { id: 'aurora_night', name: 'Aurora Night', kind: 'shader', accent: '#5CE1FF' },
    { id: 'tokyo_rain', name: 'Tokyo Rain', kind: 'blur_bokeh', accent: '#9B7BFF' },
    { id: 'warm_studio', name: 'Warm Studio', kind: 'backdrop', accent: '#FFD8A8' },
    { id: 'soft_blur', name: 'Portrait Blur', kind: 'blur', accent: '#F4F6FB' },
];
exports.backgroundReplaceModule = {
    id: 'background-replace',
    version: '1.0.0',
    dependsOn: ['creator-upload'],
    register(app) {
        const r = (0, express_1.Router)();
        r.get('/backgrounds/config', auth_1.requireAuth, (_req, res) => {
            res.json({ backgrounds: exports.BACKGROUNDS_CATALOG });
        });
        app.use(r);
    },
};
//# sourceMappingURL=index.js.map