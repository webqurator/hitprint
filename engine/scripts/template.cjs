#!/usr/bin/env node
// Templates: save the structure of a finished episode under a name and reuse it for a new topic.
//   node scripts/template.cjs save <episode folder> <name>        → ~/.hitprint/templates/<name>/
//   node scripts/template.cjs list
//   node scripts/template.cjs new <name> "<topic>" [folder]      → new episode folder (cuts.json + template.json, the sentence-role skeleton)
// What's saved: cuts.json (cut lengths, transitions, caption position, sfx beats) + sentence skeleton (role, length, emphasis) + bundle, voice, kind.
// What's NOT saved: pictures, voice, script text. Every video makes these fresh (reuse is not allowed).
const fs = require('fs'), path = require('path'), os = require('os');
const DIR = path.join(os.homedir(), '.hitprint', 'templates');
const [cmd, a, b, c] = process.argv.slice(2);
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));

if (cmd === 'save') {
  const EP = path.resolve(a), name = b; if (!name) throw new Error('need a name');
  const script = J(path.join(EP, 'script.json')), lines = script.lines.map(l => typeof l === 'string' ? { text: l } : l);
  const meta = fs.existsSync(path.join(EP, 'meta.json')) ? J(path.join(EP, 'meta.json')) : {};
  const T = {
    name, from: path.basename(EP), saved: new Date().toISOString().slice(0, 10),
    kind: script.kind || '지식', bundle: meta.bundle || '정보', voice: meta.voice || J(path.join(EP, 'words.json')).engine || 'zonos',
    // sentence skeleton: if the script has a role, use it; otherwise the role is left blank. Keep the length (chars) and whether there's an emphasis.
    skeleton: lines.map((l, i) => ({ n: i + 1, role: l.role || '', chars: l.text.length, emph: !!l.emph, example: l.text })),
    tone: meta.tone || '',
  };
  const out = path.join(DIR, name); fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(EP, 'cuts.json'), path.join(out, 'cuts.json'));
  fs.writeFileSync(path.join(out, 'template.json'), JSON.stringify(T, null, 1));
  console.log(`✔ Template "${name}" saved: ${out} (${T.skeleton.length} sentences, ${J(path.join(out, 'cuts.json')).cuts.length} cuts, bundle ${T.bundle})`);
} else if (cmd === 'list') {
  if (!fs.existsSync(DIR)) return console.log('(no templates)');
  fs.readdirSync(DIR).forEach(n => { try { const T = J(path.join(DIR, n, 'template.json')); console.log(`• ${n} — ${T.kind}, ${T.bundle}, ${T.skeleton.length} sentences, from ${T.from} (${T.saved})`); } catch (e) {} });
} else if (cmd === 'new') {
  const src = path.join(DIR, a); if (!fs.existsSync(src)) throw new Error(`No such template: ${a} (node scripts/template.cjs list)`);
  const topic = b || '', slug = topic.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 30);
  const EP = path.resolve(c || path.join(require('./lib/env.cjs').outRoot(), `${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${slug}`));
  fs.mkdirSync(EP, { recursive: true });
  fs.copyFileSync(path.join(src, 'cuts.json'), path.join(EP, 'cuts.json'));
  const T = J(path.join(src, 'template.json')); T.topic = topic;
  fs.writeFileSync(path.join(EP, 'template.json'), JSON.stringify(T, null, 1));
  fs.writeFileSync(path.join(EP, 'meta.json'), JSON.stringify({ bundle: T.bundle, voice: T.voice, template: a, topic }, null, 1));
  console.log(`✔ New episode: ${EP}\n  Write script.json following the sentence skeleton in template.json (${T.skeleton.length} sentences, role and length), then: fact check (kind=${T.kind}) → pictures → voice → remake_build --bundle ${T.bundle}`);
} else console.log('Usage: template.cjs save <episode folder> <name> | list | new <name> "<topic>" [folder]');
