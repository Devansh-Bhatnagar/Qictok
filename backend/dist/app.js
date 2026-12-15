"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const config_1 = require("./core/config");
const errors_1 = require("./core/middleware/errors");
const context_1 = require("./core/modules/context");
const registry_1 = require("./modules/registry");
/** Builds the API from the enabled modules (MODULES_ENABLED). Route URLs are the same as before the split. */
function createApp(modules = (0, registry_1.loadModules)(config_1.config.modulesEnabled)) {
    const app = (0, express_1.default)();
    app.disable('x-powered-by');
    app.set('trust proxy', 1);
    app.use((0, cors_1.default)({ origin: config_1.config.corsOrigin }));
    app.use(express_1.default.json({ limit: '2mb' }));
    const ctx = (0, context_1.createContext)(modules.map((m) => m.id));
    for (const m of modules)
        m.register(app, ctx);
    app.use((_req, res) => {
        res.status(404).json({ error: 'not_found' });
    });
    app.use(errors_1.errorHandler);
    return { app, ctx, modules };
}
//# sourceMappingURL=app.js.map