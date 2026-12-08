#!/usr/bin/env node
// Higgsfield API (images, video) — the buyer's own key. HF_CREDENTIALS="key-id:key-secret" (same name as the official TS SDK).
// Docs: https://docs.higgsfield.ai  (verified 2026-11-17)
//   node scripts/higgsfield.cjs upload <file>                          → public_url
//   node scripts/higgsfield.cjs job <endpoint> <input.json> <save file>  → submit, poll, download the result
//   Common endpoints:
//     image  higgsfield-ai/soul/v2/standard            { prompt, aspect_ratio:"9:16", resolution:"1080p" }
//     video  kling-video/v2.6/pro/image-to-video       { prompt, image_url, duration:5, sound:"off", aspect_ratio:"9:16" }
//   Model list: https://docs.higgsfield.ai (Models). Outputs expire after 7 days, so they're always downloaded right away.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { need } = require('./lib/env.cjs');
const API = 'https://api.higgsfield.ai';
const AUTH = () => ({ Authorization: `Key ${need('HF_CREDENTIALS', 'Format: key-id:key-secret (get it at https://console.higgsfield.ai)')}` });
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.wav': 'audio/wav', '.mp4': 'video/mp4' };

async function req(url, init = {}) {
  const r = await fetch(url, { ...init, headers: { ...AUTH(), ...(init.headers || {}) } });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = null; }
  if (!r.ok) throw new Error(`${r.status} ${t.slice(0, 300)}`); return j;
}
async function upload(file) {
  const ct = MIME[path.extname(file).toLowerCase()]; if (!ct) throw new Error('Unsupported file type: ' + file);
  const u = await req(`${API}/files/generate-upload-url`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content_type: ct }) });
  // Never send Higgsfield credentials to the storage URL (docs rule)
  const put = await fetch(u.upload_url, { method: 'PUT', headers: u.upload_headers || { 'Content-Type': ct }, body: fs.readFileSync(file) });
  if (!put.ok) throw new Error(`upload PUT ${put.status}`); return u.public_url;
}
async function job(endpoint, input, out, maxWait = 1800) {
  const s = await req(`${API}/${endpoint.replace(/^\//, '')}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(input) });
  const statusUrl = s.status_url || `${API}/requests/${s.request_id}/status`, t0 = Date.now(); let wait = 4000;
  while (Date.now() - t0 < maxWait * 1000) {
    await new Promise(r => setTimeout(r, wait)); wait = Math.min(wait * 1.5, 15000);
    const d = await req(statusUrl);
    if (d.status === 'completed') {
      const url = (d.images && d.images[0] && d.images[0].url) || (d.video && d.video.url) || (d.audio && d.audio.url); if (!url) throw new Error('no result url ' + JSON.stringify(d).slice(0, 200));
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
      fs.writeFileSync(out, Buffer.from(await (await fetch(url)).arrayBuffer()));
      return { out, sec: Math.round((Date.now() - t0) / 1000) };
    }
    if (['failed', 'nsfw', 'canceled'].includes(d.status)) throw new Error(`job ${d.status} ${d.error || ''}`);
  }
  throw new Error('timeout');
}
module.exports = { upload, job };

if (require.main === module) (async () => {
  const [cmd, a, b, c] = process.argv.slice(2);
  if (cmd === 'upload') console.log(await upload(a));
  else if (cmd === 'job') { const r = await job(a, JSON.parse(fs.readFileSync(b, 'utf8')), c); console.log(`✔ ${r.out} (${r.sec}s)`); }
  else console.log('Usage: higgsfield.cjs upload <file> | job <endpoint> <input.json> <save file>');
})().catch(e => { console.error('⛔', e.message); process.exit(1); });
