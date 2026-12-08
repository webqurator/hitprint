#!/usr/bin/env node
// Install check: show each item as ✔/✘ with what to do. Exits with 1 if any required item is missing.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { env, FILE } = require('./lib/env.cjs');
const has = c => spawnSync(process.platform === 'win32' ? 'where' : 'which', [c], { stdio: 'ignore' }).status === 0;
const rows = []; const row = (ok, name, fix, need = true) => rows.push({ ok, name, fix, need });
(async () => {
  const [major, minor] = process.versions.node.split('.').map(Number);
  row(major > 22 || (major === 22 && minor >= 12), `Node ${process.versions.node}`, 'Install Node.js LTS (22.12 or newer) from https://nodejs.org');
  let chrome = false, ff = false;
  try {
    const puppeteer = require('puppeteer');
    chrome = fs.existsSync(process.env.HP_CHROME || await puppeteer.executablePath());
  } catch (e) {}
  try { ff = fs.existsSync(require('ffmpeg-static')); } catch (e) {}
  row(chrome && ff, 'Render tools (Chrome, ffmpeg)', 'In the engine folder: npm ci');
  row(has('yt-dlp'), 'yt-dlp (download source videos)', 'Mac: brew install yt-dlp · Windows: winget install yt-dlp');
  row(has('rea-video'), 'rea-video (video breakdown)', 'node scripts/setup.cjs rea');
  const cli = has('higgsfield') && spawnSync('higgsfield', ['account', 'status'], { stdio: 'ignore' }).status === 0;
  const img = cli ? 'Higgsfield CLI (logged in)' : env('KIE_API_KEY') ? 'Kie key' : env('HF_CREDENTIALS') ? 'Higgsfield API key' : '';
  row(!!img, `Picture tool${img ? ': ' + img : ''}`, `node scripts/setup.cjs images (or put a key in ${FILE})`);
  const ve = env('VOICE_ENGINE') || ((process.platform === 'darwin' && os.arch() === 'arm64') || process.platform === 'win32' ? 'zonos' : 'qwen'); let vok = false;
  if (ve === 'zonos') { try { vok = (await fetch('http://127.0.0.1:1919/v2/speakers', { signal: AbortSignal.timeout(1500) })).ok; } catch (e) {}
    if (!vok) vok = ['servers/ggml', 'models'].some(d => fs.existsSync(path.join(os.homedir(), '.hitprint', 'zonos3', d, 'gguf', 'backbone-ptq.gguf'))) || fs.existsSync(path.join(os.homedir(), 'tools', 'ZONOS3-Mini', 'servers', 'ggml', 'gguf', 'backbone-ptq.gguf'));
    row(vok, 'Voice: ZONOS3 (local)', 'node scripts/setup.cjs voice  (~1.2GB, first time only · Windows: prebuilt server)'); }
  else if (ve === 'qwen') { const { qpy } = require('./setup.cjs');
    row(fs.existsSync(qpy()), 'Voice: Qwen3-TTS (local)', 'node scripts/setup.cjs voice-qwen  (2.4~4.3GB, first time only)'); }
  else row(!!env(ve === 'typecast' ? 'TYPECAST_API_KEY' : 'ELEVENLABS_API_KEY'), `Voice: ${ve}`, `Put the ${ve} key in ${FILE}`);
  const fskill = ['.claude', '.agents'].some(d => fs.existsSync(path.join(os.homedir(), d, 'skills', 'ffmpeg-skill', 'SKILL.md')));
  row(fskill && has('ffprobe') && (has('python3') || has('python')), 'Cut editing for your own footage (ffmpeg-skill, optional)', 'npx -y ffmpeg-skill setup  (needs Python 3)', false);
  // getting any response at all means we're online
  let net = false; try { await fetch('https://fonts.googleapis.com/css2?family=Inter', { signal: AbortSignal.timeout(4000) }); net = true; } catch (e) {}
  row(net, 'Internet (web fonts)', 'Check your internet connection');
  rows.forEach(r => console.log(`${r.ok ? '✔' : '✘'} ${r.name}${r.ok ? '' : '  →  ' + r.fix}`));
  const bad = rows.filter(r => !r.ok && r.need).length;
  console.log(bad ? `\n${bad} item(s) to set up` : '\nReady. Give me a video link and say "make it like this".'); process.exit(bad ? 1 : 0);
})();
