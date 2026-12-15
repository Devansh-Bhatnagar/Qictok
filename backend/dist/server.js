"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = require("./app");
const config_1 = require("./core/config");
const hub_1 = require("./core/realtime/hub");
const { app, ctx, modules } = (0, app_1.createApp)();
const server = http_1.default.createServer(app);
(0, hub_1.attachRealtime)(server);
const stops = modules.flatMap((m) => (m.startJobs ? [m.startJobs(ctx)] : []));
server.listen(config_1.config.port, () => {
    console.log(`QICTOK backend listening on http://localhost:${config_1.config.port} (ws: /ws)`);
    console.log(`Modules: ${ctx.enabled.join(', ')}`);
});
const shutdown = () => {
    stops.forEach((s) => s());
    server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
//# sourceMappingURL=server.js.map