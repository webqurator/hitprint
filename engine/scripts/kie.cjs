#!/usr/bin/env node
// Kie API (images, video) — the buyer's own key, KIE_API_KEY. Direct API key.
//   node scripts/kie.cjs credit
//   node scripts/kie.cjs upload <file>                       → prints a URL
//   node scripts/kie.cjs job <model> <input.json> <save file> → create a job, wait, download the first result
//   (run several at once with & and wait; one image takes 40–80s)
const fs = require('fs'), path = require('path');
const { need } = require('./lib/env.cjs');
const API = 'https://api.kie.ai', UP = 'https://kieai.redpandaai.co';
const KEY = () => need('KIE_API_KEY', 'Get your key at https://kie.ai/api-key');

async function req(url, init = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${KEY()}`, ...(init.headers || {}) } });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { throw new Error(`${r.status} ${t.slice(0, 300)}`); }
  return j;
}
async function credit() { return (await req(`${API}/api/v1/chat/credit`)).data; }
async function upload(file) {
  const fd = new FormData(); fd.append('uploadPath', 'hitprint'); fd.append('fileName', path.basename(file));
  fd.append('file', new Blob([fs.readFileSync(file)]), path.basename(file));
  const j = await req(`${UP}/api/file-stream-upload`, { method: 'POST', body: fd }), d = j.data || {};
  const u = d.downloadUrl || d.fileUrl || d.url; if (!u) throw new Error('upload ' + JSON.stringify(j).slice(0, 300)); return u;
}
async function job(model, input, out, maxWait = 1800) {
  const c = await req(`${API}/api/v1/jobs/createTask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input }) });
  if (c.code !== 200) throw new Error('createTask ' + JSON.stringify(c).slice(0, 400));
  const id = c.data.taskId, t0 = Date.now();
  while (Date.now() - t0 < maxWait * 1000) {
    await new Promise(r => setTimeout(r, 8000));
    const d = (await req(`${API}/api/v1/jobs/recordInfo?taskId=${id}`)).data || {};
    if (d.state === 'success') {
      const url = (JSON.parse(d.resultJson || '{}').resultUrls || [])[0]; if (!url) throw new Error('no result url');
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
      fs.writeFileSync(out, Buffer.from(await (await fetch(url)).arrayBuffer()));
      return { out, sec: Math.round((Date.now() - t0) / 1000) };
    }
    if (d.state === 'fail') throw new Error(`job ${d.failCode} ${d.failMsg}`);
  }
  throw new Error('timeout');
}
module.exports = { credit, upload, job };

if (require.main === module) (async () => {
  const [cmd, a, b, c] = process.argv.slice(2);
  if (cmd === 'credit') console.log(await credit());
  else if (cmd === 'upload') console.log(await upload(a));
  else if (cmd === 'job') { const r = await job(a, JSON.parse(fs.readFileSync(b, 'utf8')), c); console.log(`✔ ${r.out} (${r.sec}s)`); }
  else console.log('Usage: kie.cjs credit | upload <file> | job <model> <input.json> <save file>');
})().catch(e => { console.error('⛔', e.message); process.exit(1); });
