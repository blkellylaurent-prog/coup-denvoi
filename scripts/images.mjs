// Vraies photos en fond des vidéos paysage, même méthode que Tech en 60 (actu-tech-ia-essai/scripts/photos.mjs) :
// 1. Gemini propose, pour chaque chapitre, une courte recherche de photo en anglais (concrète, sans marque, personne ni logo).
// 2. Une banque de photos libres donne une photo paysage, téléchargée dans public/images/<clé>/ :
//    Pixabay (PIXABAY_API_KEY), sinon Pexels (PEXELS_API_KEY), sinon Openverse (sans clé, domaine public seulement : CC0 et PDM).
// Jamais de photo de match ni de joueur : des ambiances (stade, tribunes, ballon, pelouse, supporters).
// Si quelque chose échoue : le chapitre garde la photo précédente (ou le décor animé habituel).
import fs from 'node:fs';
import path from 'node:path';

const PEXELS = process.env.PEXELS_API_KEY ?? '';
const PIXABAY = process.env.PIXABAY_API_KEY ?? '';
const GEMINI = process.env.GEMINI_API_KEY ?? '';
const AGENT = {'User-Agent': 'StudioVideos/1.0 (generateur de videos)'};
const MODELES = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash', 'gemini-flash-latest'];

// Recherche de secours par type de chapitre (sans Gemini)
const DEFAUT = {
  intro: 'football stadium night', prochaines: 'empty football stadium', agenda: 'stadium crowd', tops: 'golden trophy',
  histoire: 'football supporters', resultats: 'soccer ball grass', bref: 'football pitch', classement: 'stadium seats',
  chiffres: 'stadium floodlights', buteurs: 'soccer goal net', fin: 'fireworks night sky',
};

const recherches = async (chapitres) => {
  const defauts = chapitres.map((c) => DEFAUT[c.type] ?? 'football stadium');
  if (!GEMINI) return defauts;
  const textes = chapitres.map((c) => `${c.titre} : ${String(c.voix ?? '').slice(0, 220)}`);
  const prompt = `Vidéo de football. Pour chacun des ${textes.length} chapitres ci-dessous, donne UNE recherche de photo d'AMBIANCE en anglais (2 à 4 mots), concrète et visuelle : stade, tribunes, supporters de dos, ballon, pelouse, filets, projecteurs, trophée, ville du club… JAMAIS de nom de joueur, de club, de marque ni de logo, jamais une action de match. Réponds seulement par un tableau JSON de ${textes.length} chaînes, dans le même ordre.\n\n${textes.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;
  for (const modele of MODELES) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(60000), headers: {'x-goog-api-key': GEMINI, 'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{text: prompt}]}], generationConfig: {responseMimeType: 'application/json', maxOutputTokens: 4096}}),
      });
      if (!r.ok) continue;
      const liste = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '[]');
      if (Array.isArray(liste) && liste.length >= textes.length) return liste.slice(0, textes.length).map((x, i) => String(x || defauts[i]));
    } catch { /* modèle suivant */ }
  }
  return defauts;
};

// Renvoie une liste de photos {id, url, auteur, banque}
const chercher = async (requete) => {
  const q = encodeURIComponent(requete);
  if (PIXABAY) {
    const r = await fetch(`https://pixabay.com/api/?key=${PIXABAY}&q=${q}&image_type=photo&orientation=horizontal&safesearch=true&per_page=20`, {signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pixabay ${r.status}`);
    return ((await r.json()).hits ?? []).map((x) => ({id: `px${x.id}`, url: x.largeImageURL, auteur: x.user, banque: 'Pixabay'}));
  }
  if (PEXELS) {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${q}&orientation=landscape&per_page=15`, {headers: {Authorization: PEXELS}, signal: AbortSignal.timeout(30000)});
    if (!r.ok) throw new Error(`Pexels ${r.status}`);
    return ((await r.json()).photos ?? []).map((x) => ({id: `pe${x.id}`, url: x.src.large2x ?? x.src.large, auteur: x.photographer, banque: 'Pexels'}));
  }
  const r = await fetch(`https://api.openverse.org/v1/images/?q=${q}&license=cc0,pdm&category=photograph&aspect_ratio=wide&mature=false&page_size=20`, {headers: AGENT, signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw new Error(`Openverse ${r.status}`);
  return ((await r.json()).results ?? []).filter((x) => x.url && (x.width ?? 0) >= 1000)
    .map((x) => ({id: `ov${x.id}`, url: x.url, auteur: x.creator || 'auteur inconnu', banque: `Openverse ${x.license}`}));
};

const hasard = (graine) => { let h = 2166136261; for (const c of String(graine)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// Renvoie {fonds: [chemin pour staticFile | null], credits: [« auteur (banque) »]}
export const imagesDeFond = async (chapitres, dossierPublic, cle) => {
  const dossier = path.join(dossierPublic, 'images', cle);
  fs.rmSync(dossier, {recursive: true, force: true});
  fs.mkdirSync(dossier, {recursive: true});
  const req = await recherches(chapitres);
  const prises = new Set(), credits = new Set(), fonds = [];
  const graine = hasard(cle);
  for (let i = 0; i < chapitres.length; i++) {
    try {
      let photos = await chercher(req[i]);
      if (!photos.length) photos = await chercher(DEFAUT[chapitres[i].type] ?? 'football stadium');
      if (!photos.filter((p) => !prises.has(p.id)).length) photos = await chercher(['football stadium', 'soccer ball', 'stadium lights', 'football field'][i % 4]);
      const libres = photos.filter((p) => !prises.has(p.id));
      const choix = libres[(graine + i) % Math.max(1, Math.min(6, libres.length))] ?? photos[0];
      if (!choix) throw new Error('aucune photo');
      prises.add(choix.id);
      const img = await fetch(choix.url, {headers: AGENT, signal: AbortSignal.timeout(60000)});
      if (!img.ok) throw new Error(`téléchargement ${img.status}`);
      const nom = `${String(i + 1).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(dossier, nom), Buffer.from(await img.arrayBuffer()));
      fonds.push(`images/${cle}/${nom}`);
      credits.add(`${choix.auteur} (${choix.banque})`);
      console.log(`  📷 ${i + 1}. « ${req[i]} » → ${choix.auteur} (${choix.banque})`);
    } catch (e) {
      console.warn(`  ⚠ photo ${i + 1} (« ${req[i]} ») : ${e.message}`);
      fonds.push(fonds.at(-1) ?? null);
    }
  }
  return {fonds, credits: [...credits]};
};
