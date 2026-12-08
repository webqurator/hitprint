#!/usr/bin/env node
// Picture generation, one entry point. Picks whatever provider is available.
//   node scripts/image.cjs <save file> --prompt "..." [--ref source_frame.jpg ...] [--aspect 9:16] [--provider higgsfield-cli|kie|higgsfield-api]
// Auto order: Higgsfield CLI (logged-in subscription credits) → Kie (KIE_API_KEY) → Higgsfield API (HF_CREDENTIALS)
// ponytail: providers are shell-outs/thin wrappers. Add a Codex image fallback here when needed.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { env } = require('./lib/env.cjs');
const args = process.argv.slice(2), o = { refs: [], aspect: '9:16' }; let out;
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--prompt') o.prompt = args[++i]; else if (a === '--ref') o.refs.push(args[++i]); else if (a === '--aspect') o.aspect = args[++i]; else if (a === '--provider') o.provider = args[++i]; else if (a === '--quality') o.quality = args[++i]; else out = a; }
if (!out || !o.prompt) { console.log('Usage: image.cjs <save file> --prompt "..." [--ref image ...] [--aspect 9:16] [--provider higgsfield-cli|kie|higgsfield-api]'); process.exit(0); }

const hasCli = () => spawnSync('higgsfield', ['account', 'status'], { encoding: 'utf8' }).status === 0;
const PROVIDERS = {
  'higgsfield-cli': {
    ok: hasCli,
    async run() {
      const a = ['generate', 'create', 'gpt_image_2_6', '--prompt', o.prompt, '--aspect_ratio', o.aspect, '--quality', o.quality || 'medium', '--wait', '--wait-timeout', '10m', '--json'];
      o.refs.forEach(r => a.push('--image', path.resolve(r)));   // local files are uploaded automatically
      const r = spawnSync('higgsfield', a, { encoding: 'utf8', maxBuffer: 1 << 24 });
      if (r.status) throw new Error((r.stderr || r.stdout).slice(-400));
      const j = JSON.parse(r.stdout), job = Array.isArray(j) ? j[0] : j;
      if (job.status !== 'completed' || !job.result_url) throw new Error('higgsfield ' + job.status);
      fs.writeFileSync(out, Buffer.from(await (await fetch(job.result_url)).arrayBuffer()));
    }
  },
  kie: {
    ok: () => !!env('KIE_API_KEY'),
    async run() { const K = require('./kie.cjs'); const urls = []; for (const r of o.refs) urls.push(await K.upload(r));
      await K.job(urls.length ? 'gpt-image-2-image-to-image' : 'gpt-image-2-text-to-image', { prompt: o.prompt, ...(urls.length ? { input_urls: urls } : {}), aspect_ratio: o.aspect, resolution: '2K' }, out); }
  },
  'higgsfield-api': {
    ok: () => !!env('HF_CREDENTIALS'),
    async run() { const H = require('./higgsfield.cjs'); await H.job('higgsfield-ai/soul/v2/standard', { prompt: o.prompt, aspect_ratio: o.aspect, resolution: '1080p' }, out); }
  }
};
(async () => {
  const name = o.provider || env('IMAGE_PROVIDER') || Object.keys(PROVIDERS).find(k => PROVIDERS[k].ok());
  if (!name || !PROVIDERS[name]) throw new Error('No image provider available. Set up one of: Higgsfield CLI (higgsfield auth login), KIE_API_KEY, or HF_CREDENTIALS');
  const t0 = Date.now(); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await PROVIDERS[name].run(); console.log(`✔ ${out} (${name}, ${Math.round((Date.now() - t0) / 1000)}s)`);
})().catch(e => { console.error('⛔', e.message); process.exit(1); });
