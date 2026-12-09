// Nova intent classifier (character n-gram TF-IDF + logistic regression), runs in plain Node.js.
// Usage:  import { classifyIntent } from './classify.js';  classifyIntent('chennai to goa')
//         -> { label: 'route', confidence: 0.91, scores: {...} }
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const M = JSON.parse(fs.readFileSync(path.join(dir, 'model.json'), 'utf8'));
const index = new Map(M.terms.map((t, i) => [t, i]));
const [NMIN, NMAX] = M.ngram;

function grams(text) {
  const out = [];
  for (const w of text.toLowerCase().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)) {
    const p = ` ${w} `;
    for (let n = NMIN; n <= NMAX; n++) {
      for (let i = 0; i + n <= p.length; i++) out.push(p.slice(i, i + n));
    }
  }
  return out;
}

export function classifyIntent(text) {
  const counts = new Map();
  for (const g of grams(String(text || ''))) {
    const j = index.get(g);
    if (j !== undefined) counts.set(j, (counts.get(j) || 0) + 1);
  }
  const x = [];
  let norm = 0;
  for (const [j, c] of counts) {
    const v = (1 + Math.log(c)) * M.idf[j];
    x.push([j, v]);
    norm += v * v;
  }
  norm = Math.sqrt(norm) || 1;
  const logits = M.labels.map((_, k) => {
    let s = M.intercept[k];
    for (const [j, v] of x) s += M.coef[k][j] * (v / norm);
    return s;
  });
  const mx = Math.max(...logits);
  const ex = logits.map((l) => Math.exp(l - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  const probs = ex.map((e) => e / sum);
  let best = 0;
  probs.forEach((p, k) => { if (p > probs[best]) best = k; });
  return {
    label: M.labels[best],
    confidence: Number(probs[best].toFixed(4)),
    scores: Object.fromEntries(M.labels.map((l, k) => [l, Number(probs[k].toFixed(4))])),
  };
}
