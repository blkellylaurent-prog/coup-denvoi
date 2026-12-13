// « Le grand tour de la semaine » (Liga + Premier League) : écrit la voix off de 12 chapitres avec Gemini,
// à partir des données ESPN (hebdo-donnees.mjs) et des titres de presse (selection.mjs).
// Usage : GEMINI_API_KEY=… node scripts/hebdo-redaction.mjs AAAA-MM-JJ → data/hebdo-script-AAAA-MM-JJ.json
// Respecte marque/charte-monetisation.md : chiffres uniquement issus des données, sources citées, pas de paris, pas de répétition.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const fin = (process.argv[2] ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
const cle = process.env.GEMINI_API_KEY;
if (!cle) { console.error('GEMINI_API_KEY manquante.'); process.exit(2); }
const donnees = JSON.parse(fs.readFileSync(path.join(racine, 'data', `hebdo-${fin}.json`), 'utf8'));
const fCand = path.join(racine, 'data', `candidats-${fin}.json`);
const candidats = fs.existsSync(fCand) ? JSON.parse(fs.readFileSync(fCand, 'utf8')) : [];
const L = donnees.competitions.find((c) => c.code === 'esp.1'), P = donnees.competitions.find((c) => c.code === 'eng.1');
const sortie = path.join(racine, 'data', `hebdo-script-${fin}.json`);

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (iso) => { const d = new Date(`${iso}T12:00:00Z`); return `${d.getUTCDate() === 1 ? '1er' : d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`; };

// ---------- Données calculées (jamais par l'IA) ----------
const buteursSemaine = () => {
  const n = new Map();
  for (const c of donnees.competitions) for (const r of c.resultats) for (const b of r.buts) if (!b.csc) { const k = `${b.joueur}|${b.equipe}|${c.nom}`; n.set(k, (n.get(k) ?? 0) + 1); }
  return [...n.entries()].map(([k, buts]) => { const [joueur, equipe, competition] = k.split('|'); return {joueur, equipe, competition, buts}; }).sort((a, b) => b.buts - a.buts).slice(0, 6);
};
const chiffresDe = (c) => {
  const gros = [...c.resultats].sort((a, b) => Math.abs(b.scoreD - b.scoreE) - Math.abs(a.scoreD - a.scoreE))[0];
  const attaque = [...c.classement].sort((a, b) => b.pour - a.pour)[0], defense = [...c.classement].sort((a, b) => a.contre - b.contre)[0];
  const butsSemaine = c.resultats.reduce((s, r) => s + r.scoreD + r.scoreE, 0);
  return {competition: c.nom, butsSemaine, matchs: c.resultats.length, plusGrosScore: gros ? {match: `${gros.domicile} ${gros.scoreD}-${gros.scoreE} ${gros.exterieur}`, ecart: Math.abs(gros.scoreD - gros.scoreE)} : null,
    meilleureAttaque: {equipe: attaque.equipe, buts: attaque.pour}, meilleureDefense: {equipe: defense.equipe, buts: defense.contre}};
};
const records = (c) => { const att = [...c.classement].sort((a, b) => b.pour - a.pour)[0], def = [...c.classement].sort((a, b) => a.contre - b.contre)[0];
  return {meilleureAttaque: {equipe: att.equipe, buts: att.pour}, meilleureDefense: {equipe: def.equipe, buts: def.contre}}; };
const classementResume = (c) => ({haut: c.classement.slice(0, 8), bas: c.classement.slice(-3), ecartLeaderSecond: c.classement[0].points - c.classement[1].points, records: records(c)});
const texteCand = (mots) => candidats.filter((x) => !mots || mots.test(`${x.source} ${x.titre} ${x.resume}`)).slice(0, 25).map((x) => `- ${x.source} | ${x.titre} | ${x.resume}`).join('\n');

// ---------- Chapitres ----------
const CHAPITRES = [
  {id: 'intro', type: 'intro', mots: 85, consigne: "Ouverture de l'émission : salue, annonce le tour de la semaine en Liga puis en Premier League, donne envie en citant UNE chose marquante des données (score, leader…). Termine par une phrase qui lance le premier chapitre.", don: () => ({periode: `du ${dateFr(donnees.debut)} au ${dateFr(donnees.fin)}`, leaderLiga: L.classement[0], leaderPL: P.classement[0], butsLiga: chiffresDe(L).butsSemaine, butsPL: chiffresDe(P).butsSemaine})},
  {id: 'liga-resultats', type: 'resultats', comp: 'esp.1', mots: 190, consigne: 'Raconte les résultats de la Liga de la semaine : commence par le plus marquant (écart, buteurs, minutes), puis les autres en les regroupant par thème (festival de buts, nuls, surprises). Cite des buteurs des données.', don: () => ({resultats: L.resultats})},
  {id: 'liga-classement', type: 'classement', comp: 'esp.1', mots: 150, consigne: 'Analyse le classement de la Liga : le duel du haut (écart en points, buts marqués et encaissés), le groupe qui suit, puis la zone rouge. Explique ce que les chiffres disent des dynamiques.', don: () => classementResume(L)},
  {id: 'liga-histoire', type: 'histoire', comp: 'esp.1', mots: 170, consigne: "Choisis UNE histoire de la Liga dans les TEXTES (Real Madrid, FC Barcelone ou autre grand sujet), reformule-la avec tes mots (traduis de l'espagnol), cite la source dans la phrase (« selon Marca », « d'après AS »…), puis relie-la aux chiffres du classement. Les puces de l'écran sont 3 faits courts.", don: () => ({classement: classementResume(L).haut.slice(0, 3)}), textes: /marca|as \(liga|mundo|liga|real madrid|barça|barcelona/i},
  {id: 'pl-resultats', type: 'resultats', comp: 'eng.1', mots: 190, consigne: 'Raconte les résultats de la Premier League de la semaine : le plus marquant d\'abord, puis les autres regroupés par thème. Cite des buteurs des données.', don: () => ({resultats: P.resultats})},
  {id: 'pl-classement', type: 'classement', comp: 'eng.1', mots: 150, consigne: 'Analyse le classement de la Premier League : la course en tête (écart en points, buts), le milieu de tableau, la zone rouge.', don: () => classementResume(P)},
  {id: 'pl-histoire', type: 'histoire', comp: 'eng.1', mots: 170, consigne: "Choisis UNE histoire de la Premier League dans les TEXTES (BBC Sport ou autre), reformule-la avec tes mots, cite la source dans la phrase, puis relie-la aux chiffres du classement. Les puces de l'écran sont 3 faits courts.", don: () => ({classement: classementResume(P).haut.slice(0, 3)}), textes: /bbc|premier league|arsenal|manchester|liverpool|chelsea|tottenham|newcastle/i},
  {id: 'chiffres', type: 'chiffres', mots: 120, consigne: 'Présente les chiffres de la semaine : plus gros écart, meilleure attaque, meilleure défense dans chaque championnat. Compare les deux championnats.', don: () => ({liga: chiffresDe(L), premierLeague: chiffresDe(P)})},
  {id: 'buteurs', type: 'buteurs', mots: 100, consigne: 'Présente les meilleurs buteurs de la semaine dans les deux championnats (nombre de buts de la semaine uniquement).', don: () => ({buteurs: buteursSemaine()})},
  {id: 'liga-agenda', type: 'agenda', comp: 'esp.1', mots: 90, consigne: "Présente les affiches de la Liga de la semaine suivante. Heures en GMT (« à 20h GMT »). Mets en avant les 2 ou 3 matchs les plus attendus selon le classement.", don: () => ({affiches: L.affiches, haut: classementResume(L).haut.slice(0, 5)})},
  {id: 'pl-agenda', type: 'agenda', comp: 'eng.1', mots: 90, consigne: "Présente les affiches de la Premier League de la semaine suivante. Heures en GMT. Mets en avant les 2 ou 3 matchs les plus attendus selon le classement.", don: () => ({affiches: P.affiches, haut: classementResume(P).haut.slice(0, 5)})},
  {id: 'fin', type: 'fin', mots: 80, consigne: "Conclusion : résume en une phrase les deux grands enseignements de la semaine (leaders, surprise), invite à s'abonner à Coup d'Envoi pour le prochain grand tour, souhaite une bonne semaine de foot.", don: () => ({leaderLiga: L.classement[0].equipe, leaderPL: P.classement[0].equipe})},
];

// La voix lit environ 3 mots par seconde : 9 à 10 minutes demandent ~1 800 mots (Gemini écrit un peu moins que la cible)
CHAPITRES.forEach((c) => { c.mots = Math.round(c.mots * 1.22); });

// ---------- Mémoire : ne pas répéter une semaine sur l'autre ----------
const mots = (t) => new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 4));
const anciens = fs.readdirSync(path.join(racine, 'data')).filter((f) => /^hebdo-script-\d{4}-\d{2}-\d{2}\.json$/.test(f) && f !== `hebdo-script-${fin}.json`)
  .flatMap((f) => { try { return JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')).chapitres.filter((c) => c.type === 'histoire').map((c) => mots(c.voix)); } catch { return []; } });
const repete = (voix) => { const a = mots(voix); return anciens.some((b) => { const m = Math.min(a.size, b.size); return m >= 8 && [...a].filter((w) => b.has(w)).length / m > 0.5; }); };

// ---------- Gemini ----------
const MODELES = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
const SCHEMA = {type: 'object', properties: {voix: {type: 'string'}, titre: {type: 'string'}, puces: {type: 'array', items: {type: 'string'}}}, required: ['voix', 'titre', 'puces']};
const REGLES = `Tu es la voix de « Coup d'Envoi », une chaîne de football en français. Tu écris UN chapitre d'une vidéo de 10 minutes.
RÈGLES STRICTES :
- Texte ORAL fait pour être lu à voix haute : phrases courtes (25 mots maximum), ton posé, passionné mais neutre et respectueux. Pas d'émojis, pas de listes, pas de markdown, pas de parenthèses.
- Utilise UNIQUEMENT les faits des DONNÉES (et des TEXTES pour les chapitres d'histoire). N'invente aucun chiffre, aucun score, aucun joueur, aucune date. Tout nombre que tu écris doit figurer dans les données.
- Pas de paris, de cotes, de bookmakers, de pronostic chiffré. Pas de rumeur sur la vie privée, pas d'insulte, pas de politique.
- Ne dis « meilleure attaque », « meilleure défense » ou « leader » que si les DONNÉES l'indiquent explicitement (champ records, rang 1). Ne compare jamais deux équipes sans les deux chiffres dans les données.
- Explique le « pourquoi » (écarts, dynamique, séries) à partir des chiffres : c'est une analyse, pas une lecture de tableau.
- Ne recopie jamais une phrase d'un article : reformule avec tes mots et cite la source (« selon … »).
- Écris les nombres en chiffres, les heures en « heure GMT ». Les noms de clubs comme dans les données.
- Les puces : 2 à 4 faits très courts (60 caractères maximum chacun) affichés à l'écran, tous issus des données. Le titre : 40 caractères maximum, sans point.
- Réponds en JSON : {"voix": "...", "titre": "...", "puces": ["..."]}.`;

const appeler = async (modele, consigne) => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': cle},
    body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {temperature: 0.5, maxOutputTokens: 4096, responseMimeType: 'application/json', responseJsonSchema: SCHEMA}}),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${modele} ${r.status} : ${j.error?.message?.slice(0, 120) ?? ''}`);
  return JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
};
const MOTS_INTERDITS = /\b(pari|paris|parier|cote|cotes|bookmaker|mise|pronostic)\b/i;
const verifier = (ch, rep, ctx, essai) => {
  const pb = [];
  const n = rep.voix.trim().split(/\s+/).length;
  const bas = essai < 6 ? 0.8 : 0.65;
  if (n < ch.mots * bas) pb.push(`trop court (${n} mots, cible ${ch.mots})`);
  if (n > ch.mots * 1.4) pb.push(`trop long (${n} mots, cible ${ch.mots})`);
  if (MOTS_INTERDITS.test(rep.voix)) pb.push('mot interdit (paris/cotes)');
  const nombres = (rep.voix.match(/\d+/g) ?? []).filter((x) => Number(x) > 10);
  const inconnus = nombres.filter((x) => !new RegExp(`(^|[^0-9])${x}([^0-9]|$)`).test(ctx));
  if (inconnus.length) pb.push(`nombres absents des données : ${[...new Set(inconnus)].join(', ')}`);
  if (ch.type === 'histoire') {
    if (!/\b(selon|d'après|d’après|rapporte|source)\b/i.test(rep.voix)) pb.push('source non citée dans la voix');
    if (repete(rep.voix)) pb.push('sujet déjà traité une semaine précédente');
  }
  if (!rep.puces?.length && ['histoire', 'classement', 'chiffres', 'resultats'].includes(ch.type)) rep.puces = [];
  return pb;
};

const resultat = [];
for (const ch of CHAPITRES) {
  const d = ch.don();
  const donneesTexte = JSON.stringify(d);
  const textes = ch.textes ? texteCand(ch.textes) : '';
  const ctx = `${donneesTexte}\n${textes}`;
  const precedent = resultat.at(-1) ? `\nCHAPITRE PRÉCÉDENT (pour l'enchaînement, ne le répète pas) : ${resultat.at(-1).voix.slice(-220)}` : '';
  const consigne = `${REGLES}\n\nCHAPITRE : ${ch.id} — ${ch.consigne}\nLONGUEUR : environ ${ch.mots} mots de voix.${precedent}\n\nDONNÉES (JSON) :\n${donneesTexte}${textes ? `\n\nTEXTES (source | titre | résumé) :\n${textes}` : ''}`;
  let rep = null, derniere = null;
  for (let essai = 0; essai < 10 && !rep; essai++) {
    const modele = MODELES[essai % MODELES.length];
    try {
      const r = await appeler(modele, consigne);
      const pb = verifier(ch, r, ctx, essai);
      if (pb.length) { console.warn(`⚠ ${ch.id} (${modele}) : ${pb.join(' ; ')}`); derniere = r; continue; }
      rep = r;
    } catch (e) { console.warn(`⚠ ${ch.id} : ${e.message}`); await new Promise((r) => setTimeout(r, 5000 + essai * 2000)); }
  }
  if (!rep) { console.error(`Chapitre « ${ch.id} » impossible à écrire correctement.`); if (derniere) fs.writeFileSync(sortie.replace('.json', '-refuse.json'), JSON.stringify(derniere, null, 2)); process.exit(1); }
  const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nomCourt = (src) => src.replace(/\s*\(.*\)/, '').trim();
  const citees = [...new Set(candidats.map((x) => x.source))].filter((src) => new RegExp(`(?<![\\p{L}\\d])${echapper(nomCourt(src))}(?![\\p{L}\\d])`, 'u').test(rep.voix));
  const source = ch.type === 'histoire' ? ([...new Set(citees.map(nomCourt))].join(', ') || 'Presse') : 'ESPN';
  resultat.push({id: ch.id, type: ch.type, comp: ch.comp, titre: rep.titre.replace(/[.]$/, ''), puces: (rep.puces ?? []).slice(0, 4), voix: rep.voix.trim(), source, donnees: d});
  console.log(`✔ ${ch.id} : ${rep.voix.trim().split(/\s+/).length} mots`);
}
const mots_total = resultat.reduce((s, c) => s + c.voix.split(/\s+/).length, 0);
console.log(`Total : ${mots_total} mots (≈ ${(mots_total / 2.4 / 60).toFixed(1)} min de voix)`);
const hook = resultat[0].titre;
const script = {date: fin, edition: 'hebdo', statut: 'a_valider', debut: donnees.debut, fin: donnees.fin,
  titreYoutube: `${hook} | Le grand tour Liga et Premier League (${dateFr(fin)})`.slice(0, 100), chapitres: resultat,
  donneesBrutes: {liga: {resultats: L.resultats, classement: L.classement, affiches: L.affiches}, premierLeague: {resultats: P.resultats, classement: P.classement, affiches: P.affiches}}};
fs.writeFileSync(sortie, JSON.stringify(script, null, 2));
console.log(`→ ${sortie}`);
