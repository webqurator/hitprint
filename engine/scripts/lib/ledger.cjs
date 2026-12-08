// Used-asset ledger: content hashes of pictures/clips that already went into a finished video. ~/.hitprint/used.json
// Rule: a picture used in one video is never used again, neither twice in the same video nor in another video.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const FILE = process.env.HP_LEDGER || path.join(os.homedir(), '.hitprint', 'used.json');
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 32);
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return {}; } };
// files: [path]. Duplicates within one batch and hits from earlier videos are both returned (empty list = OK).
function check(files, episode) {
  const L = load(), seen = {}, bad = [];
  files.forEach(f => { const h = hash(f);
    if (seen[h]) bad.push(`${path.basename(f)} = same picture as ${path.basename(seen[h])} (used twice in this video)`);
    else if (L[h] && L[h].episode !== episode) bad.push(`${path.basename(f)} = already used in ${L[h].episode} (${L[h].at.slice(0, 10)})`);
    seen[h] = f; });
  return bad;
}
function record(files, episode) {
  const L = load(), at = new Date().toISOString(); files.forEach(f => { L[hash(f)] = { episode, file: path.basename(f), at }; });
  fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(L, null, 1));
}
module.exports = { check, record, hash, FILE };
