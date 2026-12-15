import http from 'http';
import { createApp } from './app';
import { config } from './core/config';
import { attachRealtime } from './core/realtime/hub';

const { app, ctx, modules } = createApp();
const server = http.createServer(app);
attachRealtime(server);
const stops = modules.flatMap((m) => (m.startJobs ? [m.startJobs(ctx)] : []));

server.listen(config.port, () => {
  console.log(`QICTOK backend listening on http://localhost:${config.port} (ws: /ws)`);
  console.log(`Modules: ${ctx.enabled.join(', ')}`);
});

const shutdown = () => {
  stops.forEach((s) => s());
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
