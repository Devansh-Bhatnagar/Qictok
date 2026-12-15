// Connects to /ws, sends a context change and waits for a feed:rerank event.
const WebSocket = require('ws');
const url = (process.env.API || 'http://localhost:4000').replace(/^http/, 'ws') + '/ws?token=' + process.env.TOKEN;
const ws = new WebSocket(url);
const timer = setTimeout(() => { console.error(' FAIL no feed:rerank within 5s'); process.exit(1); }, 5000);
ws.on('message', (raw) => {
  const msg = JSON.parse(raw.toString());
  if (msg.type === 'hello') { console.log(' connected as', msg.userId); ws.send(JSON.stringify({ type: 'context', mood: 'joyful', localHour: 19 })); }
  if (msg.type === 'feed:rerank') {
    console.log(` PASS feed:rerank (${msg.reason}) ${msg.context.moodLabel}, top: ${msg.items.slice(0, 3).map((i) => i.post.caption + ' -> ' + i.reason).join(' | ')}`);
    clearTimeout(timer); ws.close(); process.exit(0);
  }
});
ws.on('error', (e) => { console.error(' FAIL ', e.message); process.exit(1); });
