// Récupère les titres des flux RSS sport des dernières 36 h et écrit data/candidats-AAAA-MM-JJ.json
// Usage : node scripts/selection.mjs [AAAA-MM-JJ]
import fs from 'node:fs';
import path from 'node:path';
import {horsFoot} from './horsfoot.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const flux = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'flux.json'), 'utf8'));
const decoder = (t = '') => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/\s+/g, ' ').trim();
const balise = (x, nom) => x.match(new RegExp('<' + nom + '[^>]*>([^]*?)</' + nom + '>'))?.[1];

const limite = Date.now() - 36 * 3600e3;
const tous = [];
for (const f of flux) {
  try {
    const r = await fetch(f.url, {headers: {'User-Agent': 'Mozilla/5.0'}, signal: AbortSignal.timeout(20000)});
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const xml = await r.text();
    const items = xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? [];
    for (const it of items) {
      const titre = decoder(balise(it, 'title'));
      const lien = decoder(balise(it, 'link'));
      const resume = decoder(balise(it, 'description')).slice(0, 400);
      const quand = new Date(decoder(balise(it, 'pubDate') ?? balise(it, 'dc:date') ?? '')).getTime();
      if (process.env.DEBUG) console.log(f.nom, titre.slice(0, 30), lien.slice(0, 20), resume.length, quand, limite);
      if (!titre || !lien || !(quand >= limite)) continue;
      if (/^(pronostic|direct\.?|live)\b/i.test(titre) || resume.length < 40) continue; // pronostics, directs, fiches joueurs sans info
      if (horsFoot({titre, resume, lien})) { if (process.env.DEBUG) console.log(`  écarté (${horsFoot({titre, resume, lien})}) : ${titre.slice(0, 60)}`); continue; }
      tous.push({source: f.nom, langue: f.langue, afrique: !!f.afrique, rumeurs: !!f.rumeurs, titre, resume, lien, date: new Date(quand).toISOString()});
    }
    console.log(`✔ ${f.nom}`);
  } catch (e) { console.warn(`⚠ ${f.nom} : ${e.message}`); }
}
const vus = new Set();
const candidats = tous.filter((c) => { const k = c.titre.toLowerCase().slice(0, 40); if (vus.has(k)) return false; vus.add(k); return true; })
  .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 80);
fs.writeFileSync(path.join(racine, 'data', `candidats-${id}.json`), JSON.stringify(candidats, null, 2));
console.log(`${candidats.length} candidats → data/candidats-${id}.json`);
if (candidats.length < 8) { console.error('Trop peu de titres récupérés.'); process.exit(1); }
