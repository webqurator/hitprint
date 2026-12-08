#!/usr/bin/env node
// Install / start helpers. Buyers run these once (or Claude/Codex runs them on the buyer's behalf).
//   node scripts/setup.cjs voice          → install ZONOS3 (Mac: MLX) + only the needed model files (~1.2GB), then start the server
//   node scripts/setup.cjs voice-start    → start the server only (already installed). voice.cjs calls this automatically
//   node scripts/setup.cjs voice-qwen     → install Qwen3-TTS (Windows default, works on Mac too). NVIDIA GPU → GPU build, else CPU build. Model 0.6B(2.4GB) / 1.7B(4.3GB, GPU 11.5GB+)
//   node scripts/setup.cjs rea            → install rea-video (video breakdown)
//   node scripts/setup.cjs images         → install the Higgsfield CLI + login guide
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync, spawn } = require('child_process');
const HOME = path.join(os.homedir(), '.hitprint'), ZDIR = path.join(HOME, 'zonos3'), PORT = 1919;
const sh = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { stdio: 'inherit', ...o }); if (r.status) { console.error(`⛔ failed: ${cmd} ${args.join(' ')}`); process.exit(1); } };
const has = c => spawnSync(process.platform === 'win32' ? 'where' : 'which', [c], { stdio: 'ignore' }).status === 0;
const up = async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/v2/speakers`, { signal: AbortSignal.timeout(1500) })).ok; } catch (e) { return false; } };
const MAC = process.platform === 'darwin' && os.arch() === 'arm64';

// Windows: prebuilt ggml server (built by GitHub Actions from the MIT-licensed ZONOS3-Mini source) → no compilers needed
const WIN = process.platform === 'win32', WIN_ZIP = 'https://github.com/webqurator/ZONOS3-Mini/releases/download/ggml-v0.1.0-va/zonos3-windows-x64-vulkan.zip';
const WDIR = path.join(ZDIR, 'win'), GG = () => WIN ? path.join(ZDIR, 'models') : path.join(ZDIR, 'servers', 'ggml');
const uvInstall = () => { if (has('uv')) return; console.log('· installing uv (Python package manager)');
  if (WIN) sh('powershell', ['-ExecutionPolicy', 'ByPass', '-c', 'irm https://astral.sh/uv/install.ps1 | iex']); else sh('sh', ['-c', 'curl -LsSf https://astral.sh/uv/install.sh | sh']);
  process.env.PATH = `${path.join(os.homedir(), '.local', 'bin')}${path.delimiter}${process.env.PATH}`; };
// ponytail: only the files needed for Korean TTS + voice cloning (embedding). Speech editing and raw-reference cloning (+5.6GB) are excluded.
const models = () => { const hf = a => sh('uvx', ['--from', 'huggingface_hub', 'hf', 'download', 'Zyphra/ZONOS3-Mini', ...a, '--local-dir', GG()]);
  hf(['gguf/backbone-ptq.gguf', 'gguf/zac-keep2.gguf', 'gguf/spk-encoder.gguf', 'gguf/steer.gguf']); hf(['--include', 'gguf/voices/*']); };
async function voice() {
  uvInstall(); fs.mkdirSync(ZDIR, { recursive: true });
  if (WIN) {
    if (!fs.existsSync(path.join(WDIR, 'zonos3-server.exe'))) { const zip = path.join(ZDIR, 'win.zip'); fs.mkdirSync(WDIR, { recursive: true });
      console.log('· downloading the ZONOS3 Windows server'); sh('curl.exe', ['-L', '--fail', '-o', zip, WIN_ZIP]); sh('tar.exe', ['-xf', zip, '-C', WDIR]); fs.unlinkSync(zip); }
    models();
  } else if (MAC) {
    if (!has('git')) { console.error('⛔ git is required (xcode-select --install)'); process.exit(1); }
    if (!fs.existsSync(path.join(ZDIR, 'pyproject.toml'))) sh('git', ['clone', '--depth', '1', '--recurse-submodules', 'https://github.com/Zyphra/ZONOS3-Mini', ZDIR]);
    sh('uv', ['sync', '--locked', '--package', 'zonos3-mlx'], { cwd: ZDIR }); models();
  } else { console.log('· Linux / Intel Mac: using Qwen3-TTS (same presets)'); return voiceQwen(); }
  await voiceStart();
}
async function voiceStart() {
  if (await up()) return console.log(`✔ ZONOS3 server already running (127.0.0.1:${PORT})`);
  const log = fs.openSync(path.join(HOME, 'zonos3.log'), 'a');
  if (WIN) { const exe = path.join(WDIR, 'zonos3-server.exe'), m = path.join(GG(), 'gguf');
    if (!fs.existsSync(exe) || !fs.existsSync(path.join(m, 'backbone-ptq.gguf'))) { console.error('⛔ ZONOS3 is not installed yet: node scripts/setup.cjs voice'); process.exit(1); }
    spawn(exe, [path.join(m, 'backbone-ptq.gguf'), '--tts-default-voices-dir', path.join(m, 'voices'), '--port', String(PORT), '--gpu'], { cwd: WDIR, detached: true, windowsHide: true, stdio: ['ignore', log, log] }).unref(); return wait(); }
  if (!MAC) { console.error('⛔ Auto-start supports Windows and Apple Silicon Macs. Other computers: use VOICE_ENGINE=qwen|typecast|elevenlabs'); process.exit(1); }
  const dir = fs.existsSync(ZDIR) ? ZDIR : path.join(os.homedir(), 'tools', 'ZONOS3-Mini');   // older developer install location
  if (!fs.existsSync(path.join(dir, 'servers', 'ggml', 'gguf', 'backbone-ptq.gguf'))) { console.error('⛔ ZONOS3 is not installed yet: node scripts/setup.cjs voice'); process.exit(1); }
  spawn('bash', [path.join(dir, 'servers', 'mlx', 'scripts', 'serve.sh')], { cwd: dir, detached: true, stdio: ['ignore', log, log], env: { ...process.env, SERVE_VOICES: path.join(dir, 'servers', 'ggml', 'gguf', 'voices') } }).unref();
  return wait(); }
async function wait() {
  process.stdout.write('· Starting the ZONOS3 server');
  for (let i = 0; i < 90; i++) { await new Promise(r => setTimeout(r, 2000)); if (await up()) return console.log(`\n✔ ZONOS3 server ready (127.0.0.1:${PORT}, log ${path.join(HOME, 'zonos3.log')})`); process.stdout.write('.'); }
  console.error(`\n⛔ The server did not start within 3 minutes. Check the log: ${path.join(HOME, 'zonos3.log')}`); process.exit(1);
}
// Qwen3-TTS: steps (Python 3.12 venv → torch 2.6 → qwen-tts 0.1.1 → model). Python comes from uv (Windows too).
const QDIR = path.join(HOME, 'qwen'), qpy = () => process.platform === 'win32' ? path.join(QDIR, 'venv', 'Scripts', 'python.exe') : path.join(QDIR, 'venv', 'bin', 'python');
function voiceQwen() {
  if (!has('uv')) { console.log('· installing uv'); if (process.platform === 'win32') sh('powershell', ['-ExecutionPolicy', 'ByPass', '-c', 'irm https://astral.sh/uv/install.ps1 | iex']); else sh('sh', ['-c', 'curl -LsSf https://astral.sh/uv/install.sh | sh']);
    process.env.PATH = `${path.join(os.homedir(), '.local', 'bin')}${path.delimiter}${process.env.PATH}`; }
  fs.mkdirSync(QDIR, { recursive: true });
  const g = spawnSync('nvidia-smi', ['--query-gpu=memory.total', '--format=csv,noheader,nounits'], { encoding: 'utf8' }), gpuGB = g.status === 0 ? (+String(g.stdout).trim().split(/\s+/)[0] || 0) / 1024 : 0;
  const gpu = gpuGB >= 5, model = gpuGB >= 11.5 ? '1.7B' : '0.6B';
  console.log(`· ${gpu ? `NVIDIA GPU ${gpuGB.toFixed(1)}GB → GPU build` : 'no GPU → CPU build (slower)'} · model ${model}`);
  if (!fs.existsSync(qpy())) sh('uv', ['venv', '--python', '3.12', path.join(QDIR, 'venv')]);
  const pip = (...a) => sh('uv', ['pip', 'install', '--python', qpy(), ...a]);
  pip('torch==2.6.0', 'torchaudio==2.6.0', ...(process.platform === 'darwin' ? [] : ['--index-url', `https://download.pytorch.org/whl/${gpu ? 'cu124' : 'cpu'}`]));
  pip('qwen-tts==0.1.1', 'soundfile', 'huggingface_hub');
  const name = `Qwen3-TTS-12Hz-${model}-Base`;
  sh(qpy(), ['-c', `from huggingface_hub import snapshot_download; snapshot_download('Qwen/${name}', local_dir=r'${path.join(QDIR, 'models', name)}')`], { env: { ...process.env, HF_HOME: path.join(QDIR, 'hf') } });
  fs.writeFileSync(path.join(QDIR, 'installed.json'), JSON.stringify({ model, gpu, at: new Date().toISOString() }));
  console.log(`✔ Qwen3-TTS ready (${model}). Put VOICE_ENGINE=qwen in ~/.hitprint/.env to make it the default`);
}
function rea() {
  const dir = path.join(HOME, 'rea-video');
  if (!fs.existsSync(dir)) sh('git', ['clone', '--depth', '1', 'https://github.com/JuneYaooo/rea-video', dir]);
  // The install script breaks on macOS bash 3.2 + Korean locale → run it with LC_ALL=C and a newer bash if available
  const bash = ['/opt/homebrew/bin/bash', '/usr/local/bin/bash'].find(fs.existsSync) || 'bash';
  sh(bash, [path.join(dir, 'scripts', 'install_skill.sh')], { env: { ...process.env, LC_ALL: 'C' } });
}
function images() {
  if (!has('higgsfield')) sh('npm', ['i', '-g', '@higgsfield/cli']);
  console.log('✔ Higgsfield CLI installed. Log in once: higgsfield auth login  (a browser window opens)');
  console.log('  Or put a KIE_API_KEY or HF_CREDENTIALS line in ~/.hitprint/.env');
}
const cmd = process.argv[2];
if (require.main === module) ({ voice, 'voice-start': voiceStart, 'voice-qwen': voiceQwen, rea, images }[cmd] || (() => console.log('Usage: setup.cjs voice | voice-start | voice-qwen | rea | images')))();
module.exports = { voiceStart, up, QDIR, qpy };
