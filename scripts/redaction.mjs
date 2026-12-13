// Écrit le script du jour avec Gemini (offre gratuite) à partir des titres récupérés.
// Usage : GEMINI_API_KEY=… node scripts/redaction.mjs [AAAA-MM-JJ]   → data/AAAA-MM-JJ.json (statut « a_valider »)
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const edition = id.slice(11) || 'matin'; // matin | midi | soir
const cle = process.env.GEMINI_API_KEY;
if (!cle) { console.error('GEMINI_API_KEY manquante (secret du dépôt).'); process.exit(2); }
const sortie = path.join(racine, 'data', `${id}.json`);
if (fs.existsSync(sortie) && JSON.parse(fs.readFileSync(sortie, 'utf8')).statut === 'valide' && !process.env.REFAIRE) { console.log('Script déjà validé : rien à faire.'); process.exit(0); }
const matchsFichier = path.join(racine, 'data', `matchs-${id}.json`);
let matchs = fs.existsSync(matchsFichier) ? JSON.parse(fs.readFileSync(matchsFichier, 'utf8')) : [];
const candidats = JSON.parse(fs.readFileSync(path.join(racine, 'data', `candidats-${id}.json`), 'utf8'));
// Mémoire : ce qui a déjà été dit dans les vidéos des 3 derniers jours (éditions plus anciennes que celle-ci).
// Une info passée ne revient que s'il y a du nouveau.
const ordreEd = (x) => x.slice(0, 10) + ({matin: 0, midi: 1, soir: 2}[x.slice(11)] ?? 0);
const dejaDit = [];
const dejaMatchs = new Set();
for (const f of fs.readdirSync(path.join(racine, 'data'))) {
  if (!/^\d{4}-\d{2}-\d{2}(-midi|-soir)?\.json$/.test(f)) continue;
  const autre = f.replace('.json', '');
  if (ordreEd(autre) >= ordreEd(id)) continue;
  if (new Date(`${date}T12:00:00Z`) - new Date(`${autre.slice(0, 10)}T12:00:00Z`) > 3 * 86400000) continue;
  let vieux; try { vieux = JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')); } catch { continue; }
  for (const sc of vieux.scenes ?? []) {
    if (['info', 'chiffre', 'affiche'].includes(sc.type) && sc.voix) dejaDit.push(sc.voix);
    if (sc.type === 'affiche') dejaMatchs.add(`${sc.domicile}|${sc.exterieur}|${sc.quand === 'Terminé' ? 'resultat' : 'affiche'}`);
  }
}
matchs = matchs.filter((m) => !dejaMatchs.has(`${m.domicile}|${m.exterieur}|${m.genre}`));
const mots = (t) => new Set(t.toLowerCase().normalize('NFD').replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 3));
const motsVieux = dejaDit.map(mots);
const repete = (voix) => {
  if (/nouveau|mise à jour|officiel|désormais|confirm/i.test(voix)) return false;
  const a = mots(voix);
  return motsVieux.some((b) => { const m = Math.min(a.size, b.size); return m >= 4 && [...a].filter((w) => b.has(w)).length / m > 0.55; });
};
const jour = new Date(`${date}T12:00:00Z`).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'});
const jourSemaine = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 dimanche … 6 samedi
const angle = jourSemaine === 5 ? "C'est vendredi : la vidéo est l'AFFICHE DU WEEK-END (le gros match du week-end, avec jour et heure)."
  : jourSemaine === 6 || jourSemaine === 0 ? "C'est le week-end : parle des matchs du jour ou du lendemain et des résultats de la veille."
  : "Ouvre sur LE grand résultat ou l'info principale de la veille.";

const SCENE = {
  type: 'object',
  properties: {
    type: {type: 'string', enum: ['intro', 'affiche', 'chiffre', 'info', 'fin']},
    voix: {type: 'string'}, source: {type: 'string'}, etiquette: {type: 'string'}, badge: {type: 'string'},
    titre: {type: 'array', items: {type: 'string'}}, surligne: {type: 'integer'}, detail: {type: 'string'}, afrique: {type: 'boolean'},
    surtitre: {type: 'string'}, lignes: {type: 'array', items: {type: 'string'}},
    competition: {type: 'string'}, domicile: {type: 'string'}, exterieur: {type: 'string'}, codeD: {type: 'string'}, codeE: {type: 'string'},
    couleurD: {type: 'string'}, couleurE: {type: 'string'}, quand: {type: 'string'}, contexte: {type: 'string'},
    valeur: {type: 'number'}, texte: {type: 'string'}, scoreD: {type: 'integer'}, scoreE: {type: 'integer'},
  },
  required: ['type', 'voix'],
};
const SCHEMA = {type: 'object', properties: {titreYoutube: {type: 'string'}, scenes: {type: 'array', items: SCENE}}, required: ['titreYoutube', 'scenes']};

const STRUCTURES = {
  matin: `Durée visée : 45 à 55 secondes, 8 scènes. Structure (dans cet ordre) :
1. intro : surtitre (ex. « Ton foot du matin » ou « Ton foot du week-end »), lignes: ["Coup","d'envoi"], voix : salut + promesse (1 phrase).
2. affiche n°1 = LE GRAND RÉSULTAT : le plus gros match TERMINÉ de la liste MATCHS (grandes équipes, grande compétition, le plus récent en priorité). Recopie EXACTEMENT noms, codes, couleurs, scoreD, scoreE ; quand = « Terminé » ; etiquette « Le résultat » ; source = « ESPN ». La voix donne le score et ce qu'il signifie (qui gagne, où, avec combien de buts). Si aucun résultat dans la liste, prends l'info principale des textes en scène « info ».
3. affiche n°2 = LE GROS MATCH À VENIR : la plus grosse affiche À VENIR de la liste MATCHS ; quand = quandTexte tel quel (il contient déjà « GMT ») ; etiquette « Le gros match » ; source « ESPN » ; contexte court (la compétition suffit). Dans la voix, dis « heure GMT » (jamais « heure de Lomé »). Le vendredi et le week-end, ce match est la star de la vidéo.
4. chiffre : un chiffre marquant TIRÉ DES MATCHS OU DES TEXTES (ex. total de buts d'une soirée, écart de buts, nombre de sélections, victoires de suite) : valeur entière, texte court en minuscules (ex. « buts en un match »), detail court, etiquette « Le chiffre », source exacte. Pas un chiffre sans intérêt (pas un âge, pas un numéro de journée).
5. info Afrique : afrique=true, etiquette « Afrique », badge (compétition ou club), titre : 2 à 3 lignes courtes (max 14 caractères par ligne), surligne = numéro de la ligne à mettre en couleur, detail court. Préfère un joueur africain en Europe, les Éperviers du Togo, la CAN.
6. info 2 = UNE AUTRE GROSSE INFO FOOT des grands championnats (hors rumeur) : afrique=false, etiquette « À la une », même format.
7. info insolite ou fun : etiquette « L'insolite », même format.
8. fin : titre « À demain ! » (ou « Bon week-end ! » le vendredi), voix : appel à s'abonner.`,
  midi: `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION DE MIDI « Le gros match » : tout tourne autour de l'affiche à venir. Structure (dans cet ordre) :
1. intro : surtitre « Le gros match », lignes: ["Coup","d'envoi"], voix : salut + promesse (1 phrase).
2. affiche n°1 = LA PLUS GROSSE AFFICHE À VENIR de la liste MATCHS (grandes équipes, grande compétition, la plus proche dans le temps en priorité) : recopie EXACTEMENT noms, codes, couleurs ; quand = quandTexte tel quel (contient « GMT ») ; etiquette « Le gros match » ; source « ESPN » ; dans la voix dis « heure GMT » (jamais « heure de Lomé »).
3. info : l'enjeu de ce match (classement, forme, blessés, historique) UNIQUEMENT s'il figure dans les textes fournis ; sinon une info foot forte sur l'une des deux équipes. etiquette « L'enjeu ».
4. affiche n°2 = LA DEUXIÈME AFFICHE À VENIR de la liste (autre match) : mêmes règles, etiquette « À suivre ».
5. chiffre : un chiffre marquant TIRÉ DES MATCHS OU DES TEXTES (valeur entière, texte court en minuscules, detail court, etiquette « Le chiffre », source exacte).
6. info Afrique ou grosse info foot du moment : etiquette « Afrique » (afrique=true) si les textes parlent d'un joueur africain ou du Togo, sinon « À la une ».
7. fin : titre « À ce soir ! » ; voix : appel à s'abonner.`,
  soir: `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION DU SOIR « Les résultats » : le bilan de la journée. Structure (dans cet ordre) :
1. intro : surtitre « Les résultats », lignes: ["Coup","d'envoi"], voix : salut + promesse (1 phrase).
2. affiche n°1 = LE PLUS GROS RÉSULTAT TERMINÉ de la liste MATCHS (le plus récent et le plus important) : recopie EXACTEMENT noms, codes, couleurs, scoreD, scoreE ; quand = « Terminé » ; etiquette « Le résultat » ; source « ESPN ».
3. affiche n°2 = UN AUTRE GROS RÉSULTAT TERMINÉ (autre match, autre compétition si possible) : mêmes règles, etiquette « Le résultat ».
4. chiffre : un chiffre marquant TIRÉ DES RÉSULTATS OU DES TEXTES (total de buts, écart, série) : valeur entière, texte court en minuscules, detail court, etiquette « Le chiffre », source exacte.
5. info : la grosse info foot de la journée (hors rumeur) : etiquette « À la une ».
6. info Afrique ou insolite : etiquette « Afrique » (afrique=true) si possible, sinon « L'insolite ».
7. fin : titre « À demain ! » ; voix : appel à s'abonner.`,
};
const STRUCTURE = STRUCTURES[edition] ?? STRUCTURES.matin;
const SUFFIXE = {matin: jourSemaine === 5 || jourSemaine === 6 || jourSemaine === 0 ? 'Ton foot du week-end' : 'Ton foot du matin', midi: 'Le gros match', soir: 'Les résultats'}[edition] ?? 'Ton foot du matin';

// Pronostic ludique seulement de temps en temps : l'édition de midi du vendredi, samedi et dimanche
const FIN_PRONO = edition === 'midi' && [5, 6, 0].includes(jourSemaine);
const consigne = `Tu écris le script d'une vidéo verticale d'environ 45 secondes pour « Coup d'Envoi », une chaîne de foot en français pour un public d'Afrique de l'Ouest (Togo) et de France. Ton : énergique, simple, mots courts, comme un grand frère qui raconte le foot. Date : ${jour}. ${angle}

${STRUCTURE}

Règles STRICTES :
- Scène fin : ${FIN_PRONO ? "un appel à s'abonner puis UNE question de pronostic pour les commentaires, ludique et sans pari (ex. « Ton score pour ce match ? », « Qui gagne selon toi ? »). Aucun argent, aucune cote." : "un appel à s'abonner puis une QUESTION NEUTRE pour les commentaires (ex. « Quel match tu attends le plus ? », « Ton joueur du week-end ? »). PAS de pronostic cette fois."}
- Couvre TOUS les grands championnats, pas seulement la France : Liga (Real Madrid, FC Barcelone, Atlético), Premier League, Serie A, Bundesliga, Ligue des champions. Si la liste MATCHS contient un match du Real Madrid ou du Barça, il passe en priorité. Deux affiches ou résultats d'une même vidéo viennent de championnats DIFFÉRENTS si possible.
- Plusieurs textes sont en espagnol (Marca, AS, Mundo Deportivo) : traduis-les en français, cite la source telle quelle.
- Deux scènes d'une même vidéo ne parlent JAMAIS du même sujet.
- Chaque scène affiche, chiffre ET info a OBLIGATOIREMENT le champ « source » (« ESPN » pour un match de la liste MATCHS, sinon le nom exact d'une source des TEXTES). Respecte le nombre de scènes demandé.
- N'utilise QUE des faits présents dans les textes fournis. Jamais de score, d'heure, de nom ou de chiffre inventé. En cas de doute, saute l'info.
- Rumeurs de transfert : toujours au conditionnel (« serait », « selon ») et dis « selon la presse ». Jamais présentées comme certaines. Évite les rumeurs si possible.
- Chaque scène info/affiche/chiffre a « source » = EXACTEMENT un nom de source de la liste fournie (ex. « RMC Sport »).
- « voix » : 1 à 2 phrases courtes (max 200 caractères), nombres écrits en toutes lettres (« dix-sept heures quinze »), sigles lisibles (PSG, CAN), pas d'emoji, pas de paris sportifs.
- titreYoutube : accrocheur, max 90 caractères, termine par « | ${SUFFIXE} ».
- Pas de contenu sur les décès, drames ou accusations graves.
Réponds uniquement en JSON.

MATCHS (grands championnats, source ESPN ; heures en GMT) :
${matchs.length ? matchs.map((m) => `- ${m.genre} | ${m.competition} | ${m.quandTexte} | ${m.domicile} (${m.codeD}, ${m.couleurD}) ${m.scoreD != null ? `${m.scoreD}-${m.scoreE}` : 'contre'} ${m.exterieur} (${m.codeE}, ${m.couleurE})`).join(String.fromCharCode(10)) : '(aucun)'}

DÉJÀ TRAITÉ dans les vidéos précédentes (NE REPRENDS PAS ces sujets. Seule exception : un fait NOUVEAU présent dans les TEXTES — nouveau score, décision, officialisation, évolution de la situation. Dans ce cas la voix commence par « Du nouveau : » et ne dit QUE ce qui est nouveau) :
${dejaDit.length ? dejaDit.map((v) => `- ${v}`).join(String.fromCharCode(10)) : '(rien : première vidéo)'}

TEXTES (source | titre | résumé) :
${candidats.slice(0, 60).map((c) => `- ${c.source} | ${c.titre} | ${c.resume}`).join('\n')}`;

const MODELES = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
const appeler = async (modele) => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': cle},
    body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {temperature: 0.4, maxOutputTokens: 8192, responseMimeType: 'application/json', responseJsonSchema: SCHEMA}}),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${modele} ${r.status} : ${j.error?.message?.slice(0, 160) ?? ''}`);
  return JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
};

const SOURCES = new Set([...candidats.map((c) => c.source), 'ESPN']);
const norm = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Répare au lieu de rejeter : une source mal écrite est corrigée, une scène inutilisable est retirée.
const reparer = (s) => {
  const notes = [];
  const garde = [];
  (s.scenes ?? []).forEach((sc, i) => {
    const n = i + 1;
    // Champs obligatoires pour l'animation : valeurs par défaut, sinon la scène est retirée
    if (sc.type === 'intro') { sc.surtitre ||= 'Ton foot du jour'; if (!Array.isArray(sc.lignes) || !sc.lignes.length) sc.lignes = ['Coup', "d'envoi"]; }
    if (sc.type === 'affiche') {
      sc.etiquette ||= 'Le gros match'; sc.competition ||= 'Football';
      for (const [nom, code, coul] of [['domicile', 'codeD', 'couleurD'], ['exterieur', 'codeE', 'couleurE']]) {
        if (sc[nom]) { sc[code] ||= sc[nom].replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase(); sc[coul] ||= '#2a6f4a'; }
      }
    }
    if (sc.type === 'chiffre') {
      sc.etiquette ||= 'Le chiffre';
      if (!(typeof sc.valeur === 'number') || !sc.texte) { notes.push(`scène ${n} retirée (chiffre incomplet)`); return; }
    }
    if (sc.type === 'info') sc.etiquette ||= sc.afrique ? 'Afrique' : 'À la une';
    if (sc.type === 'fin' && !sc.titre) sc.titre = 'À bientôt !';
    if (['affiche', 'chiffre', 'info'].includes(sc.type) && !SOURCES.has(sc.source)) {
      const proche = [...SOURCES].find((x) => norm(x) === norm(sc.source) || (norm(sc.source).length >= 2 && (norm(x).startsWith(norm(sc.source)) || norm(sc.source).startsWith(norm(x)))));
      if (proche) sc.source = proche;
      else if (sc.type === 'affiche' && sc.domicile) sc.source = 'ESPN';
      else { notes.push(`scène ${n} retirée (source inconnue « ${sc.source} »)`); return; }
    }
    if (sc.type === 'info' && !(sc.titre?.length >= 1)) { notes.push(`scène ${n} retirée (titre manquant)`); return; }
    if (sc.type === 'affiche' && !(sc.domicile && sc.exterieur && sc.quand)) { notes.push(`scène ${n} retirée (affiche incomplète)`); return; }
    if (['info', 'chiffre', 'affiche'].includes(sc.type) && sc.voix && repete(sc.voix)) { notes.push(`scène ${n} retirée (sujet déjà traité)`); return; }
    if (sc.type !== 'intro' && sc.type !== 'fin' && (!sc.voix || sc.voix.length > 260)) { notes.push(`scène ${n} retirée (voix absente ou trop longue)`); return; }
    garde.push(sc);
  });
  const vus = [];
  s.scenes = garde.filter((sc, i) => {
    if (!['info', 'chiffre'].includes(sc.type) || !sc.voix) return true;
    const a = mots(sc.voix);
    const j = vus.findIndex((b) => { const m = Math.min(a.size, b.size); return m >= 4 && [...a].filter((w) => b.has(w)).length / m > 0.5; });
    if (j >= 0) { notes.push(`scène « ${sc.type} » retirée (répète une autre scène)`); return false; }
    vus.push(a); return true;
  });
  return notes;
};
const verifier = (s, minScenes) => {
  const pb = [];
  if (!s.scenes?.length || s.scenes[0].type !== 'intro' || s.scenes.at(-1).type !== 'fin') pb.push('début ou fin manquants');
  if ((s.scenes?.length ?? 0) < minScenes) pb.push(`trop court (${s.scenes?.length ?? 0} scènes, il en faut ${minScenes})`);
  if (s.scenes?.some((x) => x.type === 'fin' && !x.titre)) s.scenes.find((x) => x.type === 'fin').titre = 'À bientôt !';
  return pb;
};

let script, derniere;
for (let essai = 0; essai < 14 && !script; essai++) {
  const modele = MODELES[essai % MODELES.length];
  try {
    const s = await appeler(modele);
    const notes = reparer(s);
    const pb = verifier(s, essai < 6 ? 6 : 5);
    if (notes.length) console.log(`  réparé (${modele}) : ${notes.join(' ; ')}`);
    if (pb.length) { console.warn(`⚠ ${modele} : ${pb.join(' ; ')}`); derniere = s; continue; }
    script = s; console.log(`✔ Script écrit par ${modele}`);
  } catch (e) { console.warn(`⚠ ${e.message}`); await new Promise((r) => setTimeout(r, 6000 + essai * 2000)); }
}
if (!script) { console.error('Impossible d\'obtenir un script correct.'); if (derniere) fs.writeFileSync(sortie.replace('.json', '-refuse.json'), JSON.stringify(derniere, null, 2)); process.exit(1); }
for (const sc of script.scenes) { // nettoyage : champs vides
  for (const k of Object.keys(sc)) if (sc[k] === '' || sc[k] == null) delete sc[k];
  if (sc.type === 'chiffre') sc.valeur = Math.round(sc.valeur);
  if (sc.type !== 'affiche') { delete sc.scoreD; delete sc.scoreE; }
  if (sc.type === 'affiche' && sc.quand !== 'Terminé') { delete sc.scoreD; delete sc.scoreE; }
  if (sc.type === 'fin' && Array.isArray(sc.titre)) sc.titre = sc.titre.join(' ');
  if (sc.type === 'info' && typeof sc.titre === 'string') sc.titre = sc.titre.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean);
  if (sc.type === 'info' && sc.surligne != null && !(sc.surligne >= 0 && sc.surligne < sc.titre.length)) delete sc.surligne;
}
const sources = [...new Set(script.scenes.map((s) => s.source).filter(Boolean))];
fs.writeFileSync(sortie, JSON.stringify({date, edition, statut: 'a_valider', ...script, sourcesUtilisees: sources}, null, 2));
console.log(`→ ${sortie}`);
