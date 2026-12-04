import fs from 'node:fs';
import { WikimediaClient } from '../lib/wikimedia';
const out = process.argv[2];
const cat = JSON.parse(fs.readFileSync('public/catalog.json', 'utf8'));
const makes = new Map(cat.makes.map((m: any) => [m.id, m]));
const used = new Set(fs.readdirSync('public/puzzles').filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
  .map((f) => JSON.parse(fs.readFileSync(`public/puzzles/${f}`, 'utf8')).answer.modelId));
const client = new WikimediaClient({ cacheDir: '.cache/wikimedia' });
const rows: any[] = [];
const todo = cat.models.filter((m: any) => !used.has(m.id));
let n = 0;
for (const m of todo) {
  const make: any = makes.get(m.makeId);
  const q = `${make.name} ${m.name}`;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=14&gsrlimit=12&gsrsearch=${encodeURIComponent(q)}&prop=categoryinfo`;
  let hits: any[] = [];
  try {
    const r: any = await client.requestJson(url);
    hits = (r.data?.query?.pages ?? []).sort((a: any, b: any) => a.index - b.index)
      .map((p: any) => ({ title: p.title, files: p.categoryinfo?.files ?? 0, subcats: p.categoryinfo?.subcats ?? 0 }));
  } catch (e) { console.error(m.id, String(e)); }
  rows.push({ modelId: m.id, make: make.name, model: m.name, aliases: m.aliases, years: m.years, guessed: `Category:${q}`, hits });
  if (++n % 100 === 0) console.error(n, '/', todo.length);
}
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
console.log('models', rows.length, 'with hits', rows.filter((r) => r.hits.length).length, JSON.stringify(client.getStats()));
