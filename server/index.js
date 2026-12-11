import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/chat', async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set in .env' });
  const { messages = [], context = [] } = req.body;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5',
        max_tokens: 1024,
        system: 'You are the PAYDEN market analyst. Be concise and data-driven. Use only the live snapshot below; do not invent prices. This is not financial advice.\nLIVE SNAPSHOT (top pairs by volume): ' + JSON.stringify(context),
        messages,
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data?.error?.message || 'Anthropic API error' });
    res.json({ text: data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n') });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

// Production: serve the built frontend
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = process.env.PORT || 8787;
app.listen(port, () => console.log(`PAYDEN server on :${port}`));
