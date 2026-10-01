// Apply workflow verdicts to the review file. Usage: node apply-verdicts.cjs <review.json> <verdicts.json> <pool.json> <review date YYYY-MM-DD>
// verdicts.json = the workflow's `rows` array: [{candidateId, blind, adj}]
const fs = require('fs');
const path = require('path');
const [,, reviewPath, verdictsPath, poolPath, reviewDate] = process.argv;
const MIN_SOURCE_WIDTH = 2182; // schema/constants.ts
const review = JSON.parse(fs.readFileSync(reviewPath, 'utf8'));
const rows = JSON.parse(fs.readFileSync(verdictsPath, 'utf8'));
const pool = Object.fromEntries(JSON.parse(fs.readFileSync(poolPath, 'utf8')).map(p => [p.candidateId, p]));
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/catalog.json'), 'utf8'));
const modelMake = Object.fromEntries(catalog.models.map(m => [m.id, m.makeId]));
const byId = Object.fromEntries(review.candidates.map(c => [c.candidateId, c]));
const num = s => { const n = Number(String(s ?? '').trim()); return Number.isFinite(n) && String(s).trim() !== '' ? n : null };
const approved = []; const rejected = []; const held = [];
for (const r of rows) {
  const c = byId[r.candidateId]; if (!c) { console.log('not in review file', r.candidateId); continue }
  const a = r.adj; const b = r.blind; const p = pool[r.candidateId];
  const hold = why => { c.operator.note = `HELD (${reviewDate || 'unknown-date'}): ${why}`.slice(0, 500); held.push({ id: r.candidateId, why }) };
  if (!a) { held.push({ id: r.candidateId, why: 'no adjudication' }); continue }
  if (a.decision !== 'approve') { c.decision = 'reject'; c.operator.note = `rejected by review ${reviewDate || 'unknown-date'}: ${a.reasons}`.slice(0, 500); rejected.push(r.candidateId); continue }
  // guards: blind make must agree; a blind model that differs is held unless the adjudicator called it a variant of the claim
  const blindMakeOk = b && (b.modelId && modelMake[b.modelId]
    ? modelMake[b.modelId] === p.claim.makeId
    : b.make && b.make.toLowerCase().replace(/[^a-z]/g, '').includes(p.claim.make.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4)));
  const blindModelOk = b && b.modelId === p.claim.modelId;
  const year = num(a.year);
  if (!year) { hold('approve without year'); continue }
  if (!blindMakeOk) { hold(`blind make "${b && b.make}" != claim ${p.claim.make}`); continue }
  if (!blindModelOk && a.modelRelation !== 'variant-of-claim') { hold(`blind modelId ${b && b.modelId} != claim ${p.claim.modelId} (${a.modelRelation || 'no relation given'})`); continue }
  const fx = num(a.focusX), fy = num(a.focusY);
  if (fx === null || fy === null || (fx === 0 && fy === 0)) { hold(`approve without focus (${a.focusX},${a.focusY})`); continue }
  const sc = (a.sourceCrop || '').split(',').map(s => num(s));
  const sourceCrop = (sc.length === 4 && sc.every(v => v !== null)) ? { x: sc[0], y: sc[1], w: sc[2], h: sc[3] } : null;
  if (sourceCrop) {
    const usable = Math.min(Math.round(sourceCrop.w * c.width), Math.round(Math.round(sourceCrop.h * c.height) * 4 / 3));
    if (sourceCrop.x + sourceCrop.w > 1.0001 || sourceCrop.y + sourceCrop.h > 1.0001 || usable < MIN_SOURCE_WIDTH) { hold(`sourceCrop ${a.sourceCrop} invalid or usable ${usable} < ${MIN_SOURCE_WIDTH}`); continue }
  }
  const override = a.modelIdFinal && a.modelIdFinal !== p.claim.modelId ? a.modelIdFinal : null;
  if (override && modelMake[override] !== p.claim.makeId) { hold(`modelIdFinal ${override} is not a ${p.claim.makeId} catalog id`); continue }
  c.decision = 'approve';
  c.operator.year = year === c.yearProposed ? null : year;
  c.operator.focus = { x: Math.min(0.98, Math.max(0.02, fx)), y: Math.min(0.98, Math.max(0.02, fy)) };
  c.operator.sourceCrop = sourceCrop;
  c.operator.modelIdOverride = override;
  c.operator.note = `${a.yearBasis || ''} | blind: ${b ? `${b.make} ${b.model} ${b.yearFrom}-${b.yearTo} (${b.confidence})` : 'n/a'} | ${a.risks || ''}`.slice(0, 500);
  approved.push({ id: r.candidateId, make: p.claim.make, model: p.claim.model, year, relation: a.modelRelation, blindModelId: b && b.modelId, override, detailRisk: a.detailRisk === 'yes', risks: a.risks || '' });
}
fs.writeFileSync(reviewPath, JSON.stringify(review, null, 2) + '\n');
console.log('approved', approved.length, 'rejected', rejected.length, 'held', held.length);
for (const h of held) console.log('HELD', h.id, h.why);
for (const a of approved) console.log('APPROVE', a.id, a.make, a.model, a.year,
  a.relation === 'variant-of-claim' ? `(VARIANT blind=${a.blindModelId} publish=${a.override || 'claim'} — add both to acceptModelIds)` : '',
  a.detailRisk ? '(detailRisk)' : '', a.risks ? `risk: ${a.risks.slice(0, 120)}` : '');
