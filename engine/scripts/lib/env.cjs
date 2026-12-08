// Load buyer keys: environment variables first, then ~/.hitprint/.env (KEY=VALUE per line). Never print key values.
const fs = require('fs'), path = require('path'), os = require('os');
const FILE = path.join(os.homedir(), '.hitprint', '.env');
let cache;
function env(name) {
  if (process.env[name]) return process.env[name];
  if (!cache) { cache = {}; try { fs.readFileSync(FILE, 'utf8').split(/\r?\n/).forEach(l => { const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m) cache[m[1]] = m[2].replace(/^["']|["']$/g, ''); }); } catch (e) {} }
  return cache[name] || '';
}
function need(name, hint) { const v = env(name); if (!v) { console.error(`⛔ ${name} is missing. Add a ${name}=... line to ${FILE}.${hint ? ' ' + hint : ''}`); process.exit(2); } return v; }
// Where episodes are saved: OUT_DIR in .env, else the OS videos folder (Mac ~/Movies, Windows %USERPROFILE%\Videos, Linux ~/Videos) + /hitprint
const outRoot = () => env('OUT_DIR') || path.join(os.homedir(), process.platform === 'darwin' ? 'Movies' : 'Videos', 'hitprint');
module.exports = { env, need, FILE, outRoot };
