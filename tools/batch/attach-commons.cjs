// Attach Commons title/description/capture date to a triaged pool (from the API response cache) and split it
// into per-batch files for the verify workflow. Usage: node attach-commons.cjs <pool.json> <out dir> <thumbs dir>
// Writes <out dir>/bNN.json (8 entries each) and <out dir>/args.json (the Workflow `args`).
const fs = require('fs');
const path = require('path');
const [,, poolPath, outDir, thumbsDir] = process.argv;
const repo = path.resolve(__dirname, '../..');
const pool = JSON.parse(fs.readFileSync(poolPath, 'utf8'));
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const meta = {};
const walk = o => {
  if (!o || typeof o !== 'object') return;
  if (o.pageid && o.imageinfo) {
    const e = (Array.isArray(o.imageinfo) ? o.imageinfo[0] : o.imageinfo)?.extmetadata;
    if (e) meta['M' + o.pageid] = { objectName: strip(e.ObjectName?.value), description: strip(e.ImageDescription?.value).slice(0, 1500), dateTimeOriginal: strip(e.DateTimeOriginal?.value) };
  }
  for (const v of Object.values(o)) walk(v);
};
const cache = path.join(repo, '.cache/wikimedia');
for (const f of fs.readdirSync(cache)) { if (!f.endsWith('.json')) continue; try { walk(JSON.parse(fs.readFileSync(path.join(cache, f), 'utf8'))) } catch {} }
const missing = pool.filter(p => !(p.commons = meta[p.candidateId] || null));
if (missing.length) { console.error('no cached Commons text for', missing.map(p => p.candidateId).join(','), '— re-run fetch'); process.exit(1) }
fs.mkdirSync(outDir, { recursive: true });
const batches = [];
for (let i = 0; i < pool.length; i += 8) {
  const b = pool.slice(i, i + 8);
  fs.writeFileSync(path.join(outDir, `b${String(batches.length + 1).padStart(2, '0')}.json`), JSON.stringify(b, null, 1));
  batches.push(b.map(p => p.candidateId));
}
fs.writeFileSync(poolPath, JSON.stringify(pool, null, 1));
fs.writeFileSync(path.join(outDir, 'args.json'), JSON.stringify({ repo, thumbsDir: path.resolve(thumbsDir), poolDir: path.resolve(outDir), batches }));
console.log('pool', pool.length, 'batches', batches.length, '→', path.join(outDir, 'args.json'));
