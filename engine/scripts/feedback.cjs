// Feedback page + progress board: watch finished videos in the browser, pause, tap a spot, type one line → saved per episode.
//   node scripts/feedback.cjs [--port 4747]        → start the page (same Wi-Fi phones can open the LAN address)
//   node scripts/feedback.cjs list <episode>       → print sent, not-done notes (for Claude)
//   node scripts/feedback.cjs done <episode> <id…> → mark notes done
// Notes live in <episode>/feedback/notes.json, screenshots in <episode>/feedback/<id>.jpg
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { outRoot } = require('./lib/env.cjs');
const ROOT = outRoot(), PAGE = path.join(__dirname, '..', 'feedback', 'index.html');
const SKIP = /^(compare|seg|source|talk_src|cut)\.mp4$|_trim\.mp4$/;

const eps = () => fs.existsSync(ROOT) ? fs.readdirSync(ROOT, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_')).map(d => d.name) : [];
const epDir = ep => { if (!eps().includes(ep)) throw new Error('편을 찾을 수 없어요: ' + ep); return path.join(ROOT, ep); };   // only real episode folders, no ../
const nfile = ep => path.join(epDir(ep), 'feedback', 'notes.json');
const load = ep => { try { return JSON.parse(fs.readFileSync(nfile(ep), 'utf8')); } catch { return []; } };
const save = (ep, n) => { fs.mkdirSync(path.dirname(nfile(ep)), { recursive: true }); fs.writeFileSync(nfile(ep), JSON.stringify(n, null, 1)); };
const videos = ep => fs.readdirSync(epDir(ep)).filter(f => f.endsWith('.mp4') && !SKIP.test(f))
  .map(f => ({ f, m: fs.statSync(path.join(epDir(ep), f)).mtimeMs })).sort((a, b) => a.m - b.m).map(x => x.f);

// Progress board: every stage is read from the files the pipeline already writes (nothing to report by hand)
const status = ep => { const d = epDir(ep), has = f => fs.existsSync(path.join(d, f)), n = f => { try { return JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); } catch { return null; } };
  const kf = has('kf') ? fs.readdirSync(path.join(d, 'kf')).filter(f => /^\d+\.(png|jpe?g)$/i.test(f)).sort((a, b) => parseInt(a) - parseInt(b)) : [];
  const plan = n('work/plan.json'), cuts = n('cuts.json'), need = plan ? plan.length : cuts && cuts.cuts ? cuts.cuts.length : 0, fin = has('final.mp4');
  if (!cuts && fin) return { kf, steps: [] };   // not a remake episode (captions / own-footage edit): no pipeline stages to show
  return { kf, steps: [['분석', has('cuts.json')], ['대본', has('script.json')], ['목소리', has('voice.wav')], [`그림 ${kf.length}/${need || '?'}`, fin || (need > 0 && kf.length >= need)],
    ['조립', fin || has('work/captioned.mp4')], ['완성', fin]].map(([name, done]) => ({ name, done: !!done })) }; };

const [cmd, ep, ...ids] = process.argv.slice(2);
if (cmd === 'list') {
  const open = load(ep).filter(n => n.sent_at && !n.done);
  if (!open.length) console.log('보낸 주석이 없어요.');
  open.forEach(n => console.log(`#${n.id} [${n.version} ${n.t.toFixed(1)}초]${n.x != null ? ` 위치 x${Math.round(n.x * 100)}% y${Math.round(n.y * 100)}%` : ''} ${n.text}${n.shot ? `\n   화면: ${path.join(epDir(ep), 'feedback', n.shot)}` : ''}`));
  process.exit(0);
}
if (cmd === 'done') {
  const n = load(ep); let k = 0; n.forEach(x => { if (ids.includes(String(x.id))) { x.done = new Date().toISOString(); k++; } }); save(ep, n);
  console.log(`✔ 완료 표시 ${k}개`); process.exit(0);
}

const body = req => new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => { try { r(JSON.parse(b)); } catch { r({}); } }); });
const json = (res, o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)); };

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), q = u.searchParams;
    if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(PAGE)); }
    if (u.pathname === '/api/list') return json(res, eps().sort().reverse().map(e => { const n = load(e); return { ep: e, versions: videos(e), open: n.filter(x => !x.done).length }; }).filter(x => x.versions.length || fs.existsSync(path.join(ROOT, x.ep, 'cuts.json'))));
    if (u.pathname === '/api/status') return json(res, status(q.get('ep')));
    if (u.pathname.startsWith('/kf/')) { const [, , e, f] = u.pathname.split('/').map(decodeURIComponent);
      if (!status(e).kf.includes(f)) return json(res, { error: 'no' }, 404);
      res.writeHead(200, { 'Content-Type': /png$/i.test(f) ? 'image/png' : 'image/jpeg' }); return fs.createReadStream(path.join(epDir(e), 'kf', f)).pipe(res); }
    if (u.pathname === '/api/notes' && req.method === 'GET') return json(res, load(q.get('ep')));
    if (u.pathname === '/api/notes' && req.method === 'POST') {
      const b = await body(req), n = load(b.ep), id = (n.reduce((m, x) => Math.max(m, x.id), 0)) + 1;
      const note = { id, version: String(b.version || ''), t: +b.t || 0, x: b.x ?? null, y: b.y ?? null, text: String(b.text || '').slice(0, 500), at: new Date().toISOString(), sent_at: null, done: null };
      if (typeof b.shot === 'string' && b.shot.startsWith('data:image/jpeg;base64,')) { note.shot = id + '.jpg'; fs.mkdirSync(path.dirname(nfile(b.ep)), { recursive: true }); fs.writeFileSync(path.join(path.dirname(nfile(b.ep)), note.shot), Buffer.from(b.shot.split(',')[1], 'base64')); }
      n.push(note); save(b.ep, n); return json(res, note);
    }
    if (u.pathname === '/api/delete' && req.method === 'POST') { const b = await body(req); save(b.ep, load(b.ep).filter(x => x.id !== b.id || x.sent_at)); return json(res, { ok: 1 }); }
    if (u.pathname === '/api/send' && req.method === 'POST') {
      const b = await body(req), n = load(b.ep), now = new Date().toISOString(); let k = 0;
      n.forEach(x => { if (!x.sent_at) { x.sent_at = now; k++; } }); save(b.ep, n); return json(res, { sent: k });
    }
    if (u.pathname.startsWith('/v/')) {   // video with Range support (seeking on phones/Safari)
      const [, , e, f] = u.pathname.split('/').map(decodeURIComponent);
      if (!videos(e).includes(f)) return json(res, { error: 'no' }, 404);
      const p = path.join(epDir(e), f), size = fs.statSync(p).size, m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (!m) { res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': size, 'Accept-Ranges': 'bytes' }); return fs.createReadStream(p).pipe(res); }
      const s = m[1] ? +m[1] : size - +m[2], end = m[1] && m[2] ? +m[2] : size - 1;
      res.writeHead(206, { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${s}-${end}/${size}`, 'Content-Length': end - s + 1, 'Accept-Ranges': 'bytes' });
      return fs.createReadStream(p, { start: s, end }).pipe(res);
    }
    json(res, { error: 'not found' }, 404);
  } catch (e) { json(res, { error: e.message }, 400); }
});

let port = +(process.argv[process.argv.indexOf('--port') + 1] || 0) || 4747;
server.on('error', e => { if (e.code === 'EADDRINUSE' && port < 4800) server.listen(++port, '0.0.0.0'); else throw e; });
server.on('listening', () => {
  const lan = Object.values(os.networkInterfaces()).flat().find(i => i && i.family === 'IPv4' && !i.internal);
  console.log(`✔ 피드백 페이지: http://localhost:${port}`);
  if (lan) console.log(`  같은 와이파이 폰: http://${lan.address}:${port}`);
  console.log(`  영상 폴더: ${ROOT}  (끄려면 Ctrl+C)`);
});
server.listen(port, '0.0.0.0');
