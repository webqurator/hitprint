#!/usr/bin/env node
// Narration: script.json (lines) → voice.wav + words.json (start/end ms per line).
// Each line is generated separately and joined with a gap, so line timings are exact without forced alignment.
//   node scripts/voice.cjs <episode folder> [--engine zonos|typecast|elevenlabs] [--voice id] [--gap 0.25] [--speed 1.15 (default; VOICE_SPEED in .env)]
//   zonos      = local ZONOS3 server (default http://127.0.0.1:1919, ZONOS_URL). --voice <preset name> (--list), speaker id, or --ref <clip> to clone a voice
//   typecast   = TYPECAST_API_KEY, --voice is a voice_id (required)
//   elevenlabs = ELEVENLABS_API_KEY, --voice is a voice_id (required)
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ffmpeg = require('ffmpeg-static'); const { env, need } = require('./lib/env.cjs');

const args = process.argv.slice(2), opt = { engine: env('VOICE_ENGINE') || ((process.platform === 'darwin' && os.arch() === 'arm64') || process.platform === 'win32' ? 'zonos' : 'qwen'), gap: 0.25 }; let EP;
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--engine') opt.engine = args[++i]; else if (a === '--voice') opt.voice = args[++i]; else if (a === '--speed') opt.speed = +args[++i]; else if (a === '--ref') opt.ref = path.resolve(args[++i]); else if (a === '--ref-text') opt.refText = args[++i]; else if (a === '--list') opt.list = true; else if (a === '--gap') opt.gap = +args[++i]; else EP = a; }
{ const br = EP && require('./lib/brand.cjs').forEpisode(path.resolve(EP)); if (br) { if (!opt.voice && br.voice) opt.voice = br.voice; if (opt.speed == null && br.speed) opt.speed = br.speed; } }
if (opt.speed == null) opt.speed = +(env('VOICE_SPEED') || 1.15);
if (opt.list) { const P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'voices.json'), 'utf8')); Object.entries(P).filter(([k]) => k[0] !== '_').forEach(([k, v]) => console.log(`• ${k} — fits ${v.fit}`)); console.log('• (clone) --ref my_voice.wav — copy the voice from a 5–15s clip'); process.exit(0); }
if (!EP) { console.log('Usage: voice.cjs <episode folder> [--engine zonos|typecast|elevenlabs] [--voice id]'); process.exit(0); }
EP = path.resolve(EP);
const lines = JSON.parse(fs.readFileSync(path.join(EP, 'script.json'), 'utf8')).lines.map(l => typeof l === 'string' ? l : l.text);

const ENGINES = {
  async zonos(text) {
    const base = env('ZONOS_URL') || 'http://127.0.0.1:1919';
    if (!opt._zs) { let sp; try { sp = (await (await fetch(`${base}/v2/speakers`)).json()).speakers; } catch (e) { // server is off → start it automatically (setup.cjs voice-start), then try once more
        if (opt._started) throw new Error(`ZONOS3 server is not responding (${base}). Install: node scripts/setup.cjs voice`);
        opt._started = true; const r = spawnSync(process.execPath, [path.join(__dirname, 'setup.cjs'), 'voice-start'], { stdio: 'inherit' }); if (r.status) throw new Error('Could not start the ZONOS3 server');
        sp = (await (await fetch(`${base}/v2/speakers`)).json()).speakers; }
      const ko = g => (sp.find(s => new RegExp(` ko ${g} `).test(s.label + ' ')) || sp[0]).id, P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'voices.json'), 'utf8'));
      const pre = P[opt.voice || '차분한 여자'];
      // --voice: preset name (voices.json) | speaker id | --ref clone-from-voice-file
      opt._zs = opt.ref ? { speaker_audio_base64: fs.readFileSync(opt.ref).toString('base64'), speaker_mode: 'embedding' }   // embedding mode = only the speaker encoder (50MB) needed. Raw-reference mode needs +5.6GB
       
        : pre ? { speaker_embedding_id: ko(pre.speaker), ...(pre.embedding ? { speaker_mode: 'embedding' } : {}), ...(pre.controls ? { controls: pre.controls } : {}) }
        : { speaker_embedding_id: opt.voice };
      console.log(`  voice: ${opt.ref ? 'clone ' + path.basename(opt.ref) : pre ? opt.voice || '차분한 여자' : opt.voice}`); }
    const r = await fetch(`${base}/v2/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, language: env('ZONOS_LANG') || 'ko', stream: false, format: 'wav', ...opt._zs }) });
    const buf = Buffer.from(await r.arrayBuffer()); if (!r.ok || buf.slice(0, 4).toString() !== 'RIFF') throw new Error(`zonos ${r.status} ${buf.toString().slice(0, 200)}`); return { buf, ext: 'wav' };
  },
  // Qwen3-TTS: voice-clone model → reads the bundled reference voice (voices/ref/<preset>.wav) for the preset, or the --ref clip.
  // Lines are batched (loading the model takes time), so they're generated in one go up front and returned per line.
  async qwen(text, i) {
    if (!opt._qw) { const { QDIR, qpy } = require('./setup.cjs'); if (!fs.existsSync(qpy())) throw new Error('Qwen3-TTS is not installed: node scripts/setup.cjs voice-qwen');
      const refDir = path.join(__dirname, '..', 'voices', 'ref'), refText = fs.readFileSync(path.join(refDir, '_text.txt'), 'utf8').trim();
      const ref = opt.ref || path.join(refDir, `${opt.voice || '차분한 여자'}.wav`); if (!fs.existsSync(ref)) throw new Error(`No reference voice: ${ref} (node scripts/voice.cjs --list)`);
      const rt = opt.ref ? (opt.refText || '') : refText; if (opt.ref && !rt) throw new Error('With qwen, --ref also needs --ref-text "<the sentence spoken in that clip>"');
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-qwen-')), jobs = lines.map((t, k) => ({ text: t, ref_audio: ref, ref_text: rt, out: path.join(tmp, `q${k}.wav`), language: 'Korean' }));
      fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(jobs));
      console.log(`  voice: Qwen3-TTS · ${opt.ref ? 'clone ' + path.basename(ref) : opt.voice || '차분한 여자'} (loading the model, can take a minute)`);
      const r = spawnSync(qpy(), [path.join(__dirname, 'py', 'qwen_voice.py'), path.join(tmp, 'jobs.json')], { stdio: 'inherit', env: { ...process.env, HP_QWEN_DIR: QDIR, PYTHONIOENCODING: 'utf-8' } });
      if (r.status) throw new Error('Qwen3-TTS generation failed'); opt._qw = jobs; }
    return { buf: fs.readFileSync(opt._qw[i].out), ext: 'wav' };
  },
  async typecast(text) {
    if (!opt.voice) throw new Error('typecast needs --voice <voice_id>');
    const r = await fetch('https://api.typecast.ai/v1/text-to-speech', { method: 'POST', headers: { 'X-API-KEY': need('TYPECAST_API_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ voice_id: opt.voice, text, model: 'ssfm-v21', language: 'kor', output: { audio_format: 'wav' } }) });
    if (!r.ok) throw new Error(`typecast ${r.status} ${(await r.text()).slice(0, 200)}`); return { buf: Buffer.from(await r.arrayBuffer()), ext: 'wav' };
  },
  async elevenlabs(text) {
    if (!opt.voice) throw new Error('elevenlabs needs --voice <voice_id>');
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${opt.voice}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': need('ELEVENLABS_API_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }) });
    if (!r.ok) throw new Error(`elevenlabs ${r.status} ${(await r.text()).slice(0, 200)}`); return { buf: Buffer.from(await r.arrayBuffer()), ext: 'mp3' };
  }
};
const durOf = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(ffmpeg, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };

(async () => {
  const gen = ENGINES[opt.engine]; if (!gen) throw new Error(`Unknown engine: ${opt.engine} (zonos|qwen|typecast|elevenlabs)`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-voice-')), parts = [], words = []; let t = 0;
  for (let i = 0; i < lines.length; i++) {
    for (let tries = 0; ; tries++) {   // a take that comes back silent/empty (rare, zonos) is regenerated
    const { buf, ext } = await gen(lines[i], i), raw = path.join(tmp, `r${i}.${ext}`), wav = path.join(tmp, `l${i}.wav`);
    fs.writeFileSync(raw, buf);
    // trim leading/trailing silence + normalize to 48k stereo
    const fr = spawnSync(ffmpeg, ['-v', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,' + (opt.speed !== 1 ? `atempo=${opt.speed},` : '') + 'loudnorm=I=-18:TP=-1.5:LRA=7', '-ar', '48000', '-ac', '2', wav]); if (fr.status || !fs.existsSync(wav)) throw new Error(`audio cleanup failed (line ${i + 1}): ${String(fr.stderr).slice(-300)}`);
    const d = durOf(wav); if (d < 0.2) { if (tries < 2) { console.log(`↻ ${i + 1}/${lines.length} empty take, regenerating`); continue; } throw new Error(`line ${i + 1} came back silent 3 times: ${lines[i]}`); }
    { const st = spawnSync(ffmpeg, ['-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, I = [...st.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();   // 2nd pass: exact gain so every line lands at -18 LUFS
      if (I) { const g = path.join(tmp, `g${i}.wav`); spawnSync(ffmpeg, ['-v', 'error', '-y', '-i', wav, '-af', `volume=${(-18 - +I[1]).toFixed(2)}dB,alimiter=limit=0.89`, g]); fs.renameSync(g, wav); } }
    words.push({ text: lines[i], start_ms: Math.round(t * 1000), end_ms: Math.round((t + d) * 1000) });
    parts.push(wav); t += d + opt.gap; console.log(`✔ ${i + 1}/${lines.length} ${d.toFixed(2)}s ${lines[i].slice(0, 24)}`); break; }
  }
  const list = path.join(tmp, 'list.txt'), gap = path.join(tmp, 'gap.wav');
  spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(opt.gap), gap]);
  fs.writeFileSync(list, parts.map(p => `file '${p}'\nfile '${gap}'`).join('\n'));
  const r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', path.join(EP, 'voice.wav')], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  fs.writeFileSync(path.join(EP, 'words.json'), JSON.stringify({ engine: opt.engine, lines: words }, null, 1));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✔ voice.wav ${t.toFixed(2)}s · words.json ${words.length} lines`);
})().catch(e => { console.error('⛔', e.message, process.env.HP_DEBUG ? e.stack : ''); process.exit(1); });
