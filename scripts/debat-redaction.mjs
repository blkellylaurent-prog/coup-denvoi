// Écrit « Le débat » du jour avec Gemini, à partir des données ESPN (data/hebdo-<date>.json, fait par hebdo-donnees.mjs).
// Usage : node scripts/debat-redaction.mjs AAAA-MM-JJ   →  data/debat-AAAA-MM-JJ.json
// Sujet selon le jour : lundi et mardi le gros résultat du week-end, mercredi et jeudi la course au titre, vendredi à dimanche la grosse affiche.
// Contrôles : 6 à 8 répliques alternées, longueur, chiffres présents dans les données, aucun mot de paris, sujet réel.
import fs from 'node:fs';
import path from 'node:path';
import {blocCommentaires} from './avis.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const date = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const sortie = path.join(racine, 'data', `debat-${date}.json`);
const donnees = JSON.parse(fs.readFileSync(path.join(racine, 'data', `hebdo-${date}.json`), 'utf8'));
const CLE = process.env.GEMINI_API_KEY ?? '';
if (!CLE) { console.error('GEMINI_API_KEY manquante.'); process.exit(1); }

const jourSem = new Date(`${date}T12:00:00Z`).getUTCDay();
const type = [1, 2].includes(jourSem) ? 'resultat' : [3, 4].includes(jourSem) ? 'classement' : 'affiche';
const age = (d) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${d}T12:00:00Z`)) / 86400000);
const resultats = donnees.competitions.flatMap((c) => c.resultats).filter((m) => age(m.date) <= 3).sort((a, b) => b.importance - a.importance || age(a.date) - age(b.date)).slice(0, 6);
const affiches = donnees.competitions.flatMap((c) => c.affiches).filter((a) => age(a.date) <= 0 && age(a.date) >= -6).sort((a, b) => b.importance - a.importance).slice(0, 6);
const classements = donnees.competitions.filter((c) => c.classement?.length).slice(0, 5).map((c) => ({competition: c.nom ?? c.code, top: c.classement.slice(0, 5).map(({rang, equipe, points, joues, victoires, nuls, defaites}) => ({rang, equipe, points, joues, victoires, nuls, defaites}))}));
const compact = (m) => ({competition: m.competition, jour: m.jour, date: m.date, domicile: m.domicile, exterieur: m.exterieur, ...(m.scoreD != null ? {score: `${m.scoreD}-${m.scoreE}`, buteurs: (m.buts ?? []).map((b) => `${b.joueur} ${b.minute}`)} : {heureGMT: m.heureGMT})});
const DONNEES = {resultats: resultats.map(compact), affiches: affiches.map(compact), classements};

// Anciens débats : ne pas reprendre le même sujet
const anciens = fs.readdirSync(path.join(racine, 'data')).filter((f) => /^debat-\d{4}-\d{2}-\d{2}\.json$/.test(f) && f !== path.basename(sortie)).sort().slice(-4)
  .map((f) => { try { const s = JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')).sujet; return `${s.dom} - ${s.ext}`; } catch { return null; } }).filter(Boolean);

const SUJET = {
  resultat: "le plus gros RÉSULTAT des derniers jours (liste « resultats », de préférence le premier) : ce que ce score change pour la suite",
  classement: "la COURSE AU TITRE d'un championnat (liste « classements ») : le leader va-t-il tenir ? Le sujet affiché est le dernier match du leader ou de son poursuivant (dans « resultats ») ou leur prochain match (dans « affiches »)",
  affiche: "la plus grosse AFFICHE des prochains jours (liste « affiches ») : qui va gagner, ce qui est en jeu au classement",
}[type];

const SCHEMA = {type: 'object', properties: {
  titre: {type: 'string'}, question: {type: 'string'},
  sujet: {type: 'object', properties: {domicile: {type: 'string'}, exterieur: {type: 'string'}}, required: ['domicile', 'exterieur']},
  repliques: {type: 'array', items: {type: 'object', properties: {qui: {type: 'string', enum: ['A', 'B']}, texte: {type: 'string'}, emotion: {type: 'string', enum: ['neutre', 'joie', 'surprise', 'sceptique', 'rire', 'pensif']}, reaction: {type: 'string', enum: ['neutre', 'joie', 'surprise', 'sceptique', 'rire', 'pensif']}}, required: ['qui', 'texte', 'emotion', 'reaction']}},
}, required: ['titre', 'question', 'sujet', 'repliques']};

const consigne = `Tu écris « Le débat », un Short YouTube de 40 à 50 secondes pour la chaîne de foot « Coup d'Envoi » (public d'Afrique de l'Ouest et de France).
Deux personnages dessinés débattent sur un plateau :
- A = Kodjo, fan passionné, enthousiaste, un peu de mauvaise foi drôle, défend le club qui a l'avantage ou qu'il aime.
- B = Léa, l'analyste, calme, taquine, s'appuie sur les chiffres et contredit Kodjo.
SUJET DU JOUR : ${SUJET}.${anciens.length ? ` Sujets déjà faits récemment, à éviter : ${anciens.join(', ')}.` : ''}
RÈGLES :
- 6 à 8 répliques qui alternent, Kodjo commence. 100 à 130 mots au total. Phrases courtes, langage parlé, vivant, une pointe d'humour.
- Tous les faits et chiffres viennent UNIQUEMENT des DONNÉES ci-dessous. Écris les chiffres en chiffres (48 points, 5-0). N'invente aucun fait, aucune blessure, aucune déclaration.
- Heures en GMT. Jamais d'argent, de paris, de cotes ni de pronostic chiffré d'argent. Jamais de tiret cadratin. Ne parle pas d'IA.
- La dernière réplique conclut avec humour sans trancher : c'est au public de répondre.
- « question » : la question posée au public pour les commentaires (8 mots maximum, ex. « Le Real peut-il rattraper le Barça ? »).
- « titre » : titre YouTube accrocheur (60 caractères maximum) qui se termine par « | Le débat ».
- « sujet » : le match affiché à l'écran, noms d'équipes EXACTEMENT comme dans les données.
- emotion = expression de celui qui parle ; reaction = expression de l'autre pendant qu'il écoute (varie-les).${blocCommentaires()}

DONNÉES (JSON) :
${JSON.stringify(DONNEES)}`;

const MOTS_INTERDITS = /\b(parier|parie|pariez|paris sportifs?|pari|paris en ligne|bookmakers?|cotes?|mises?|IA|intelligence artificielle)\b/;
const texteDonnees = JSON.stringify(DONNEES);
const verifier = (r) => {
  const pb = [];
  const rep = r.repliques ?? [];
  if (rep.length < 6 || rep.length > 8) pb.push(`${rep.length} répliques`);
  if (rep[0]?.qui !== 'A' || rep.some((x, i) => i && x.qui === rep[i - 1].qui)) pb.push('les répliques n’alternent pas');
  const mots = rep.map((x) => x.texte).join(' ').split(/\s+/).length;
  if (mots < 85 || mots > 150) pb.push(`${mots} mots`);
  for (const x of rep) {
    if (MOTS_INTERDITS.test(x.texte)) pb.push(`mot interdit : ${x.texte}`);
    for (const n of x.texte.match(/\d+/g) ?? []) if (!texteDonnees.includes(n) && !['1', '2', '3'].includes(n)) pb.push(`chiffre absent des données : ${n}`);
  }
  const tous = [...resultats, ...affiches];
  if (!tous.some((m) => m.domicile === r.sujet?.domicile && m.exterieur === r.sujet?.exterieur)) pb.push(`sujet introuvable : ${r.sujet?.domicile} - ${r.sujet?.exterieur}`);
  return pb;
};

const MODELES = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];
let ok = null;
for (let essai = 0; essai < 8 && !ok; essai++) {
  const modele = MODELES[essai % MODELES.length];
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(120000), headers: {'x-goog-api-key': CLE, 'Content-Type': 'application/json'},
      body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {temperature: 0.8, maxOutputTokens: 8192, responseMimeType: 'application/json', responseJsonSchema: SCHEMA}}),
    });
    if (!r.ok) throw new Error(`${modele} ${r.status}`);
    const res = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '{}');
    const pb = verifier(res);
    if (pb.length) { console.warn(`⚠ ${modele} : ${pb.join(' ; ')}`); continue; }
    ok = res;
  } catch (e) { console.warn(`⚠ ${e.message}`); await new Promise((s) => setTimeout(s, 4000 + essai * 2000)); }
}
if (!ok) { console.error('Débat impossible à écrire correctement.'); process.exit(1); }

const sansTiret = (t) => t.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ');
const m = [...resultats, ...affiches].find((x) => x.domicile === ok.sujet.domicile && x.exterieur === ok.sujet.exterieur);
const estScore = m.scoreD != null;
const script = {
  date, titre: sansTiret(ok.titre).slice(0, 100), question: sansTiret(ok.question), statut: 'a_valider', type,
  sujet: {haut: `${m.competition} · ${estScore ? m.jour : `${m.jour} ${Number(m.date.slice(8))}`}`, dom: m.domicile, ext: m.exterieur, codeD: m.codeD, codeE: m.codeE, couleurD: m.couleurD, couleurE: m.couleurE, bas: estScore ? `${m.scoreD} - ${m.scoreE}` : m.heureGMT},
  personnages: {A: {nom: 'Kodjo', role: 'le passionné'}, B: {nom: 'Léa', role: "l'analyste"}},
  sources: ['ESPN'],
  repliques: ok.repliques.map((x) => ({qui: x.qui, texte: sansTiret(x.texte), emotion: x.emotion, reaction: x.reaction})),
};
fs.writeFileSync(sortie, JSON.stringify(script, null, 2) + '\n');
console.log(`✔ ${script.titre}\n${script.repliques.map((x) => `  ${x.qui === 'A' ? 'Kodjo' : 'Léa'} (${x.emotion}) : ${x.texte}`).join('\n')}`);
