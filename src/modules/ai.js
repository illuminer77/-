import { topByVolume } from '../data/feed.js';

const history = [];

export function initAI({ log, input, button }) {
  const add = (text, cls) => {
    const d = document.createElement('div');
    d.className = `msg ${cls}`; d.textContent = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  };

  async function send() {
    const text = input.value.trim();
    if (!text) return;
    input.value = ''; add(text, 'me');
    history.push({ role: 'user', content: text });
    const pending = add('…', 'bot');
    // live program state exposed to the model
    const context = topByVolume(25).map((t) => ({ s: t.symbol, price: t.price, chg24h: +t.change.toFixed(2), vol: Math.round(t.volume) }));
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history, context }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || r.statusText);
      pending.textContent = data.text;
      history.push({ role: 'assistant', content: data.text });
    } catch (e) {
      pending.textContent = `Error: ${e.message}`;
      history.pop();
    }
  }
  button.onclick = send;
  input.onkeydown = (e) => e.key === 'Enter' && send();
}
