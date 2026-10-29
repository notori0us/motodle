// Reject candidates already decided or held in earlier batches, and any model that already has a puzzle.
// Usage: node exclude-earlier.cjs <review.json> <public/puzzles dir> <earlier-review.json>...
const fs = require('fs');
const [,, reviewPath, puzzlesDir, ...earlier] = process.argv;
const r = JSON.parse(fs.readFileSync(reviewPath, 'utf8'));
const used = new Set(fs.readdirSync(puzzlesDir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
  .map(f => JSON.parse(fs.readFileSync(`${puzzlesDir}/${f}`)).answer.modelId));
const seen = new Map();
for (const f of earlier) for (const c of JSON.parse(fs.readFileSync(f, 'utf8')).candidates) {
  if (c.decision !== 'pending') seen.set(c.candidateId, `decided ${c.decision} in an earlier batch`);
  else if (c.operator && c.operator.note) seen.set(c.candidateId, `held in an earlier batch: ${c.operator.note.slice(0, 80)}`);
}
let usedModel = 0, earlierHit = 0;
for (const c of r.candidates) {
  if (c.decision !== 'pending') continue;
  if (used.has(c.modelId)) { c.decision = 'reject'; c.operator.note = 'model already has a puzzle'; usedModel++; continue; }
  const why = seen.get(c.candidateId);
  if (why) { c.decision = 'reject'; c.operator.note = why; earlierHit++; }
}
fs.writeFileSync(reviewPath, JSON.stringify(r, null, 2) + '\n');
console.log({ usedModels: used.size, rejectedUsedModel: usedModel, rejectedEarlier: earlierHit, pendingLeft: r.candidates.filter(c => c.decision === 'pending').length });
