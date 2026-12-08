#!/usr/bin/env node
// 장면 파일에서 화면에 나오는 글자를 전부 찾아 위치(경로)와 함께 보여줘요. 문구를 바꿀 때 이 경로의 값을 고치면 돼요.
//   node scripts/texts.cjs scenes/wordPush.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const f = process.argv[2]; if (!f) { console.log('쓰는 법: node scripts/texts.cjs <장면 파일.js>'); process.exit(0); }
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.resolve(f), 'utf8'), ctx); const S = ctx.window.SPEC;
const KEYS = new Set(['t', 'text', 'html', 'word', 'num', 'cap', 'sub', 'date', 'note', 'label', 'l1', 'l2', 'top', 'title', 'handle', 'ko']);
const strip = s => String(s).replace(/<br\s*\/?>/g, ' ⏎ ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const skip = /^(pairCss|fonts|bg|chrome\.title|why|key|src|id|no)$/;
const walk = (o, p) => { if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${p}[${i}]`));
  if (o && typeof o === 'object') return Object.entries(o).forEach(([k, v]) => { const q = p ? `${p}.${k}` : k; if (skip.test(q)) return;
    if (KEYS.has(k) && (typeof v === 'string' || typeof v === 'number') && String(v).trim() && (k === 'num' || !/^\d+$/.test(String(v))) || (k === 'text' && Array.isArray(v))) {
      const val = Array.isArray(v) ? v.map(g => g.t).join('') : strip(v); if (val && !/^(rgba?\(|#[0-9a-f]{3,8}$)/i.test(val) && (k === 'num' || !/^[\d.\s-]+$/.test(val))) console.log(`${q}  →  ${val}`); if (!Array.isArray(v)) return; }
    if (k === 'words' || k === 'lines' || k === 'sugg') { if (Array.isArray(v) && v.every(x => typeof x === 'string')) return console.log(`${q}  →  ${v.join(' | ')}`); }
    walk(v, q); }); };
console.log(`# ${S.id} ${S.ko} (${S.key}) · ${S.dur}초 · 폰트 짝 ${S.pair.join(' × ')}`); walk(S, '');
