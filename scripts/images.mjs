// Images de fond libres de droits (Pexels, API gratuite) : ambiances de stade, jamais de match ni de joueur identifiable.
// Licence Pexels : usage commercial gratuit, crédit non obligatoire mais apprécié : on crédite les photographes dans la description.
// Variable : PEXELS_API_KEY (sans elle : pas d'image, la vidéo garde son décor animé).
import fs from 'node:fs';
import path from 'node:path';

// Une recherche par type de chapitre : des ambiances, pour habiller sans tromper
const RECHERCHES = {
  intro: 'football stadium night lights', prochaines: 'empty football stadium', agenda: 'stadium crowd football', tops: 'soccer trophy',
  histoire: 'football fans stadium', resultats: 'soccer ball grass', bref: 'football pitch aerial', classement: 'football stadium seats',
  chiffres: 'scoreboard stadium', buteurs: 'football goal net', fin: 'stadium fireworks',
};

const hasard = (graine) => { let h = 2166136261; for (const c of String(graine)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

export const imagesDeFond = async (chapitres, dossierPublic, cle) => {
  const jeton = process.env.PEXELS_API_KEY;
  if (!jeton) { console.log('🖼  PEXELS_API_KEY absente : pas d\'images de fond (décor animé seulement).'); return {fonds: chapitres.map(() => null), credits: []}; }
  const dossier = path.join(dossierPublic, 'images', cle);
  fs.rmSync(dossier, {recursive: true, force: true});
  fs.mkdirSync(dossier, {recursive: true});
  const cache = new Map(), dejaPris = new Set(), credits = new Map();
  const fonds = [];
  for (const [i, ch] of chapitres.entries()) {
    const q = RECHERCHES[ch.type] ?? 'football stadium';
    try {
      if (!cache.has(q)) {
        const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=landscape&per_page=30`, {headers: {Authorization: jeton}, signal: AbortSignal.timeout(20000)});
        cache.set(q, r.ok ? (await r.json()).photos ?? [] : []);
        if (!r.ok) console.warn(`⚠ Pexels ${r.status} pour « ${q} »`);
      }
      const choix = cache.get(q).filter((p) => !dejaPris.has(p.id));
      if (!choix.length) { fonds.push(null); continue; }
      // un tirage qui dépend de la date : jamais les mêmes images d'une semaine à l'autre
      const photo = choix[Math.floor(hasard(`${cle}-${ch.id}`) * choix.length)];
      dejaPris.add(photo.id);
      const img = await fetch(photo.src.large2x ?? photo.src.original, {signal: AbortSignal.timeout(30000)});
      if (!img.ok) { fonds.push(null); continue; }
      const nom = `${String(i + 1).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(dossier, nom), Buffer.from(await img.arrayBuffer()));
      fonds.push(`images/${cle}/${nom}`);
      credits.set(photo.photographer, photo.photographer_url);
    } catch (e) { console.warn(`⚠ image « ${q} » : ${e.message}`); fonds.push(null); }
  }
  console.log(`🖼  ${fonds.filter(Boolean).length} images de fond (Pexels)`);
  return {fonds, credits: [...credits.keys()]};
};
