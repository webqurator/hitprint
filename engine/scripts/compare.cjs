#!/usr/bin/env node
// Side-by-side comparison video: source (left) | remake (right). Same height, the shorter one holds its last frame. Sound = remake.
//   node scripts/compare.cjs <episode folder> [--source source.mp4] [--audio source|remake]
// Source lookup: --source → <episode>/seg.mp4 → the source episode of the template used (template.json from) seg.mp4
// Result: <episode>/compare.mp4 (for internal checks; it contains source footage, so never upload it)
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ffmpeg = require('ffmpeg-static');
const args = process.argv.slice(2), opt = { audio: 'remake' }; let EP;
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--source') opt.source = path.resolve(args[++i]); else if (a === '--audio') opt.audio = args[++i]; else EP = path.resolve(a); }
if (!EP) { console.log('Usage: compare.cjs <episode folder> [--source source.mp4] [--audio source|remake]'); process.exit(0); }
const final = path.join(EP, 'final.mp4'); if (!fs.existsSync(final)) { console.error('⛔ final.mp4 is missing: ' + final); process.exit(1); }
const fromTpl = () => { try { const T = JSON.parse(fs.readFileSync(path.join(EP, 'template.json'), 'utf8')); return path.join(path.dirname(EP), T.from, 'seg.mp4'); } catch (e) { return null; } };
const src = [opt.source, path.join(EP, 'seg.mp4'), fromTpl()].find(f => f && fs.existsSync(f));
if (!src) { console.error('⛔ Source video not found. Pass --source <source.mp4> (the source seg.mp4 must not be deleted)'); process.exit(1); }
const dur = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(ffmpeg, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); return +m[1] * 3600 + +m[2] * 60 + +m[3]; };
const D = Math.max(dur(src), dur(final));
// Label font: system Korean font (ffmpeg drawtext needs a font file)
const FONT = ['/System/Library/Fonts/AppleSDGothicNeo.ttc', 'C:\\Windows\\Fonts\\malgunbd.ttf', 'C:\\Windows\\Fonts\\malgun.ttf', '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf'].find(fs.existsSync);
const esc = s => s.replace(/\\/g, '/').replace(/:/g, '\\:');
const label = t => FONT ? `,drawtext=fontfile='${esc(FONT)}':text='${t}':fontsize=44:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=14:x=(w-text_w)/2:y=24` : '';
const side = (i, t) => `[${i}:v]scale=-2:1280,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=${D.toFixed(2)},trim=0:${D.toFixed(2)},format=yuv420p${label(t)}[v${i}]`;
const a = opt.audio === 'source' ? 0 : 1;
const fc = [side(0, '원본'), side(1, '리메이크'), '[v0][v1]hstack=inputs=2:shortest=0[v]', `[${a}:a]apad,atrim=0:${D.toFixed(2)}[a]`].join(';');
const out = path.join(EP, 'compare.mp4');
const r = spawnSync(ffmpeg, ['-y', '-v', 'error', '-i', src, '-i', final, '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', out], { encoding: 'utf8' });
if (r.status) { console.error(r.stderr); process.exit(1); }
console.log(`✔ ${out} (${D.toFixed(1)}s · left = source ${path.relative(path.dirname(EP), src)} · right = remake · sound = ${opt.audio === 'source' ? 'source' : 'remake'})`);
