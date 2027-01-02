// Écrit le script du jour avec Gemini (offre gratuite) à partir des titres récupérés.
// Usage : GEMINI_API_KEY=… node scripts/redaction.mjs [AAAA-MM-JJ]   → data/AAAA-MM-JJ.json (statut « a_valider »)
import fs from 'node:fs';
import path from 'node:path';

import {blocCommentaires} from './avis.mjs';
import {horsFoot} from './horsfoot.mjs';
import {contexte, choisirStyle, structureDuStyle} from './styles.mjs';
const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const edition = id.slice(11) || 'matin'; // matin | midi | soir
const TEST = process.env.REDACTION_TEST; // chemin d'un script à contrôler, sans appel à Gemini
const cle = process.env.GEMINI_API_KEY || (TEST ? 'test' : undefined);
if (!cle) { console.error('GEMINI_API_KEY manquante (secret du dépôt).'); process.exit(2); }
const sortie = path.join(racine, 'data', `${id}.json`);
if (fs.existsSync(sortie) && JSON.parse(fs.readFileSync(sortie, 'utf8')).statut === 'valide' && !process.env.REFAIRE) { console.log('Script déjà validé : rien à faire.'); process.exit(0); }
const matchsFichier = path.join(racine, 'data', `matchs-${id}.json`);
// Détails pour creuser : stade, classement, écart, forme sur 5 matchs (V/N/D), bilan victoires-nuls-défaites, buteurs
const ctxTexte = (nom, c) => c && Object.keys(c).length ? `${nom} : ${[c.rang ? `${c.rang}e avec ${c.points} points en ${c.joues} matchs` : null, c.ecart, c.forme ? `5 derniers matchs ${c.forme}` : null, c.bilan ? `bilan ${c.bilan} (V-N-D)` : null].filter(Boolean).join(', ')}` : null;
const detailsMatch = (m) => { const d = [m.stade ? `stade ${m.stade}` : null, ctxTexte(m.domicile, m.contexteD), ctxTexte(m.exterieur, m.contexteE), m.buteurs?.length ? `buteurs : ${m.buteurs.join(', ')}` : null, m.tour ? `info ESPN : ${m.tour}` : null, m.surprise ? `SURPRISE : ${m.surprise}` : null, m.decisifs?.length ? `joueurs décisifs : ${m.decisifs.join(', ')}` : null, m.rouges?.length ? `cartons rouges : ${m.rouges.join(' / ')}` : null, m.stats?.length ? `stats : ${m.stats.join(' / ')}` : null, m.spectateurs ? `${m.spectateurs} spectateurs` : null].filter(Boolean); return d.length ? String.fromCharCode(10) + '    ' + d.join(' ; ') : ''; };
let matchs = fs.existsSync(matchsFichier) ? JSON.parse(fs.readFileSync(matchsFichier, 'utf8')) : [];
// Vidéo à la demande (« le Barça de ce soir ») : tout le Short porte sur ce sujet, avec le dossier ESPN complet
const SUJET = process.env.SUJET ? JSON.parse(fs.readFileSync(path.join(racine, 'data', `sujet-${id}.json`), 'utf8')) : null;
const candidatsBruts = JSON.parse(fs.readFileSync(path.join(racine, 'data', `candidats-${id}.json`), 'utf8'));
// Futsal, autres sports, jeunes, réserves, féminines : écartés avant la rédaction (aussi pour les fichiers déjà récupérés)
const candidats = candidatsBruts.filter((c) => { const r = horsFoot(c); if (r) console.log(`  article écarté (${r}) : ${String(c.titre).slice(0, 70)}`); return !r; });
// Mémoire : ce qui a déjà été dit dans les vidéos des 3 derniers jours (éditions plus anciennes que celle-ci).
// Une info passée ne revient que s'il y a du nouveau.
const ordreEd = (x) => x.slice(0, 10) + ({matin: 0, midi: 1, soir: 2}[x.slice(11)] ?? (/^flash-(\d\d)/.test(x.slice(11)) ? (+x.slice(17, 19) < 9 ? 0.5 : +x.slice(17, 19) < 17 ? 1.5 : 2.5) : 0));
const dejaDit = [];
const dejaMatchs = new Set();
for (const f of fs.readdirSync(path.join(racine, 'data'))) {
  if (SUJET || !/^\d{4}-\d{2}-\d{2}(-midi|-soir|-flash-\d{4})?\.json$/.test(f)) continue;
  const autre = f.replace('.json', '');
  if (ordreEd(autre) >= ordreEd(id)) continue;
  if (new Date(`${date}T12:00:00Z`) - new Date(`${autre.slice(0, 10)}T12:00:00Z`) > 3 * 86400000) continue;
  let vieux; try { vieux = JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')); } catch { continue; }
  for (const sc of vieux.scenes ?? []) {
    if (['info', 'chiffre', 'affiche', 'trio'].includes(sc.type) && sc.voix) dejaDit.push(sc.voix);
    if (sc.type === 'affiche') dejaMatchs.add(`${sc.domicile}|${sc.exterieur}|${sc.quand === 'Terminé' ? 'resultat' : 'affiche'}`);
  }
}
// Option « soirée » de la vidéo à la demande : le club d'abord, puis les autres résultats du jour (environ 2 min)
const autresDuJour = SUJET && process.env.SOIREE === 'true' ? matchs.filter((m) => m.genre === 'resultat' && m.quand.slice(0, 10) === date && !SUJET.matchs.some((s) => s.domicile === m.domicile && s.exterieur === m.exterieur)) : [];
const SOIREE = autresDuJour.length > 0;
matchs = SUJET ? [...SUJET.matchs, ...autresDuJour] : matchs.filter((m) => !dejaMatchs.has(`${m.domicile}|${m.exterieur}|${m.genre}`));
const mots = (t) => new Set(t.toLowerCase().normalize('NFD').replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 3));
const motsVieux = dejaDit.map(mots);
const repete = (voix) => {
  if (/nouveau|mise à jour|officiel|désormais|confirm/i.test(voix)) return false;
  const a = mots(voix);
  return motsVieux.some((b) => { const m = Math.min(a.size, b.size); return m >= 4 && [...a].filter((w) => b.has(w)).length / m > 0.55; });
};
const jour = new Date(`${date}T12:00:00Z`).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'});
const jourSemaine = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 dimanche … 6 samedi
// ESPN a refusé nos requêtes, ou aucun match utile à cette édition (trêve) : la vidéo parle de l'actualité des TEXTES.
// Sans match, les formats « programme », « gros match » et « résultats » sont impossibles à écrire et tout était refusé.
const etatEspn = (() => { try { return JSON.parse(fs.readFileSync(path.join(racine, 'data', `espn-etat-${id}.json`), 'utf8')); } catch { return null; } })();
const ESPN_BLOQUE = !SUJET && !!etatEspn?.bloque;
const utiles = matchs.filter((m) => edition === 'soir' ? m.genre === 'resultat' && m.quand.slice(0, 10) === date : m.genre !== 'resultat' && (edition !== 'midi' || m.quand.slice(0, 10) === date));
const ACTU_SEULE = !SUJET && (ESPN_BLOQUE || !utiles.length);
if (ACTU_SEULE) matchs = [];
const angle = SUJET ? "" : ACTU_SEULE ? "PÉRIMÈTRE : L'ACTUALITÉ FOOT des TEXTES récents (mercato, blessures, retours, décisions, déclarations). Aucun programme de matchs." : edition === 'midi' ? `PÉRIMÈTRE STRICT : on ne parle QUE des matchs qui se jouent aujourd'hui (${jour}), ceux de la liste MATCHS. Aucun résultat d'hier ni match des jours suivants.`
  : edition === 'soir' ? `PÉRIMÈTRE STRICT : c'est le RÉCAP des matchs joués AUJOURD'HUI (${jour}), ceux de la liste MATCHS : scores, buteurs, passeurs, cartons rouges, joueurs décisifs, faits et records du jour. Aucun match d'hier ou d'avant, aucun match à venir. Si la liste MATCHS est vide, parle des grandes infos foot de la journée.`
  : `PÉRIMÈTRE : LE PROGRAMME, les matchs à venir (aujourd'hui d'abord, puis${jourSemaine === 5 ? ' le week-end' : ' les jours suivants'}) et les vraies nouveautés récentes. AUCUN résultat d'hier : il a déjà été raconté hier soir.`;

const numJour = Math.floor(new Date(`${date}T12:00:00Z`).getTime() / 86400000);
const numEd = {matin: 0, midi: 1, soir: 2}[edition] ?? 0;
const SCENE = {
  type: 'object',
  properties: {
    type: {type: 'string', enum: ['intro', 'affiche', 'chiffre', 'info', 'trio', 'question', 'fin', 'frise', 'duel', 'compo', 'classement', 'joueur']},
    voix: {type: 'string'}, source: {type: 'string'}, etiquette: {type: 'string'}, badge: {type: 'string'},
    titre: {type: 'array', items: {type: 'string'}}, surligne: {type: 'integer'}, detail: {type: 'string'}, afrique: {type: 'boolean'},
    surtitre: {type: 'string'}, lignes: {type: 'array', items: {type: 'string'}},
    competition: {type: 'string'}, domicile: {type: 'string'}, exterieur: {type: 'string'}, codeD: {type: 'string'}, codeE: {type: 'string'},
    couleurD: {type: 'string'}, couleurE: {type: 'string'}, quand: {type: 'string'}, contexte: {type: 'string'},
    elements: {type: 'array', items: {type: 'object', properties: {valeur: {type: 'number'}, texte: {type: 'string'}}, required: ['valeur', 'texte']}},
    question: {type: 'string'}, options: {type: 'array', items: {type: 'string'}},
    valeur: {type: 'number'}, texte: {type: 'string'}, scoreD: {type: 'integer'}, scoreE: {type: 'integer'},
    equipe: {type: 'string'}, nom: {type: 'string'}, club: {type: 'string'},
  },
  required: ['type', 'voix'],
};
const SCHEMA = {type: 'object', properties: {angle: {type: 'string'}, titreYoutube: {type: 'string'}, scenes: {type: 'array', items: SCENE}}, required: ['angle', 'titreYoutube', 'scenes']};

// Briques réutilisées dans les structures
const TITRE_INTRO = `lignes = LE TITRE CHOC en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré de l'ANGLE (ex. ["Barça","3-0","Jesus x2"], ["Lazio","seule","en tête"]). JAMAIS « Coup d'envoi » ; voix : L'ACCROCHE, qui doit saisir en DEUX SECONDES : une première phrase de 3 à 7 mots chargée d'émotion (colère, choc, joie, tension, mystère) qui donne envie de savoir la suite, SANS tout dire (ex. « Mourinho a tranché. Vinicius sur le banc. », « Personne n'avait vu ça venir. », « Mbappé, encore lui. »), puis au plus une phrase courte. Pas de « Salut ». La scène 2 REPREND ce sujet et le DÉVELOPPE (le score, le pourquoi, le contexte) SANS RÉPÉTER les mots de l'accroche : l'accroche pose la question, la scène 2 répond.`;
const AFF_VENIR = `recopie EXACTEMENT noms, codes, couleurs de la liste MATCHS ; quand = quandTexte tel quel (contient « GMT ») ; source « ESPN » ; la voix dit le JOUR, l'HEURE GMT et la COMPÉTITION`;
const AFF_FINI = `recopie EXACTEMENT noms, codes, couleurs, scoreD, scoreE de la liste MATCHS ; quand = « Terminé » ; source « ESPN »`;
const FIN = (titre) => `fin : titre « ${titre} » ; voix : UNE QUESTION DE DÉBAT sur LE sujet principal de la vidéo (celui de l'intro et du titre), qui NOMME le club, le joueur ou l'entraîneur concerné et où les gens ne seront PAS d'accord entre eux : un choix tranché, une décision discutable, une polémique du moment (ex. « Mourinho a-t-il raison de laisser Vinicius sur le banc ? », « Mbappé ou Raphinha, qui pèse le plus en Liga ? », « Dortmund doit-il changer d'entraîneur ? »). Au « tu », sans affirmation dedans, puis « Dis-le en commentaire. Abonne-toi pour ne rien rater. » (le code remplacera cette dernière phrase par une formule variée). JAMAIS de question vague ou générale (« Quel joueur brille le plus ? », « Ton avis ? »). JAMAIS de question dont la réponse est presque sûre, comme un cap ou un record « à portée » (« Ronaldo atteindra-t-il les 1000 buts ? » : tout le monde dira oui) : il faut que les avis se partagent vraiment.`;

const STRUCTURES = {
  // Le matin : LE PROGRAMME. Les résultats d'hier ont déjà été racontés la veille au soir : on n'y revient pas.
  matin: [
    ['programme', `Durée visée : 45 à 55 secondes, 8 scènes. ÉDITION DU MATIN « Le programme » : les matchs qui arrivent et les vraies nouveautés. AUCUN résultat d'hier (déjà raconté hier soir). Structure (dans cet ordre) :
1. intro : surtitre « Le programme », ${TITRE_INTRO} L'accroche porte sur LE GROS MATCH de la scène 2 (son enjeu, sa tension), pas sur une autre info.
2. affiche = LE GROS MATCH du jour (sinon le plus proche) : ${AFF_VENIR} ; etiquette « Le gros match ».
3. classement : equipe = une des deux équipes de ce match, competition = son championnat ; la voix explique ce qui se joue au classement (places, points, écart). etiquette « L'enjeu ». (Seulement si ce match est en championnat ; sinon une info sur l'enjeu tirée des TEXTES.)
4. affiche n°2 = un autre match important aujourd'hui ou demain, autre compétition si possible : ${AFF_VENIR} ; etiquette « À suivre ».
5. info : DU NOUVEAU, une vraie nouveauté récente des TEXTES (blessure, retour, officialisation, déclaration) qui n'est PAS dans DÉJÀ DIT. etiquette « Du nouveau ».
6. info Afrique : afrique=true, etiquette « Afrique », badge (compétition ou club). Préfère un joueur africain en Europe, les Éperviers du Togo, la CAN.
7. affiche n°3 = un troisième match à venir (autre championnat) : ${AFF_VENIR} ; etiquette « Ce week-end » ou « À suivre ».
8. ${FIN(jourSemaine === 5 ? 'Bon week-end !' : 'Bonne journée !')}`],
    ['agenda', `Durée visée : 45 à 55 secondes, 7 scènes. ÉDITION DU MATIN « L'agenda » : les matchs à venir, du plus proche au plus lointain. AUCUN résultat d'hier. Structure (dans cet ordre) :
1. intro : surtitre « L'agenda foot », ${TITRE_INTRO} L'accroche porte sur LE match de la scène 2 (son enjeu, sa tension), pas sur une autre info.
2. affiche = LE match le plus attendu du jour : ${AFF_VENIR} ; etiquette « Aujourd'hui ».
3. info : L'ENJEU de ce match (forme, absents, série) UNIQUEMENT avec les détails des MATCHS ou les TEXTES. etiquette « L'enjeu ».
4. trio : etiquette « Avant le match », EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des détails des MATCHS (points, rang, victoires sur les cinq derniers matchs) ; source « ESPN ».
5. affiche n°2 = un autre gros match à venir (autre championnat) : ${AFF_VENIR} ; etiquette « À suivre ».
6. info : DU NOUVEAU (blessure, retour, officialisation) des TEXTES récents, absent de DÉJÀ DIT, ou info Afrique (afrique=true). etiquette « Du nouveau » ou « Afrique ».
7. ${FIN(jourSemaine === 5 ? 'Bon week-end !' : 'Bonne journée !')}`],
  ],
  midi: [
    ['classique', `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION DE MIDI « Le gros match » : UNIQUEMENT les matchs d'aujourd'hui. Structure (dans cet ordre) :
1. intro : surtitre « Le gros match », ${TITRE_INTRO}.
2. affiche = LA PLUS GROSSE AFFICHE du jour : ${AFF_VENIR} ; etiquette « Le gros match ».
3. classement : equipe = une des deux équipes, competition = le championnat ; la voix dit ce qui se joue (places, points, écart). etiquette « Ce qui se joue ». (Si c'est une coupe : une info « L'enjeu » tirée des TEXTES à la place.)
4. info : L'ENJEU côté terrain (forme sur les cinq derniers matchs, absents, dernier résultat) UNIQUEMENT avec les détails des MATCHS ou les TEXTES. etiquette « L'enjeu ».
5. affiche n°2 = une autre affiche du jour (autre championnat si possible) : ${AFF_VENIR} ; etiquette « À suivre ».
6. info Afrique (afrique=true) si les TEXTES parlent d'un joueur africain ou du Togo, sinon une info « Du nouveau » sur un club qui joue aujourd'hui.
7. ${FIN('À ce soir !')}`],
    ['enjeu', `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION DE MIDI « Avant le coup d'envoi » : UNIQUEMENT les matchs d'aujourd'hui. Structure (dans cet ordre) :
1. intro : surtitre « Avant le coup d'envoi », ${TITRE_INTRO}.
2. affiche = LA PLUS GROSSE AFFICHE du jour : ${AFF_VENIR} ; etiquette « Le gros match ».
3. trio : etiquette « Avant le match », EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des détails des MATCHS sur ces deux équipes ; source « ESPN » ; la voix explique ce que ces chiffres annoncent.
4. info : L'ANALYSE : ce qui va décider du match, dit comme un consultant (voir ÉCRITURE HUMAINE). etiquette « La clé du match ».
5. affiche n°2 = une autre affiche du jour : ${AFF_VENIR} ; etiquette « À suivre ».
6. classement (si une des affiches est en championnat : equipe = une de ses équipes) sinon info « Du nouveau » des TEXTES. etiquette « Ce qui se joue ».
7. ${FIN('À ce soir !')}`],
  ],
  // Le soir : LE RÉCAP des matchs joués aujourd'hui, et seulement d'aujourd'hui
  soir: [
    ['classique', `Durée visée : 45 à 55 secondes, 8 scènes. ÉDITION DU SOIR « Les résultats » : UNIQUEMENT les matchs joués aujourd'hui. Structure (dans cet ordre) :
1. intro : surtitre « Les résultats », ${TITRE_INTRO}.
2. affiche n°1 = LE RÉSULTAT LE PLUS FORT du jour (une SURPRISE en priorité, sinon le plus grand club) : ${AFF_FINI} ; etiquette « La surprise » ou « Le résultat ».
3. frise : domicile et exterieur = ce même match ; la voix raconte les buts dans l'ordre (minute, buteur, passeur s'il est donné). etiquette « Le film du match ».
4. affiche n°2 = un autre grand résultat du jour (autre compétition si possible) : ${AFF_FINI} ; etiquette « Le résultat ».
5. duel : domicile et exterieur = un des deux matchs ; la voix dit ce que les stats racontent (qui a eu le ballon, qui a tiré). etiquette « Les stats ».
6. info : L'ANALYSE de la soirée, avec nuance (voir ÉCRITURE HUMAINE). etiquette « L'analyse ».
7. joueur : nom = LE joueur le plus décisif du jour (champ « joueurs décisifs »), club = son club. etiquette « Le détail qui tue ». La voix dit le petit fait que personne n'a vu (un passeur, un doublé, un arrêt).
8. ${FIN('À demain !')}`],
    ['bilan', `Durée visée : 45 à 55 secondes, 8 scènes. ÉDITION DU SOIR « Le bilan » : UNIQUEMENT les matchs joués aujourd'hui. Structure (dans cet ordre) :
1. intro : surtitre « Le bilan du jour », ${TITRE_INTRO}.
2. affiche n°1 = LE RÉSULTAT LE PLUS FORT du jour : ${AFF_FINI} ; etiquette « Le résultat ».
3. duel : domicile et exterieur = ce même match ; la voix dit ce que les stats racontent. etiquette « Les stats ».
4. affiche n°2 = un autre résultat du jour (autre compétition) : ${AFF_FINI} ; etiquette « Le résultat ».
5. frise : domicile et exterieur = ce match n°2 ; la voix raconte ses buts. etiquette « Le film du match ».
6. classement : si un des matchs est en championnat, equipe = l'équipe concernée ; la voix dit ce que ça change. etiquette « Ce que ça change ». Sinon une info « Ce que ça change » (qualification en coupe).
7. joueur : LE joueur décisif du jour. etiquette « Le détail qui tue ».
8. ${FIN('À demain !')}`],
  ],
};
// Soir riche : au moins deux grands clubs ou une surprise aujourd'hui → version longue (75 à 88 s), qui creuse
const REF = date === new Date().toISOString().slice(0, 10) ? Date.now() : Date.parse(date + 'T22:30:00Z');
const recents = matchs.filter((m) => m.genre === 'resultat' && REF - new Date(m.quand).getTime() < 24 * 3600e3 && (m.gros || m.surprise));
const SOIR_RICHE = !SUJET && edition === 'soir' && recents.length >= 2;
if (SOIR_RICHE) STRUCTURES.soir = [['soiree', `Durée visée : 75 à 88 secondes, 10 scènes, soit 1300 à 1500 caractères de voix AU TOTAL (jamais plus de 1500). ÉDITION DU SOIR LONGUE « La soirée foot » : UNIQUEMENT les matchs joués aujourd'hui${recents.some((m) => m.surprise) ? ', dont au moins une SURPRISE' : ''}. Structure (dans cet ordre) :
1. intro : surtitre « La soirée foot », ${TITRE_INTRO}. Une SURPRISE passe en premier.
2. affiche n°1 = LE RÉSULTAT LE PLUS FORT (SURPRISE en priorité) : ${AFF_FINI} ; etiquette « La surprise » ou « Le résultat » ; la voix dit le score, la compétition (et le tour) et pourquoi c'est fort.
3. frise : domicile et exterieur = ce même match ; la voix raconte les buts (minute, buteur, passeur). etiquette « Le film du match ».
4. affiche n°2 = un autre grand club qui a joué aujourd'hui : ${AFF_FINI} ; etiquette « Le résultat ».
5. duel : domicile et exterieur = ce match n°2 ; la voix lit les stats. etiquette « Les stats ».
6. info : L'ANALYSE des deux matchs, avec nuance (voir ÉCRITURE HUMAINE). etiquette « L'analyse ».
7. affiche n°3 = un troisième résultat d'un grand club ou une autre SURPRISE : ${AFF_FINI} ; etiquette « Le résultat ».
8. classement : equipe = une équipe d'un match de championnat du jour ; la voix dit ce que ça change. etiquette « Ce que ça change ». (Si aucun championnat : une info « Ce que ça change » sur la qualification.)
9. joueur : LE joueur le plus décisif de la soirée (champ « joueurs décisifs »). etiquette « Le détail qui tue ».
10. ${FIN('À demain !')}`]];
const fini = SUJET?.etat === 'fini';
// Vidéo à la demande : les articles qui parlent du club passent en premier (c'est là que sont les records et les détails)
const articlesClub = () => {
  const plat = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const SURNOMS = {Barcelona: ['barca', 'barcelone', 'barcelona'], 'Real Madrid': ['real madrid', 'madrid'], 'Paris Saint-Germain': ['psg', 'paris'], Marseille: ['om', 'marseille'], 'Bayern Munich': ['bayern'], Internazionale: ['inter'], 'Manchester City': ['city', 'manchester city'], 'Manchester United': ['manchester united', 'united']};
  const m = SUJET.matchs[0];
  const noms = [m.domicile, m.exterieur].flatMap((n) => [plat(n), ...(SURNOMS[n] ?? [])]);
  const joueurs = [...SUJET.dossier.matchAll(/^- ([^()]+?) \(/gm)].map((x) => plat(x[1]).split(' ').at(-1)).filter((w) => w.length > 3);
  const score = (c) => { const t = plat(`${c.titre} ${c.resume}`); return noms.filter((n) => new RegExp(`\\b${n}\\b`).test(t)).length * 3 + joueurs.filter((j) => t.includes(j)).length; };
  const tries = candidats.map((c) => ({c, n: score(c)})).sort((a, b) => b.n - a.n);
  return [...tries.filter((x) => x.n > 0).slice(0, 30), ...tries.filter((x) => x.n === 0).slice(0, 15)].map((x) => x.c);
};
const COMMUN_FLASH = `Les textes du DOSSIER sont en anglais : traduis en français. Noms de joueurs tels quels.
INTERDIT d'inventer : pas de tour de coupe, de qualification, de série, de record, de blessure ni de chiffre de saison (buts de la saison, victoires de suite) si ce n'est pas ÉCRIT dans le DOSSIER ou les ARTICLES. Relis chaque minute et chaque score.
Chaque scène info a un « titre » de 2 ou 3 lignes courtes (max 14 caractères par ligne) qui résume le fait, et « surligne ».`;
STRUCTURES.flash = [[fini ? 'flash-apres' : 'flash-avant', fini
  ? `Durée visée : 75 à 88 secondes, 11 scènes, soit 1300 à 1500 caractères de voix AU TOTAL (jamais plus de 1500). VIDÉO SPÉCIALE « ${SUJET?.sujet} », APRÈS LE MATCH : toute la vidéo porte sur ce match. Le DOSSIER (ESPN) est ta matière principale. Structure (dans cet ordre) :
1. intro : surtitre court sur le club (ex. « Spécial Barça »), ${TITRE_INTRO}.
2. affiche = LE MATCH PRINCIPAL : ${AFF_FINI} ; etiquette « Le match » ; la voix donne le score, la compétition et le stade.
3. frise : domicile et exterieur = ce match ; la voix raconte les buts dans l'ordre (minute, buteur, passeur), et un carton rouge s'il y en a. etiquette « Le film du match ».
4. info : LE TOURNANT, le moment qui a fait basculer le match (but, carton rouge, changement), avec sa minute, et pourquoi. etiquette « Le tournant ».
5. duel : domicile et exterieur = ce match ; la voix dit ce que les stats racontent. etiquette « Les stats ».
6. compo : equipe = le club du sujet ; la voix dit le système de jeu et ce qu'il a donné. etiquette « Le plan de jeu ».
7. classement : equipe = le club du sujet (si championnat) ; la voix dit ce que ça change. Si c'est une coupe : une info « La suite » sur la qualification, seulement si le DOSSIER ou un ARTICLE le dit. etiquette « Ce que ça change ».
8. joueur : nom = l'homme du match selon « JOUEURS DÉCISIFS », club = son club ; la voix dit ce qu'il a fait. Un record seulement s'il est écrit dans un ARTICLE (avec sa source). etiquette « L'homme du match ».
9. info : L'ANALYSE, avec nuance (voir ÉCRITURE HUMAINE). etiquette « L'analyse ».
10. affiche = LE PROCHAIN MATCH DU CLUB (s'il est dans le DOSSIER) : ${AFF_VENIR} ; etiquette « Prochain rendez-vous ».
11. ${FIN('À très vite !')}
${COMMUN_FLASH}`
  : `Durée visée : 70 à 85 secondes, 10 scènes, soit 1200 à 1450 caractères de voix AU TOTAL. VIDÉO SPÉCIALE « ${SUJET?.sujet} », AVANT LE MATCH : toute la vidéo porte sur ce match à venir. Il n'a PAS encore eu lieu : aucun « homme du match », aucun résultat. Le DOSSIER (ESPN) est ta matière principale. Structure (dans cet ordre) :
1. intro : surtitre court sur le club (ex. « Spécial Barça »), ${TITRE_INTRO}.
2. affiche = LE MATCH À VENIR : ${AFF_VENIR} ; etiquette « Le match » ; la voix dit aussi le stade.
3. info : LA FORME, les derniers résultats des deux équipes tirés du DOSSIER (« DERNIERS RÉSULTATS »), avec les scores. etiquette « La forme ».
4. classement : equipe = le club du sujet (si championnat) ; la voix dit ce qui se joue. etiquette « Ce qui se joue ».
5. info : L'ADVERSAIRE, ce que le DOSSIER dit de lui (place, forme, derniers scores). etiquette « L'adversaire ».
6. info : LE GROUPE, un absent ou un retour UNIQUEMENT si un ARTICLE le dit (avec sa source) ; sinon le dernier match du club raconté avec son score. etiquette « Le groupe ».
7. joueur : nom = un joueur à suivre, cité dans un ARTICLE ou dans le DOSSIER, club = son club ; la voix dit pourquoi, SANS chiffre de saison inventé. etiquette « L'homme à suivre ».
8. info : LA CLÉ DU MATCH, ce qui va décider, dit comme un consultant, avec nuance et humilité (personne ne connaît le score). etiquette « La clé du match ».
9. question : question courte au « tu » sans affirmation (ex. « Barça ou Real Sociedad ? »), options = 2 ou 3 réponses courtes ; aucun pari, et pas de réponse évidente. etiquette « Ton avis ».
10. ${FIN('À ce soir !')}
${COMMUN_FLASH}`]];
// Vidéos à la demande après le match : quatre plans, tirés au sort à chaque vidéo, pour ne pas toujours ouvrir sur le score.
if (fini) {
  const B = {
    affiche: `affiche = LE MATCH PRINCIPAL : ${AFF_FINI} ; etiquette « Le match » ; la voix donne le score, la compétition et le stade.`,
    frise: `frise : domicile et exterieur = ce match ; la voix raconte les buts dans l'ordre (minute, buteur, passeur), et un carton rouge s'il y en a. etiquette « Le film du match ».`,
    tournant: `info : LE TOURNANT, le moment qui a fait basculer le match (but, carton rouge, changement), avec sa minute, et pourquoi. etiquette « Le tournant ».`,
    duel: `duel : domicile et exterieur = ce match ; la voix dit ce que les stats racontent. etiquette « Les stats ».`,
    compo: `compo : equipe = le club du sujet ; la voix dit le système de jeu et ce qu'il a donné. etiquette « Le plan de jeu ».`,
    classement: `classement : equipe = le club du sujet (si championnat) ; la voix dit ce que ça change. Si c'est une coupe : une info « La suite » sur la qualification, seulement si le DOSSIER ou un ARTICLE le dit. etiquette « Ce que ça change ».`,
    joueur: `joueur : nom = l'homme du match selon « JOUEURS DÉCISIFS », club = son club ; la voix dit ce qu'il a fait. Un record seulement s'il est écrit dans un ARTICLE (avec sa source). etiquette « L'homme du match ».`,
    analyse: `info : L'ANALYSE, avec nuance (voir ÉCRITURE HUMAINE). etiquette « L'analyse ».`,
    prochain: `affiche = LE PROCHAIN MATCH DU CLUB (s'il est dans le DOSSIER) : ${AFF_VENIR} ; etiquette « Prochain rendez-vous ».`,
  };
  const plan = (nomPlan, ouverture, ordre) => [nomPlan, `Durée visée : 75 à 88 secondes, 11 scènes, soit 1300 à 1500 caractères de voix AU TOTAL (jamais plus de 1500). VIDÉO SPÉCIALE « ${SUJET?.sujet} », APRÈS LE MATCH : toute la vidéo porte sur ce match. Le DOSSIER (ESPN) est ta matière principale.${ouverture} Structure (dans cet ordre) :
1. intro : surtitre court sur le club (ex. « Spécial Barça »), ${TITRE_INTRO}.
${ordre.map((k, i) => `${i + 2}. ${B[k]}`).join(String.fromCharCode(10))}
${ordre.length + 2}. ${FIN('À très vite !')}
${COMMUN_FLASH}`];
  STRUCTURES.flash = [
    plan('flash-apres', '', ['affiche', 'frise', 'tournant', 'duel', 'compo', 'classement', 'joueur', 'analyse', 'prochain']),
    plan('flash-heros', " PLAN « LE HÉROS » : la vidéo s'ouvre sur l'homme du match ; la voix de la scène joueur commence par ce qu'il a fait de plus fort, sans donner le score, puis la scène affiche donne le score.", ['joueur', 'affiche', 'frise', 'tournant', 'duel', 'compo', 'classement', 'analyse', 'prochain']),
    plan('flash-tournant', " PLAN « LE TOURNANT » : la vidéo s'ouvre sur le moment qui a fait basculer le match, raconté comme une scène (minute, geste, joueur) ; le score complet vient juste après, dans la scène affiche.", ['tournant', 'affiche', 'frise', 'joueur', 'duel', 'compo', 'classement', 'analyse', 'prochain']),
    plan('flash-classement', " PLAN « LE CLASSEMENT » : la vidéo s'ouvre sur ce que ce résultat change au classement (place, écart de points, tirés du DOSSIER) ; le score vient juste après, dans la scène affiche. Si c'est une coupe, ouvre plutôt sur la qualification, seulement si le DOSSIER ou un ARTICLE la donne.", ['classement', 'affiche', 'frise', 'tournant', 'duel', 'compo', 'joueur', 'analyse', 'prochain']),
  ];
}
if (SOIREE && fini) STRUCTURES.flash = [['flash-soiree', `Durée visée : 115 à 125 secondes (deux minutes), 15 scènes, soit 2000 à 2200 caractères de voix AU TOTAL (jamais plus de 2200). VIDÉO SPÉCIALE « ${SUJET?.sujet} » PUIS LES AUTRES RÉSULTATS DU JOUR. La première moitié porte sur le match du club (le DOSSIER ESPN est ta matière principale), la seconde sur les AUTRES matchs joués aujourd'hui (liste MATCHS). Structure (dans cet ordre) :
1. intro : surtitre court sur le club (ex. « Spécial City »), ${TITRE_INTRO}.
2. affiche = LE MATCH DU CLUB : ${AFF_FINI} ; etiquette « Le match » ; la voix donne le score, la compétition et le stade.
3. frise : domicile et exterieur = ce match ; la voix raconte les buts dans l'ordre (minute, buteur, passeur), et un carton rouge s'il y en a. etiquette « Le film du match ».
4. info : LE TOURNANT, le moment qui a fait basculer le match, avec sa minute, et pourquoi. etiquette « Le tournant ».
5. duel : domicile et exterieur = ce match ; la voix dit ce que les stats racontent. etiquette « Les stats ».
6. joueur : nom = l'homme du match selon « JOUEURS DÉCISIFS », club = son club ; la voix dit ce qu'il a fait. etiquette « L'homme du match ».
7. classement : equipe = le club du sujet (si championnat) ; la voix dit ce que ça change. etiquette « Ce que ça change ».
8. info : L'ANALYSE, avec nuance (voir ÉCRITURE HUMAINE). etiquette « L'analyse ».
9. affiche = l'autre résultat le plus fort du jour (une SURPRISE ou un grand club en priorité) : ${AFF_FINI} ; etiquette « Le résultat » ou « La surprise » ; la voix commence par une transition vivante vers le reste de la journée.
10. frise : domicile et exterieur = ce match ; la voix raconte ses buts. etiquette « Le film du match ».
11. affiche = un troisième résultat du jour : ${AFF_FINI} ; etiquette « Le résultat ».
12. duel : domicile et exterieur = ce match ; la voix lit les stats. etiquette « Les stats ».
13. affiche = un quatrième résultat du jour : ${AFF_FINI} ; etiquette « Le résultat ».
14. info : les AUTRES scores du jour en une phrase rapide (les matchs de la liste MATCHS pas encore cités, avec le score, noms d'équipes recopiés EXACTEMENT de la liste MATCHS) ; source « ESPN ». etiquette « Les autres scores ».
15. ${FIN('À très vite !')}
${COMMUN_FLASH}`]];
const liste = SUJET ? STRUCTURES.flash : STRUCTURES[edition] ?? STRUCTURES.matin;
// vidéo à la demande : le plan dépend de l'heure de la demande (id « …-flash-HHMM »), pour changer d'une vidéo à l'autre
const tirage = SUJET ? [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) : numJour + numEd;
let [format, STRUCTURE] = liste[tirage % liste.length];
if (ACTU_SEULE) {
  console.warn(ESPN_BLOQUE ? '⚠ ESPN indisponible : vidéo d\'actualité, sans données de matchs' : 'Aucun match utile à cette édition : vidéo d\'actualité');
  format = 'actualite';
  STRUCTURE = `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION « L'actu foot » : tu n'as PAS de liste de matchs : aucune scène « affiche », « frise », « duel », « compo », « classement », « joueur ». Tu ne dis JAMAIS qu'il n'y a pas de match, pas de programme ou pas de résultat ; tu ne cites AUCUN score, AUCUNE heure de match, AUCUNE place au classement (jamais « leader », « premier », « troisième »), AUCUN écart de points. Uniquement l'actualité des TEXTES récents. Structure (dans cet ordre) :
1. intro : surtitre « L'actu foot », ${TITRE_INTRO}
2. info : LA nouvelle la plus forte des TEXTES, celle du titre et de l'accroche, avec son POURQUOI ; source = la source EXACTE du texte qui contient ce fait. etiquette « L'info du jour ».
3. chiffre : un chiffre écrit dans ce même texte ou un autre texte (valeur entière, texte court), source = ce texte. etiquette « Le chiffre ».
4. info : une deuxième nouveauté, d'un autre club. etiquette « Du nouveau ».
5. question : un sondage sur le sujet de l'info du jour (question courte, 2 options) où les avis se partagent vraiment, jamais une réponse évidente (pas « atteindra-t-il les 1000 buts ? »). etiquette « Ton avis ».
6. info Afrique : afrique=true, etiquette « Afrique », badge.
7. ${FIN(edition === 'soir' ? 'À demain !' : edition === 'midi' ? 'À ce soir !' : jourSemaine === 5 ? 'Bon week-end !' : 'Bonne journée !')}`;
}
// Les 30 styles (scripts/styles.mjs) : chaque Short a son style de bout en bout (accroche, ordre des scènes, titre, fin),
// choisi parmi ceux que les données permettent, sans reprendre un style des 7 derniers jours ni la même accroche,
// la même famille de titre ou la même fin que la vidéo d'avant. La vidéo à la demande et la soirée longue gardent leurs plans.
let STYLE = null;
if (!SUJET && !SOIR_RICHE) {
  const recents = [];
  for (const f of fs.readdirSync(path.join(racine, 'data'))) {
    if (!/^\d{4}-\d{2}-\d{2}(-midi|-soir)?\.json$/.test(f)) continue;
    const autre = f.replace('.json', '');
    if (ordreEd(autre) >= ordreEd(id) || new Date(`${date}T12:00:00Z`) - new Date(`${autre.slice(0, 10)}T12:00:00Z`) > 7 * 86400000) continue;
    try { const v = JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')); recents.push({ordre: ordreEd(autre), format: v.format, debut: v.style?.debut, titre: v.style?.titre, fin: v.style?.fin}); } catch {}
  }
  recents.sort((a, b) => (a.ordre < b.ordre ? 1 : -1));
  STYLE = choisirStyle({ctx: contexte({edition, matchs, candidats, date, actuSeule: ACTU_SEULE}), id, recents});
  if (STYLE) {
    const finTitre = edition === 'soir' ? 'À demain !' : edition === 'midi' ? 'À ce soir !' : jourSemaine === 5 ? 'Bon week-end !' : 'Bonne journée !';
    const texte = structureDuStyle(STYLE, {AFF_FINI, AFF_VENIR, TITRE_INTRO, FIN: FIN(finTitre)});
    // l'actualité seule garde ses interdits (pas de match, pas de score, pas de classement)
    STRUCTURE = ACTU_SEULE ? `${STRUCTURE.split('Structure (dans cet ordre)')[0].replace(/^Durée visée[^.]*\.\s*/, '')}${String.fromCharCode(10)}${texte}` : texte;
    format = STYLE.id;
  }
}
const THEME = ['stade', 'nuit', 'braise', 'tribune', 'aube'][(numJour * 2 + numEd * 3) % 5];
const OUVERTURES = ["pose une question qui accroche", "part du chiffre le plus fort", "commence par « Alors… » comme si tu parlais à un ami", "part directement du fait qui fait le plus de bruit", "commence par le nom du club au cœur de l'ANGLE"];
const OUVERTURE = OUVERTURES[(numJour * 5 + numEd * 2) % OUVERTURES.length];
console.log(`Format du jour : ${format} · thème : ${THEME}`);
const SUFFIXE = SUJET ? "Coup d'Envoi" : ACTU_SEULE ? "L'actu foot" : {matin: 'Le programme', midi: 'Le gros match', soir: 'Les résultats'}[edition] ?? 'Coup d\'Envoi';

// Ce que la chaîne a déjà dit, avec sa date : sert à ne pas se répéter ET à faire un rappel (« Mardi, on se demandait… »)
const memoire = dejaDit.slice(-40).map((v) => `- ${v}`).join(String.fromCharCode(10));
const textes = (SUJET ? articlesClub() : (edition === 'soir' ? candidats.filter((c) => c.date >= `${date}T06:00`) : edition === 'matin' ? candidats.filter((c) => c.date >= new Date(Date.parse(`${date}T06:00:00Z`) - 16 * 3600e3).toISOString()) : candidats)).slice(0, 60);
const DONNEES = `MATCHS (source ESPN ; heures en GMT) :
${matchs.length ? matchs.map((m) => `- ${m.genre} | ${m.competition} | ${m.quandTexte} | ${m.domicile} (${m.codeD}, ${m.couleurD}) ${m.scoreD != null ? `${m.scoreD}-${m.scoreE}` : 'contre'} ${m.exterieur} (${m.codeE}, ${m.couleurE})${detailsMatch(m)}`).join(String.fromCharCode(10)) : '(aucun)'}

${SUJET ? `DOSSIER ESPN (sujet demandé : « ${SUJET.sujet} ») :${String.fromCharCode(10)}${SUJET.dossier}${String.fromCharCode(10)}${String.fromCharCode(10)}` : ''}${SUJET ? 'ARTICLES SUR LE CLUB, puis autres TEXTES' : 'TEXTES'} (source | date | titre | résumé) :
${(textes.length ? textes : candidats.slice(0, 40)).map((c) => `- ${c.source} | ${String(c.date ?? '').slice(0, 10)} | ${c.titre} | ${c.resume}`).join('\n')}`;

const consigne = `Tu écris le script d'une vidéo verticale pour « Coup d'Envoi », une chaîne de foot en français pour un public d'Afrique de l'Ouest (Togo) et de France. Tu écris comme un vrai chroniqueur foot qui parle à un pote : simple, vivant, précis. Date : ${jour}. ${angle}${blocCommentaires()}

D'ABORD, choisis l'ANGLE (champ « angle », non lu à voix haute) : UNE idée forte que toute la vidéo défend, tirée des données (ex. « Le Real passe, mais il a encore souffert face à une équipe de troisième division »). L'intro pose cet angle, l'analyse le développe, chaque scène le sert.

${STRUCTURE}

ÉCRITURE HUMAINE (c'est ce qui fait la valeur de la chaîne) :
- Intro : la voix ${STYLE ? 'suit la MANIÈRE DE COMMENCER du style' : OUVERTURE}.
- DU CONCRET, PAS DES ADJECTIFS : un chiffre ou un fait du match plutôt qu'un qualificatif. Pas « l'Athletic a été impressionnant » mais « vingt-six tirs, quinze cadrés : le gardien de Grenade a passé la soirée à plonger ».
- LA NUANCE : dans l'analyse, un point fort ET une limite (« Le Real passe, mais vingt-six tirs pour trois buts, c'est léger »). Jamais de louange vide.
- L'ANALYSE se dit comme un consultant à la télé qui affirme ce qu'il voit, sans formule d'opinion (jamais « pour moi », « selon moi », « à mon avis », « je pense », « je trouve », « je retiens »).
- L'ORAL : phrases courtes ; au plus deux relances parlées dans la vidéo (« Et là… », « Attention… », « Le problème, c'est que… »). Toujours « tu », JAMAIS « vous » ni « abonnez-vous ».
- LE POURQUOI, TOUJOURS : une décision, une sanction, une mise à l'écart, un départ, une blessure, une colère, une polémique s'annonce AVEC SA CAUSE tirée des TEXTES (« Vinicius écarté par Mourinho, après son geste de colère à sa sortie samedi »). Le spectateur doit comprendre ce qui s'est passé, pas seulement le titre. Si les TEXTES ne donnent pas la raison, ne prends pas ce sujet.
- QUI EST-CE : la PREMIÈRE fois qu'un joueur, un entraîneur ou un dirigeant est nommé, dis en quelques mots qui il est, d'après les TEXTES ou les DONNÉES (son poste, son club actuel ou passé, sa sélection, ce qui l'a fait connaître) : « Quincy Promes, l'ancien ailier de l'Ajax et des Pays-Bas » ; « Ibrahim Maza, le jeune milieu du Bayer Leverkusen ». Seulement les grands noms que tout le monde connaît (Mbappé, Messi, Mourinho) s'en passent. N'invente rien : si les TEXTES ne disent pas qui il est, donne au moins son club.
- PAS DE REMPLISSAGE : chaque scène apporte un fait précis. Jamais de phrase creuse (« attention aux surprises qui s'annoncent passionnantes »).
- L'HUMILITÉ : sur l'avenir, pas de certitude (« c'est toute la question », « réponse samedi »).
- LA MÉMOIRE : si un fait nouveau répond à quelque chose de DÉJÀ DIT, tu peux faire UN rappel (« Mardi, on se demandait si la Juve allait réagir. Réponse : non. »).
- MOTS INTERDITS (clichés de texte automatique) : « démonstration », « machine », « inarrêtable », « impressionnant », « en beauté », « véritable », « confirme sa puissance », « une victoire qui… », trois adjectifs à la suite.

JUSTESSE (règle absolue) :
- CHAQUE fait, nom, score, minute et chiffre vient des MATCHS, du DOSSIER ou des TEXTES. Rien d'autre. Pas de chiffre de saison, de série, de record, de blessure ou de qualification qui n'y est pas écrit. En cas de doute, n'en parle pas.
- La question de fin et les questions ne contiennent AUCUNE affirmation (pas « le Barça va-t-il finir l'année sans encaisser de but ? »).
- Dans les 5 derniers matchs (V/N/D), compte seulement les victoires ou les défaites (« quatre victoires sur les cinq derniers matchs ») : ne parle pas d'ordre ni de série.
- CHRONIQUE D'OPINION : un texte qui juge ou se moque (surtout Mundo Deportivo, Marca, AS, journaux proches d'un club) n'est PAS un fait. Tu peux dire « selon Mundo Deportivo, … » au conditionnel, jamais reprendre le jugement à ton compte. Aucun jugement sur l'état mental ou le caractère d'une personne.
- Rumeur de transfert : au conditionnel, « selon la presse ». Évite-les si possible.
- Un match marqué SURPRISE : explique pourquoi c'est une surprise, avec les chiffres fournis.

TYPES DE SCÈNES (les écrans « frise », « duel », « compo », « classement », « joueur » sont dessinés à partir des données ESPN : donne seulement les champs indiqués, recopiés EXACTEMENT de la liste MATCHS) :
- frise : domicile, exterieur (un match TERMINÉ), etiquette.
- duel : domicile, exterieur (un match TERMINÉ), etiquette.
- compo : equipe (nom exact), etiquette.
- classement : equipe (nom exact, une équipe de championnat), competition, etiquette.
- joueur : nom (exact), club (nom exact), etiquette.
- info : etiquette, badge (facultatif), titre (2 ou 3 lignes courtes, max 14 caractères), surligne, detail court.
- Deux scènes qui se suivent n'ont JAMAIS le même type.

Règles de forme :
- Chaque scène affiche, chiffre, info, trio a le champ « source » : « ESPN » pour les données de match, sinon le nom EXACT d'une source des TEXTES. Les scènes frise, duel, compo, classement, joueur : source « ESPN ».
- Respecte le nombre de scènes demandé. Deux scènes ne parlent jamais du même sujet.
- « voix » : 1 à 2 phrases courtes (max 200 caractères), nombres en toutes lettres (« dix-sept heures quinze »), sigles lisibles (PSG, CAN), pas d'emoji, aucun pari ni cote.
- titreYoutube : UN TITRE QUI DONNE ENVIE DE CLIQUER, max 90 caractères, termine par « | ${SUFFIXE} ».
  · SEO : il COMMENCE par le nom d'un GRAND club présent dans la vidéo (Barça, Real, PSG, Bayern, Liverpool, City, Arsenal, Chelsea, United, Inter, Milan, Juve, Atlético, Dortmund, OM, Naples…), puis le nom du joueur ou de l'entraîneur star s'il y en a un : ce sont les mots que les gens tapent.
  · CURIOSITÉ : il promet un fait fort et laisse UN élément à découvrir dans la vidéo (le pourquoi, le comment, le détail), avec de l'émotion. Exemples : « Real : pourquoi Mourinho a sorti Vinicius du onze », « Barça : Raphinha a tué le match en cinq minutes », « Dortmund : la soirée où tout s'est écroulé à Leipzig », « PSG : le détail qui inquiète avant Monaco ».
  · VRAI : la vidéo répond EXACTEMENT à ce que le titre promet (YouTube sanctionne les titres trompeurs). Aucun fait absent des données, aucun pari.
  · Un seul mot en MAJUSCULES au plus. Pas de « choc », « incroyable », « festival », « hallucinant » sans fait, pas de question vague (« Qui va gagner ? »).
- Pas de contenu sur les décès, drames ou accusations graves. JAMAIS de tiret cadratin (« — » ou « – »).
- Textes en espagnol (Marca, AS, Mundo Deportivo) : traduis, cite la source telle quelle.
${edition !== 'matin' && !SUJET ? '- PÉRIMÈTRE : respecte STRICTEMENT le périmètre de l’édition donné plus haut.' + String.fromCharCode(10) : ''}Réponds uniquement en JSON.

${DONNEES}

DÉJÀ DIT dans les vidéos précédentes (NE LE REPRENDS PAS ; seule exception : un fait NOUVEAU des TEXTES, annoncé par « Du nouveau : ») :
${memoire || '(rien : première vidéo)'}`;


// Le bon modèle d'abord : s'il est saturé, on attend et on réessaie avant de passer au modèle léger (dernier secours)
const MODELES = ['gemini-3.5-flash', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];
const appeler = async (modele, texte = consigne, schema = SCHEMA, temperature = 0.5) => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': cle},
    body: JSON.stringify({contents: [{parts: [{text: texte}]}], generationConfig: {temperature, maxOutputTokens: 16384, responseMimeType: 'application/json', responseJsonSchema: schema}}),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${modele} ${r.status} : ${j.error?.message?.slice(0, 160) ?? ''}`);
  return JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
};

const tousMatchs = matchs;
const SOURCES = new Set([...candidats.map((c) => c.source), 'ESPN']);
const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const memeEquipe = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)))); };
const trouverMatch = (d, e) => tousMatchs.find((m) => (memeEquipe(m.domicile, d) && (!e || memeEquipe(m.exterieur, e))) || (memeEquipe(m.exterieur, d) && (!e || memeEquipe(m.domicile, e))) || (memeEquipe(m.domicile, e) && memeEquipe(m.exterieur, d)));
// Les écrans dessinés à partir des données (frise, duel, compo, classement, joueur) : le code les remplit, le modèle ne fait que choisir
const remplirDonnees = (sc) => {
  if (sc.type === 'frise' || sc.type === 'duel') {
    const m = trouverMatch(sc.domicile, sc.exterieur);
    if (!m || m.genre !== 'resultat') return 'match introuvable ou pas terminé';
    Object.assign(sc, {domicile: m.domicile, exterieur: m.exterieur, codeD: m.codeD, codeE: m.codeE, couleurD: m.couleurD ?? '#2a6f4a', couleurE: m.couleurE ?? '#8a1f2b', scoreD: m.scoreD, scoreE: m.scoreE, competition: m.competition, source: 'ESPN'});
    if (sc.type === 'frise') {
      if (!m.evenements?.length) return 'pas de détail des buts';
      sc.evenements = m.evenements.slice(0, 10);
    } else {
      const st = m.statsNum ?? {};
      sc.lignes = [['possession', 'possession (%)'], ['tirs', 'tirs'], ['cadres', 'tirs cadrés'], ['corners', 'corners']].filter(([k]) => st[k]).map(([k, t]) => ({texte: t, d: st[k][0], e: st[k][1]})).slice(0, 4);
      if (sc.lignes.length < 2) return 'pas de statistiques';
    }
    return null;
  }
  if (sc.type === 'compo') {
    const m = tousMatchs.find((x) => x.compos && (memeEquipe(x.domicile, sc.equipe) || memeEquipe(x.exterieur, sc.equipe)));
    if (!m) return 'composition introuvable';
    const cote = memeEquipe(m.domicile, sc.equipe) ? 'D' : 'E';
    const c = m.compos[cote];
    if (!c) return 'composition introuvable';
    Object.assign(sc, {equipe: cote === 'D' ? m.domicile : m.exterieur, couleur: (cote === 'D' ? m.couleurD : m.couleurE) ?? '#2a6f4a', systeme: c.systeme, lignesCompo: c.lignes, source: 'ESPN'});
    return null;
  }
  if (sc.type === 'classement') {
    const m = tousMatchs.find((x) => x.classement?.some((l) => memeEquipe(l.equipe, sc.equipe)));
    if (!m) return 'classement introuvable';
    const l = m.classement.find((y) => memeEquipe(y.equipe, sc.equipe));
    Object.assign(sc, {equipe: l.equipe, competition: m.competition, rangs: m.classement, source: 'ESPN'});
    return null;
  }
  if (sc.type === 'joueur') {
    if (!sc.nom) return 'joueur sans nom';
    const nomN = norm(sc.nom.split(' ').at(-1));
    for (const m of tousMatchs) {
      const d = (m.decisifsNum ?? []).find((x) => norm(x.nom).endsWith(nomN) || norm(x.nom) === norm(sc.nom));
      if (d) {
        Object.assign(sc, {nom: d.nom, club: d.cote === 'D' ? m.domicile : m.exterieur, couleur: (d.cote === 'D' ? m.couleurD : m.couleurE) ?? '#2a6f4a', source: 'ESPN',
          elements: [d.buts ? {valeur: d.buts, texte: d.buts > 1 ? 'buts' : 'but'} : null, d.passes ? {valeur: d.passes, texte: d.passes > 1 ? 'passes décisives' : 'passe décisive'} : null].filter(Boolean)});
        return null;
      }
    }
    // Joueur hors des données de match (« l'homme à suivre ») : pas de chiffre affiché, seulement le nom et le club
    delete sc.elements;
    const m = trouverMatch(sc.club);
    sc.couleur = m ? (memeEquipe(m.domicile, sc.club) ? m.couleurD : m.couleurE) ?? '#2a6f4a' : '#2a6f4a';
    if (!sc.club) return 'joueur sans club';
    sc.source = SOURCES.has(sc.source) ? sc.source : 'ESPN';
    return null;
  }
  return null;
};
// Répare au lieu de rejeter : une source mal écrite est corrigée, une scène inutilisable est retirée.
const reparer = (s) => {
  const notes = [];
  const garde = [];
  const TU = [[/\bAbonnez-vous\b/g, 'Abonne-toi'], [/\babonnez-vous\b/g, 'abonne-toi'], [/\bDites-moi\b/g, 'Dis-moi'], [/\bdites-moi\b/g, 'dis-moi'], [/\bDites-nous\b/g, 'Dis-nous'], [/\bdites-nous\b/g, 'dis-nous'],
    [/\bvotre avis\b/gi, 'ton avis'], [/\bVotre\b/g, 'Ton'], [/\bvotre\b/g, 'ton'], [/\bvos\b/g, 'tes'], [/\bVos\b/g, 'Tes'], [/\bpensez-vous\b/g, 'penses-tu'], [/\bPensez-vous\b/g, 'Penses-tu'],
    [/\bvoyez-vous\b/g, 'vois-tu'], [/\bVoyez-vous\b/g, 'Vois-tu'], [/\bcommentez\b/g, 'commente'], [/\bCommentez\b/g, 'Commente'], [/\bsuivez\b/g, 'suis'], [/\bSuivez\b/g, 'Suis'],
    [/\bEt vous\b/g, 'Et toi'], [/\bet vous\b/g, 'et toi'], [/\bDites\b/g, 'Dis'], [/\bdites\b/g, 'dis'], [/\bselon vous\b/gi, 'selon toi']];
  // « doubler la mise » (interdit) : remplacé par « creuser l'écart », au même temps
  const MISE = (m, base, fin) => `creus${fin} l'écart`;
  for (const sc of s.scenes ?? []) for (const k of ['voix', 'question']) if (typeof sc[k] === 'string') { for (const [re, t] of TU) sc[k] = sc[k].replace(re, t); sc[k] = sc[k].replace(/(doubl|tripl)(\p{L}*) la mise/giu, MISE); }
  (s.scenes ?? []).forEach((sc, i) => {
    const n = i + 1;
    if (sc.type === 'intro') { sc.surtitre ||= 'Coup d\'Envoi'; if (!Array.isArray(sc.lignes) || !sc.lignes.length) sc.lignes = Array.isArray(sc.titre) && sc.titre.length ? sc.titre.slice(0, 3) : ['Coup', "d'envoi"]; }
    if (['frise', 'duel', 'compo', 'classement', 'joueur'].includes(sc.type)) {
      const pb = remplirDonnees(sc);
      if (pb) { notes.push(`scène ${n} (${sc.type}) retirée : ${pb}`); return; }
      sc.etiquette ||= {frise: 'Le film du match', duel: 'Les stats', compo: 'Le plan de jeu', classement: 'Le classement', joueur: 'Le joueur'}[sc.type];
    }
    if (sc.type === 'affiche') {
      const m = trouverMatch(sc.domicile || sc.exterieur, sc.domicile ? sc.exterieur : undefined);
      if (m) {
        for (const k of ['domicile', 'exterieur', 'codeD', 'codeE', 'couleurD', 'couleurE', 'competition', 'stade', 'ville']) sc[k] = m[k] ?? sc[k];
        if (m.genre === 'resultat') { sc.quand = 'Terminé'; sc.scoreD = m.scoreD; sc.scoreE = m.scoreE; } else sc.quand = m.quandTexte;
        sc.source = 'ESPN';
      }
      // Match absent des données : jamais de score ni de « Terminé » inventés (un match à venir affichait 0-0 Terminé)
      if (!m) { delete sc.scoreD; delete sc.scoreE; delete sc.quand; }
      sc.etiquette ||= 'Le gros match'; sc.competition ||= 'Football';
      for (const [nom, code, coul] of [['domicile', 'codeD', 'couleurD'], ['exterieur', 'codeE', 'couleurE']]) {
        if (sc[nom]) { sc[code] ||= sc[nom].replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase(); sc[coul] ||= '#2a6f4a'; }
      }
    }
    if (sc.type === 'chiffre') {
      sc.etiquette ||= 'Le chiffre';
      if (!(typeof sc.valeur === 'number') || !sc.texte) { notes.push(`scène ${n} retirée (chiffre incomplet)`); return; }
    }
    if (sc.type === 'trio') {
      sc.etiquette ||= '3 chiffres';
      sc.elements = (sc.elements ?? []).filter((e) => typeof e?.valeur === 'number' && e.texte).map((e) => ({valeur: Math.round(e.valeur), texte: e.texte}));
      if (sc.elements.length < 2) { notes.push(`scène ${n} retirée (trio incomplet)`); return; }
      sc.elements = sc.elements.slice(0, 3);
    }
    if (sc.type === 'question') {
      sc.etiquette ||= 'Ton avis';
      if (!sc.question) { notes.push(`scène ${n} retirée (question vide)`); return; }
      if (/\b(pari|parier|cote|mise|argent|euros?)\b/i.test(`${sc.question} ${(sc.options ?? []).join(' ')} ${sc.voix}`)) { notes.push(`scène ${n} retirée (question liée aux paris)`); return; }
      if (!Array.isArray(sc.options)) delete sc.options;
    }
    // « Afrique » seulement si le sujet est vraiment africain (pays, sélection, CAN, joueur cité avec son pays africain)
    const AFRIQUE = /afri|CAN\b|Togo|Sénégal|Senegal|Maroc|Côte d'Ivoire|Ivoir|Cameroun|Nigeria|Ghana|Algérie|Tunisie|Égypte|Egypte|Mali\b|Burkina|Bénin|Guinée|Gabon|Congo|RDC|Afrique du Sud|Lions|Éléphants|Éperviers|Super Eagles|Black Stars|Fennecs|Pharaons/i;
    if (sc.type === 'info' && (sc.afrique || /afrique/i.test(sc.etiquette ?? '')) && !AFRIQUE.test(`${sc.voix} ${(sc.titre ?? []).join(' ')} ${sc.badge ?? ''}`)) {
      sc.afrique = false; sc.etiquette = 'À la une'; notes.push(`scène ${n} : étiquette Afrique retirée (sujet non africain)`);
    }
    if (sc.type === 'info') sc.etiquette ||= sc.afrique ? 'Afrique' : 'À la une';
    if (sc.type === 'fin' && !sc.titre) sc.titre = 'À bientôt !';
    if (['affiche', 'chiffre', 'info', 'trio'].includes(sc.type) && !sc.source) {
      const a = mots(`${sc.voix ?? ''} ${[].concat(sc.titre ?? []).join(' ')}`);
      const meilleur = candidats.map((c) => ({c, n: [...mots(`${c.titre} ${c.resume}`)].filter((w) => a.has(w)).length})).sort((x, y) => y.n - x.n)[0];
      sc.source = meilleur?.n >= 3 ? meilleur.c.source : 'ESPN';
    }
    if (['affiche', 'chiffre', 'info', 'trio'].includes(sc.type) && !SOURCES.has(sc.source)) {
      const proche = [...SOURCES].find((x) => norm(x) === norm(sc.source) || (norm(sc.source).length >= 2 && (norm(x).startsWith(norm(sc.source)) || norm(sc.source).startsWith(norm(x)))));
      if (proche) sc.source = proche;
      else if (sc.type === 'affiche' && sc.domicile) sc.source = 'ESPN';
      else { notes.push(`scène ${n} retirée (source inconnue « ${sc.source} »)`); return; }
    }
    if (sc.type === 'info' && !(sc.titre?.length >= 1) && sc.voix) { // titre de secours : les premiers mots de la voix, en lignes courtes
      const mots = sc.voix.replace(/[.!?,;:].*$/, '').split(' ').slice(0, 6); const lignes = []; let l = '';
      for (const w of mots) { if ((l + ' ' + w).trim().length > 14 && l) { lignes.push(l); l = w; } else l = (l + ' ' + w).trim(); }
      if (l) lignes.push(l); sc.titre = lignes.slice(0, 3); sc.titre[sc.titre.length - 1] = sc.titre.at(-1).replace(/\s+(l'|d'|de|du|des|la|le|les|en|à|au|aux|et|un|une)$/i, '').replace(/\s+\S+'$/, '');
    }
    if (sc.type === 'info' && !(sc.titre?.length >= 1)) { notes.push(`scène ${n} retirée (titre manquant)`); return; }
    if (sc.type === 'affiche' && !(sc.domicile && sc.exterieur && sc.quand)) { notes.push(`scène ${n} retirée (affiche incomplète ou match absent des données)`); return; }
    if (['info', 'chiffre', 'affiche', 'trio'].includes(sc.type) && sc.voix && repete(sc.voix)) { notes.push(`scène ${n} retirée (sujet déjà traité)`); return; }
    if (sc.type !== 'intro' && sc.type !== 'fin' && (!sc.voix || sc.voix.length > 260)) { notes.push(`scène ${n} retirée (voix absente ou trop longue)`); return; }
    garde.push(sc);
  });
  const vus = [];
  s.scenes = garde.filter((sc) => {
    if (!['info', 'chiffre', 'trio'].includes(sc.type) || !sc.voix) return true;
    const a = mots(sc.voix);
    const j = vus.findIndex((b) => { const m = Math.min(a.size, b.size); return m >= 4 && [...a].filter((w) => b.has(w)).length / m > 0.5; });
    if (j >= 0) { notes.push(`scène « ${sc.type} » retirée (répète une autre scène)`); return false; }
    vus.push(a); return true;
  });
  return notes;
};

// Chiffres AFFICHÉS à l'écran (chiffre, trio, titres) : ils doivent exister dans les données, ou être la somme ou l'écart de deux d'entre eux
const nombresDonnees = (() => {
  const t = `${DONNEES} ${jour}`;
  const ns = new Set([...t.matchAll(/\d+/g)].map((x) => Number(x[0])).filter((n) => n < 100000));
  const base = [...ns].filter((n) => n <= 200);
  const derives = new Set(ns);
  for (const a of base) for (const b of base) { derives.add(a + b); derives.add(Math.abs(a - b)); }
  return derives;
})();
const chiffresFaux = (s) => {
  const faux = [];
  for (const x of s.scenes ?? []) {
    const vus = [];
    if (x.type === 'chiffre') vus.push(x.valeur);
    if (x.type === 'trio') vus.push(...(x.elements ?? []).map((e) => e.valeur));
    if (x.type === 'info') vus.push(...(x.titre ?? []).flatMap((l) => [...String(l).matchAll(/\d+/g)].map((m) => Number(m[0]))));
    for (const v of vus) if (typeof v === 'number' && v > 5 && !nombresDonnees.has(Math.round(v))) faux.push(`${v} (${x.type})`);
  }
  return faux;
};

const ORDINAUX = Object.fromEntries(['premier', 'deuxieme', 'troisieme', 'quatrieme', 'cinquieme', 'sixieme', 'septieme', 'huitieme', 'neuvieme', 'dixieme', 'onzieme', 'douzieme', 'treizieme', 'quatorzieme', 'quinzieme', 'seizieme', 'dix-septieme', 'dix-huitieme', 'dix-neuvieme', 'vingtieme'].map((w, i) => [w, i + 1]).concat([['premiere', 1], ['leader', 1], ['second', 2], ['seconde', 2]]));
const sansAccent = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const COMPETITIONS_CONNUES = /liga\b|laliga|premier league|ligue 1|ligue 2|serie a|bundesliga|eredivisie|primeira|championnat|ligue des champions|champions league|ligue europa|europa league|conf[ée]rence league|coupe|copa|cup|pokal|coppa|supercoupe|can\b|coupe d'afrique|mondial|coupe du monde/i;
const controleFaits = (s) => {
  const pb = [];
  // Rangs connus par ESPN : équipe → rang (contexte des matchs et extraits de classement)
  const rangs = [];
  for (const m of tousMatchs) {
    if (m.contexteD?.rang) rangs.push([m.domicile, m.contexteD.rang]);
    if (m.contexteE?.rang) rangs.push([m.exterieur, m.contexteE.rang]);
    for (const l of m.classement ?? []) rangs.push([l.equipe, l.rang]);
  }
  const equipesMatchs = [...new Set(tousMatchs.flatMap((m) => [m.domicile, m.exterieur]))];
  const nommees = (t) => equipesMatchs.filter((e) => norm(t).includes(norm(e)) || e.split(' ').filter((w) => w.length >= 5 && !/^(club|real|united|city|sporting|athletic|deportivo)$/i.test(w)).some((w) => new RegExp('\\b' + sansAccent(w) + '\\b', 'i').test(sansAccent(t))));
  const ALIAS = {barca: 'barcelona', barça: 'barcelona', blaugranas: 'barcelona', catalans: 'barcelona', merengues: 'real madrid', madrilenes: 'real madrid', blues: 'chelsea', reds: 'liverpool', gunners: 'arsenal', citizens: 'manchester city', parisiens: 'paris saint-germain', psg: 'paris saint-germain'};
  const clubDe = (sc, t) => { const n = nommees(t); for (const [a, c] of Object.entries(ALIAS)) if (new RegExp('\\b' + a + '\\b', 'i').test(t)) n.push(...equipesMatchs.filter((e) => norm(e).includes(norm(c)))); for (const k of ['domicile', 'exterieur', 'equipe', 'club']) if (sc[k]) n.push(sc[k]); return [...new Set(n)]; };
  const textes = [[{type: 'titre'}, String(s.titreYoutube ?? '')], ...(s.scenes ?? []).map((sc) => [sc, [sc.voix, sc.detail, [].concat(sc.titre ?? []).join(' '), ...(sc.elements ?? []).map((e) => `${e.valeur} ${e.texte}`)].filter(Boolean).join(' ')])];
  for (const [sc, t] of textes) {
    if (sc.type === 'classement') continue; // écran dessiné depuis ESPN
    // 1. Une place au classement : elle existe dans ESPN pour une équipe de la scène, et la compétition est nommée
    const places = [...t.matchAll(/\b(premi[eè]re?|leader|deuxi[eè]me|second|seconde|troisi[eè]me|quatri[eè]me|cinqui[eè]me|sixi[eè]me|septi[eè]me|huiti[eè]me|neuvi[eè]me|dixi[eè]me|onzi[eè]me|douzi[eè]me|treizi[eè]me|quatorzi[eè]me|quinzi[eè]me|seizi[eè]me|dix-septi[eè]me|dix-huiti[eè]me|dix-neuvi[eè]me|vingti[eè]me|\d{1,2}e)\b(?=[^.?!]{0,40}(place|du classement|de (la )?liga|de premier league|de ligue|de serie|de bundesliga|du championnat|du tournoi|rang|au classement))|\b(leader)\b/gi)].map((x) => x[1] ?? x[4]);
    for (const p of places) {
      const r = /^\d+e$/i.test(p) ? parseInt(p, 10) : ORDINAUX[sansAccent(p).toLowerCase()];
      const clubs = clubDe(sc, t);
      const connus = rangs.filter(([e]) => clubs.some((c) => memeEquipe(c, e)));
      if (!connus.length) pb.push(`« ${p} » (${sc.type}) : aucune équipe de la scène n'a de classement dans les données ESPN, place invérifiable`);
      else if (r && !connus.some(([, k]) => k === r)) pb.push(`« ${p} » (${sc.type}) : faux, ESPN donne ${connus.map(([e, k]) => `${e} ${k}e`).join(', ')}`);
      if (!COMPETITIONS_CONNUES.test(t)) pb.push(`place « ${p} » (${sc.type}) sans compétition nommée (dis « en Liga », « en Premier League »…)`);
    }
    if (sc.type === 'titre') continue;
    // 2. Source « ESPN » : seulement pour un contenu tiré des MATCHS (vidéo à la demande : tout parle du club demandé, pas besoin de le renommer)
    if (sc.source === 'ESPN' && ['info', 'trio', 'chiffre', 'question'].includes(sc.type) && !SUJET && !clubDe({}, t).length) pb.push(`scène ${sc.type} attribuée à ESPN sans équipe des MATCHS : mets la vraie source ou retire-la`);
    // 3. Un match annoncé (à venir) existe dans les MATCHS et nomme sa compétition
    if (['info', 'trio', 'chiffre', 'question', 'intro'].includes(sc.type) && /\b(match|rencontre|affiche|choc|derby)\b/i.test(t) && /(\bheures?\b|\bgmt\b|ce soir|demain|aujourd'hui|cet apr[eè]s-midi|en retard|à venir|prochain)/i.test(t)) {
      const clubs = clubDe(sc, t).filter((c) => tousMatchs.some((m) => m.genre !== 'resultat' && (memeEquipe(m.domicile, c) || memeEquipe(m.exterieur, c))));
      if (!clubs.length) pb.push(`scène ${sc.type} : match annoncé absent des MATCHS ESPN (« ${t.slice(0, 60)} »)`);
      else if (!COMPETITIONS_CONNUES.test(t)) pb.push(`scène ${sc.type} : match annoncé sans compétition nommée`);
    }
    // 4. Rumeur de transfert : conditionnel ou source citée
    const rumeur = (sc.badge && /mercato|transfert|rumeur/i.test(sc.badge)) || /\b(suit de pr[eè]s|suit de tr[eè]s pr[eè]s|piste|cible|s'int[ée]resse|int[ée]resse|courtise|veut recruter|veut s'offrir|sur les traces|dans le viseur|pense [àa])\b/i.test(sc.voix ?? '');
    if (rumeur && !/(rait|raient|selon|d'apr[eè]s)\b/i.test(sc.voix ?? '')) pb.push(`scène ${sc.type} mercato : mets la rumeur au conditionnel ou cite la source (« selon RMC »)`);
  }
  // Trois scènes du même type à la suite : vidéo monotone (même quand les contrôles de style sont levés)
  if ((s.scenes ?? []).some((x, i, t) => i >= 2 && x.type === t[i - 1].type && x.type === t[i - 2].type)) pb.push('trois scènes du même type à la suite : alterne les types');
  if (CLICHES.test(String(s.titreYoutube ?? ''))) pb.push(`titre : cliché « ${String(s.titreYoutube).match(CLICHES)[0]} », donne un fait`);
  // 5. Titre : une rumeur n'est jamais présentée comme un fait
  const titre = String(s.titreYoutube ?? '').split('|')[0];
  if (/piste|cible|recrue|transfert|mercato|s'acc[ée]l[eè]re|vise|r[eê]ve de|veut|signer|accord|offre|s'activent?|en coulisses/i.test(titre) && !/(rait|raient)\b|selon|\?/i.test(titre)) pb.push('titre : rumeur présentée comme un fait, mets-la au conditionnel (« le Barça suivrait… ») ou change de sujet');
  // 6. Petits chiffres du trio et des écrans chiffre : aussi vérifiés (chiffresFaux ignore ceux de 5 ou moins)
  for (const sc of s.scenes ?? []) for (const v of sc.type === 'trio' ? (sc.elements ?? []).map((e) => e.valeur) : sc.type === 'chiffre' ? [sc.valeur] : []) if (typeof v === 'number' && v >= 2 && v <= 5 && !nombresDonnees.has(Math.round(v))) pb.push(`chiffre ${v} (${sc.type}) introuvable dans les données`);
  return [...new Set(pb)];
};
const GRANDS = /bar[cç]a|barcelon|real|psg|paris|bayern|liverpool|city|arsenal|chelsea|united|tottenham|inter\b|milan|juve|atl[ée]tico|dortmund|\bom\b|marseille|naples|napoli|leverkusen|roma|lyon|monaco|newcastle/i;
const CLICHES = /démonstration|\bmachine\b|inarrêtable|impressionnant|en beauté|\bvéritable\b|confirme (sa|son|leur) (puissance|domination|statut)|une victoire qui|de main de maître|sans appel/i;
const VOUS = /\b(vous|votre|vos|abonnez|dites-moi|dites)\b/i;
// Le sujet du titre et de l'accroche doit être raconté dans une vraie scène (la relecture a pu retirer celle qui en parlait :
// « pourquoi Mourinho perd pied » sans une seule scène sur Mourinho, le 22/12)
const ALIAS_CLUB = {barca: 'barcelon', psg: 'parissaintgermain', om: 'marseille', inter: 'internazionale', naples: 'napoli', bayern: 'bayern', atletico: 'atletico', juve: 'juventus'};
const FAITS = ['info', 'chiffre', 'trio', 'affiche', 'frise', 'duel', 'compo', 'classement', 'joueur'];
const sujetPerdu = (s) => {
  const faits = norm((s.scenes ?? []).filter((x) => FAITS.includes(x.type)).map((x) => [x.voix, x.detail, x.titre, x.domicile, x.exterieur, x.equipe, x.club, x.nom].flat().filter(Boolean).join(' ')).join(' '));
  const noms = (t) => (String(t ?? '').match(/(?<![\p{L}])\p{Lu}[\p{L}]+/gu) ?? []).map(norm).filter((n) => (n.length >= 4 || ALIAS_CLUB[n]) && !/^(avec|dans|pour|pourquoi|comment|mais|cette|quel|quelle|quand|encore|personne|enfin|alors|apres|avant|attention|coup|envoi|premier|premiere|ligue|league|serie|liga|coupe|bundesliga|sensation|surprise|choc)$/.test(n));
  const manque = (t) => { const n = noms(t); return n.length > 0 && !n.some((x) => faits.includes(x) || (ALIAS_CLUB[x] && faits.includes(ALIAS_CLUB[x]))); };
  const pb = [];
  if (manque(String(s.titreYoutube ?? '').split('|')[0])) pb.push('le titre promet un sujet qu’aucune scène ne raconte : le sujet du titre doit être développé dans une scène info');
  if (ACTU_SEULE && manque((s.scenes ?? []).find((x) => x.type === 'intro')?.voix)) pb.push('l’accroche parle d’un sujet qu’aucune scène ne raconte');
  return pb;
};
// Un jugement sur l'état d'esprit d'une vraie personne n'est pas un fait (« s'enfonce dans la paranoïa », tiré d'une chronique d'opinion)
const JUGEMENT = /parano|d[ée]rap(e|ait|erait|age)|perd(rait|ait|re)? pied|pathologi|\bridicules?\b|d[ée]lir|\bfolle?\b|devenu fou|obs[ée]d[ée]/i;
const verifier = (s, minScenes, strict = true) => {
  const pb = sujetPerdu(s);
  for (const t of [String(s.titreYoutube ?? ''), ...(s.scenes ?? []).map((x) => [x.voix, x.detail, x.question, x.titre, x.lignes, x.options].flat().filter(Boolean).join(' '))]) {
    const j = t.match(JUGEMENT); if (j) pb.push(`jugement sur une personne (« ${j[0]} ») : dis ce qu'elle a fait ou dit, pas ce que tu penses d'elle`);
  }
  if (ACTU_SEULE && (s.scenes ?? []).filter((x) => FAITS.includes(x.type)).length < 3) pb.push('trop peu d’infos : au moins trois scènes info ou chiffre');
  const introV = (s.scenes ?? []).find((x) => x.type === 'intro');
  if (introV?.lignes?.some((l) => /\bcoup\b|envoi/i.test(l)) && !(s.scenes ?? []).some((x) => x.type === 'affiche')) pb.push('intro : lignes = le titre choc (club, joueur), jamais « Coup d’envoi »');
  if (!s.scenes?.length || s.scenes[0].type !== 'intro' || s.scenes.at(-1).type !== 'fin') pb.push('début ou fin manquants');
  if ((s.scenes?.length ?? 0) < minScenes) pb.push(`trop court (${s.scenes?.length ?? 0} scènes, il en faut ${minScenes})`);
  if (s.scenes?.some((x) => x.type === 'fin' && !x.titre)) s.scenes.find((x) => x.type === 'fin').titre = 'À bientôt !';
  // Un match à venir : la voix dit le jour ET l'heure (les textes à l'écran ne suffisent pas, beaucoup écoutent sans regarder)
  for (const x of s.scenes ?? []) {
    if (!strict || x.type !== 'affiche' || !x.quand || x.quand === 'Terminé') continue;
    const v = String(x.voix ?? '').toLowerCase();
    if (!/heure|\bh\d|\d+ ?h\b|midi|minuit/.test(v)) pb.push(`affiche ${x.domicile ?? ''}-${x.exterieur ?? ''} : la voix ne dit pas l'heure`);
    if (!/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd|ce soir|demain|cet après-midi|ce midi/.test(v)) pb.push(`affiche ${x.domicile ?? ''}-${x.exterieur ?? ''} : la voix ne dit pas le jour`);
  }
  const voix = (s.scenes ?? []).map((x) => `${x.voix ?? ''} ${x.question ?? ''}`);
  const AVIS = /pour moi|à mon avis|selon moi|je pense|je trouve|je retiens|j'ai aimé|ce qui me frappe|je crois/i;
  if (strict && voix.some((v) => AVIS.test(v))) pb.push('formule d’opinion interdite (« pour moi », « à mon avis », « je pense »…) : dis l’analyse directement, comme un consultant');
  if (strict && voix.some((v) => VOUS.test(v))) pb.push('vouvoiement interdit : toujours « tu » (« abonne-toi », « dis-moi »)');
  if (strict && voix.some((v) => CLICHES.test(v))) pb.push(`cliché interdit : « ${voix.find((v) => CLICHES.test(v)).match(CLICHES)[0]} »`);
  // Deux scènes qui se suivent n'ont pas le même type (c'est ce qui rendait les vidéos monotones)
  const suites = (s.scenes ?? []).filter((x, i, t) => i > 0 && x.type === t[i - 1].type && ['info', 'chiffre', 'trio', 'question'].includes(x.type)).length;
  if (strict && suites > 0) pb.push('deux scènes de même type se suivent : alterne les types');
  // Le titre parle d'un grand club dès qu'il y en a un dans la vidéo (c'est ce que les gens cherchent)
  const grandDansVideo = (s.scenes ?? []).some((x) => GRANDS.test(`${x.domicile ?? ''} ${x.exterieur ?? ''} ${x.equipe ?? ''} ${x.club ?? ''}`));
  if (strict && grandDansVideo && !GRANDS.test(String(s.titreYoutube ?? '').split('|')[0])) pb.push('titre : nomme le grand club de la vidéo au début');
  let dernier = null;
  for (const x of s.scenes ?? []) {
    if (x.type === 'affiche') dernier = x;
    if (strict && ['frise', 'duel'].includes(x.type) && dernier && !(memeEquipe(x.domicile, dernier.domicile) && memeEquipe(x.exterieur, dernier.exterieur)))
      pb.push(`scène ${x.type} sur ${x.domicile}-${x.exterieur} : elle doit suivre l'affiche de CE match (présente le match avant d'en montrer le film ou les stats)`);
  }
  // Une décision ou une polémique annoncée sans sa raison : le spectateur ne comprend rien (Vinicius « mis à l'écart », sans dire pourquoi)
  const EVENEMENT = /mise à l'écart|mis à l'écart|écarté|s'explique|explications|sanction|suspendu|exclu du groupe|privé de|limogé|viré|clash|polémique|recadr|tension/i;
  const CAUSE = /parce qu|\bcar\b|après (son|sa|ses|un|une|le|la|les|avoir)|à cause|en raison|pour avoir|suite à|depuis (son|sa|ses)|:/i;
  for (const x of s.scenes ?? []) {
    if (!strict || !['info', 'intro'].includes(x.type)) continue;
    const v = String(x.voix ?? '');
    if (x.type === 'info' && EVENEMENT.test(v) && !CAUSE.test(v)) pb.push(`scène info « ${v.slice(0, 60)}… » : dis POURQUOI (la cause tirée des TEXTES), sinon prends un autre sujet`);
  }
  // La question de fin porte sur le sujet de la vidéo et nomme quelqu'un : pas de question vague
  const finV = String((s.scenes ?? []).find((x) => x.type === 'fin')?.voix ?? '');
  const question = finV.split('?')[0];
  const nomme = (s.scenes ?? []).filter((x) => x.type !== 'fin').flatMap((x) => [x.domicile, x.exterieur, x.equipe, x.club, x.nom, ...String(x.voix ?? '').match(/\b[A-ZÉ][a-zéèïë]{3,}\b/g) ?? []]).filter(Boolean).map((n) => norm(n)).filter((n) => n.length >= 4 && !['abonne', 'prochain', 'toujours', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'avec', 'dans', 'pour', 'mais', 'enfin', 'quel', 'quelle'].includes(n));
  if (strict && finV && (!finV.includes('?') || !nomme.some((n) => norm(question).includes(n)) || /quel joueur brille|ton avis \?|qu'en penses-tu \?/i.test(question)))
    pb.push('question de fin trop vague : une question de DÉBAT sur le sujet principal, qui nomme le club ou le joueur (ex. « Mourinho a-t-il raison de laisser Vinicius sur le banc ? »)');
  // Questions à réponse évidente : un cap ou un record « à portée » (« Ronaldo atteindra-t-il les 1000 buts ? »)
  const EVIDENTE = /\b(atteindra|franchira|d[ée]passera|battra|r[ée]ussira|parviendra|va-t-il (r[ée]ussir|atteindre|franchir|d[ée]passer|battre)|peut-il vraiment)\b[^?]*\b(cap|barre|record|mille|\d{2,4} buts?)\b/i;
  for (const x of s.scenes ?? []) {
    const q = [x.type === 'fin' ? String(x.voix ?? '').split('?')[0] : '', x.type === 'question' ? `${x.voix ?? ''} ${x.question ?? ''}` : ''].join(' ');
    if (strict && EVIDENTE.test(q)) pb.push(`question « ${q.trim().slice(0, 70)}… » : la réponse est presque sûre, pose une vraie question de débat où les avis se partagent (un choix, une décision discutable, « X ou Y ? »)`);
  }
  // L'accroche et la scène 2 : continuité (même sujet) sans répétition (« Le Real s'impose 3-0 » dit deux fois de suite)
  const [sIntro, s2] = s.scenes ?? [];
  if (strict && sIntro?.type === 'intro' && s2) {
    const vi = String(sIntro.voix ?? ''), v2 = String(s2.voix ?? '');
    const motsSens = (t) => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter((w) => w.length >= 5));
    // les noms propres doivent revenir (même sujet) : seuls les autres mots comptent comme une répétition
    const a = motsSens(vi.replace(/(?<![\p{L}])\p{Lu}[\p{L}]+/gu, ' ')), b = motsSens(v2), communs = [...a].filter((w) => b.has(w));
    if (a.size > 1 && communs.length / a.size > 0.45) pb.push(`la scène 2 répète l'accroche (${communs.slice(0, 5).join(', ')}) : l'accroche intrigue, la scène 2 développe avec d'autres mots`);
    const noms2 = [s2.domicile, s2.exterieur, s2.equipe, s2.club, s2.nom, ...(v2.match(/\b[A-ZÉ][a-zéèïë]{3,}\b/g) ?? [])].filter(Boolean).map(norm).filter((n) => n.length >= 4);
    if (noms2.length && !noms2.some((n) => norm(vi).includes(n))) pb.push("l'accroche et la scène 2 parlent de sujets différents : la scène 2 doit reprendre le sujet de l'accroche");
    const premiere = vi.split(/[.!?…]/)[0].trim().split(/\s+/).length;
    if (premiere > 9) pb.push(`accroche trop longue (${premiere} mots avant le premier point) : 3 à 7 mots qui saisissent en deux secondes`);
  }
  // Le matin, c'est le programme : au moins deux matchs à venir présentés, même quand les contrôles de style sont levés
  const aVenir = tousMatchs.filter((m) => m.genre !== 'resultat').length;
  const affichesAVenir = (s.scenes ?? []).filter((x) => x.type === 'affiche' && x.quand && x.quand !== 'Terminé').length;
  if (edition === 'matin' && !SUJET && !ACTU_SEULE && aVenir >= 2 && affichesAVenir < 2) pb.push(`programme manquant : présente au moins deux matchs à venir de la liste MATCHS en scènes « affiche » (noms d'équipes recopiés exactement), il y en a ${affichesAVenir}`);
  const faux = chiffresFaux(s);
  if (strict && faux.length) pb.push(`chiffres affichés introuvables dans les données : ${faux.join(', ')}`);
  for (const x of s.scenes ?? []) if (strict && /record/i.test(x.voix ?? '') && (!x.source || x.source === 'ESPN')) pb.push('« record » sans article qui le confirme : retire-le ou cite l’article');
  if ((s.scenes ?? []).some((x) => /(doubl|tripl)\w* la mise/i.test(x.voix ?? ''))) pb.push('« doubler la mise » interdit : dis le score (« trois à zéro »)');
  // Garde-fou durée : mesuré sur les vidéos publiées, environ 18 caractères de voix par seconde ; au-delà de 88 s Facebook refuserait
  const car = (s.scenes ?? []).reduce((n, x) => n + String(x.voix ?? '').length, 0);
  const sec = car / 17.5 + 1;
  const MAXS = SOIREE && fini ? 128 : 88; // option soirée : deux minutes (YouTube l'accepte ; Facebook et Instagram peuvent refuser)
  if (sec > MAXS) pb.push(`trop long (environ ${Math.round(sec)} s, maximum ${MAXS}) : raccourcis les voix`);
  if (SOIREE && fini && sec < 100) pb.push(`trop court (environ ${Math.round(sec)} s) : la vidéo doit durer deux minutes, développe chaque scène (2000 à 2200 caractères de voix au total)`);
  return pb;
};

// RELECTURE DES FAITS : une deuxième lecture compare chaque phrase aux données et corrige ou retire ce qui n'est pas appuyé
const SCHEMA_RELECTURE = {type: 'object', properties: {problemes: {type: 'array', items: {type: 'object', properties: {scene: {type: 'integer'}, phrase: {type: 'string'}, raison: {type: 'string'}, correction: {type: 'string'}}, required: ['scene', 'phrase', 'raison', 'correction']}}}, required: ['problemes']};
const relire = async (s, auteur) => {
  const lignes = `0. [titre YouTube] « ${s.titreYoutube ?? ''} » | angle : ${s.angle ?? ''}` + String.fromCharCode(10) + s.scenes.map((x, i) => `${i + 1}. [${x.type}] voix : « ${x.voix ?? ''} »${x.titre ? ` | écran : ${[].concat(x.titre).join(' / ')}` : ''}${x.question ? ` | question : ${x.question} (${(x.options ?? []).join(' / ')})` : ''}${x.elements ? ` | chiffres : ${x.elements.map((e) => `${e.valeur} ${e.texte}`).join(', ')}` : ''}${x.type === 'chiffre' ? ` | chiffre : ${x.valeur} ${x.texte}` : ''}${x.detail ? ` | détail à l'écran : ${x.detail}` : ''}${x.source ? ` | source : ${x.source}` : ''}`).join(String.fromCharCode(10));
  const texte = `Tu es le vérificateur des faits d'une chaîne de foot. Date : ${jour}. Voici les DONNÉES (seule vérité) puis le SCRIPT d'une vidéo.
Pour CHAQUE scène, vérifie chaque fait : score, minute, buteur, passeur, nombre (points, buts, victoires, tirs), classement, série, record, blessure, qualification, jour et heure, et toute affirmation cachée dans une question (« sans encaisser de but » alors que l'équipe a encaissé des buts, etc.).
Vérifie aussi : que chaque fait parle bien du FOOT À ONZE MASCULIN du club (un texte sur le futsal, le basket, les jeunes, la réserve ou les féminines ne compte pas) ; que la source indiquée contient bien le fait (« ESPN » seulement pour ce qui vient des MATCHS) ; qu'une place au classement correspond aux MATCHS et nomme la compétition ; qu'une rumeur de transfert est au conditionnel ou attribuée (« selon RMC ») ; qu'un avis tiré d'une chronique d'opinion est attribué au journal (« selon Mundo Deportivo ») et jamais présenté comme un fait ; que le titre YouTube (scène 0) est vrai, ne promet rien que la vidéo ne dit pas et met la rumeur au conditionnel.
Un fait est FAUX s'il contredit les DONNÉES, et NON APPUYÉ s'il n'y figure pas (même s'il est vraisemblable). Les opinions et analyses qui découlent des faits fournis sont acceptées. Les nombres écrits en lettres valent leurs chiffres. Un écart ou une somme calculé juste à partir des DONNÉES est accepté.
Pour chaque problème : scene = numéro, phrase = la phrase en cause, raison courte, correction = pour la scène 0, le titre YouTube entier corrigé ; sinon la VOIX ENTIÈRE de la scène réécrite au même ton (« tu », phrases courtes, nombres en lettres, max 200 caractères) sans le fait faux, ou "" si la scène doit être retirée.
Tu juges les FAITS, pas le style : un titre exact mais vague, long ou peu accrocheur n'est PAS un problème ; un titre faux, trompeur ou qui promet ce que la vidéo ne dit pas en est un.
Si tout est juste, renvoie une liste vide. Réponds en JSON.

${DONNEES}

SCRIPT :
${lignes}`;
  const ordre = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash'];
  for (const modele of [...ordre.filter((m) => m !== auteur), ...ordre.filter((m) => m === auteur).slice(0, 1)]) {
    try { return (await appeler(modele, texte, SCHEMA_RELECTURE, 0)).problemes ?? []; }
    catch (e) { console.warn(`⚠ relecture : ${e.message}`); await new Promise((r) => setTimeout(r, 8000)); }
  }
  return null; // relecture impossible : on garde les contrôles automatiques seulement
};

if (TEST) { // rejoue les contrôles du code sur un script existant, sans appeler Gemini
  const s = JSON.parse(fs.readFileSync(TEST, 'utf8'));
  const notes = reparer(s);
  const pb = [...verifier(s, 5, true), ...controleFaits(s)];
  console.log(notes.length ? 'réparé : ' + notes.join(' ; ') : 'réparé : rien');
  console.log(pb.length ? 'REFUSÉ :' + String.fromCharCode(10) + pb.map((x) => ' - ' + x).join(String.fromCharCode(10)) : 'accepté');
  process.exit(0);
}
// Script corrigé à la main (option « garder ») : mêmes contrôles et même relecture des faits, mais on ne le réécrit pas
if (process.env.GARDER) {
  const s = JSON.parse(fs.readFileSync(sortie, 'utf8'));
  const pb = [...verifier(s, 5, false), ...controleFaits(s)];
  const problemes = pb.length ? [] : await relire(s, '');
  if (pb.length || !problemes || problemes.length) {
    console.error('Script corrigé refusé : ' + (pb.length ? pb.join(' ; ') : problemes ? problemes.map((p) => `scène ${p.scene} « ${p.phrase} » : ${p.raison}`).join(' ; ') : 'relecture des faits impossible'));
    process.exit(1);
  }
  fs.writeFileSync(sortie, JSON.stringify({...s, relu: true}, null, 2)); console.log('✔ Script corrigé à la main : contrôlé et relu, gardé tel quel'); process.exit(0);
}
let script, derniere, relu = false, relectureImpossible = false;
for (let essai = 0; essai < 14 && !script; essai++) {
  const modele = MODELES[essai % MODELES.length];
  try {
    const s = await appeler(modele);
    let notes = reparer(s);
    const min = SUJET || SOIR_RICHE ? (essai < 6 ? 9 : 7) : essai < 6 ? 6 : 5;
    const strict = essai < 11; // les 3 derniers essais : contrôles de style levés, pour ne jamais rester sans vidéo (la relecture des faits reste)
    let pb = [...verifier(s, min, strict), ...controleFaits(s)];
    if (notes.length) console.log(`  réparé (${modele}) : ${notes.join(' ; ')}`);
    if (pb.length) { console.warn(`⚠ ${modele} : ${pb.join(' ; ')}`); derniere = s; continue; }
    const problemes = await relire(s, modele);
    relu = problemes !== null;
    // Sans relecture des faits, pas de vidéo présentée comme prête
    if (!relu) { relectureImpossible = true; derniere = s; console.warn('⚠ relecture des faits impossible : pas de vidéo non vérifiée'); break; }
    if (problemes?.length) {
      console.log(`  relecture : ${problemes.length} problème(s) : ${problemes.map((p) => `scène ${p.scene} « ${p.phrase.slice(0, 60)} » (${p.raison.slice(0, 60)})`).join(' ; ')}`);
      if (problemes.length > 4 && strict) { derniere = s; console.warn('⚠ trop d’erreurs de faits : on réécrit'); continue; }
      const aRetirer = new Set();
      for (const p of problemes) {
        if (p.scene === 0) { if (p.correction?.trim()) s.titreYoutube = p.correction.includes('|') ? p.correction.trim() : `${p.correction.trim()} | ${SUFFIXE}`; continue; }
        const sc = s.scenes[p.scene - 1];
        if (!sc) continue;
        if (p.correction?.trim() && !VOUS.test(p.correction) && p.correction.length <= 260) sc.voix = p.correction.trim();
        else if (!['intro', 'fin', 'affiche'].includes(sc.type)) aRetirer.add(p.scene - 1);
        else if (sc.type === 'fin') sc.voix = 'Dis-le en commentaire. Abonne-toi pour ne rien rater.';
        else { derniere = s; aRetirer.add(-1); }
        // un titre d'écran qui reprend le fait faux : on le retire, le titre de secours sera tiré de la voix corrigée
        if (sc.type === 'info' && p.phrase && [].concat(sc.titre ?? []).some((l) => p.phrase.toLowerCase().includes(String(l).toLowerCase()))) delete sc.titre;
      }
      if (aRetirer.has(-1) && strict) { console.warn('⚠ fait faux dans une scène essentielle : on réécrit'); continue; }
      s.scenes = s.scenes.filter((_, i) => !aRetirer.has(i));
      notes = reparer(s);
      pb = [...verifier(s, min - 1, false), ...controleFaits(s)].filter((x) => !/^trop long/.test(x) || true);
      if (pb.length) { console.warn(`⚠ après relecture : ${pb.join(' ; ')}`); derniere = s; continue; }
    } else if (problemes) console.log('  relecture : aucun fait faux');
    script = s; console.log(`✔ Script écrit par ${modele}`);
  } catch (e) { console.warn(`⚠ ${e.message}`); await new Promise((r) => setTimeout(r, 10000 + essai * 4000)); }
}
if (!script) { console.error(relectureImpossible ? 'Relecture des faits impossible (quota Gemini) : pas de vidéo aujourd\'hui pour cette édition, plutôt qu\'une vidéo non vérifiée.' : 'Impossible d\'obtenir un script correct.'); if (derniere) fs.writeFileSync(sortie.replace('.json', '-refuse.json'), JSON.stringify(derniere, null, 2)); process.exit(1); }
for (const sc of script.scenes) { // nettoyage : champs vides
  for (const k of Object.keys(sc)) if (sc[k] === '' || sc[k] == null) delete sc[k];
  if (sc.type === 'chiffre') sc.valeur = Math.round(sc.valeur);
  if (!['affiche', 'frise', 'duel'].includes(sc.type)) { delete sc.scoreD; delete sc.scoreE; }
  if (sc.type === 'affiche' && sc.quand !== 'Terminé') { delete sc.scoreD; delete sc.scoreE; }
  if (sc.type === 'fin' && Array.isArray(sc.titre)) sc.titre = sc.titre.join(' ');
  if (sc.type === 'info' && typeof sc.titre === 'string') sc.titre = sc.titre.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean);
  if (sc.type === 'info' && sc.surligne != null && !(sc.surligne >= 0 && sc.surligne < sc.titre.length)) delete sc.surligne;
}
// L'intro ne se ressemble pas d'une vidéo à l'autre : 4 mises en scène qui tournent, aux couleurs du match principal
{
  const intro = script.scenes.find((x) => x.type === 'intro');
  const aff = script.scenes.find((x) => x.type === 'affiche');
  if (intro) {
    if (intro.lignes?.some((l) => /coup|envoi/i.test(l)) && aff) intro.lignes = [aff.codeD || aff.domicile.split(' ')[0], aff.scoreD != null ? `${aff.scoreD}-${aff.scoreE}` : 'vs', aff.codeE || aff.exterieur.split(' ')[0]];
    const minute = Number(id.match(/flash-(\d{4})/)?.[1] ?? 0);
    intro.variante = (numJour * 3 + numEd + minute) % 4;
    // Une SURPRISE dans la vidéo : intro façon une de journal, avec le tampon « SURPRISE »
    if (script.scenes.some((x) => /surprise|exploit|sensation/i.test(x.etiquette ?? '')) && (numJour + numEd) % 2 === 0) intro.variante = 4;
    if (aff?.couleurD && aff?.couleurE) intro.couleurs = [aff.couleurD, aff.couleurE];
  }
}
let theme = THEME;
{
  const comp = (script.scenes.find((x) => ['affiche', 'frise', 'duel'].includes(x.type))?.competition ?? '').toLowerCase();
  if (/champions|europa|conf[ée]rence/.test(comp)) theme = 'europe';
  else if (/coupe|cup|pokal|coppa|copa/.test(comp)) theme = 'coupe';
}
// La fin ne se répète pas d'une vidéo à l'autre : invitation à commenter et à s'abonner variée, souvent liée au sujet
{
  const fin = script.scenes.find((x) => x.type === 'fin');
  const q = String(fin?.voix ?? '').match(/^[^?]*\?/)?.[0]?.trim();
  if (fin && q) {
    // le sujet : le premier nom propre de la question (« Quincy Promes », « le Real Madrid »)
    const NON = /^(Dis|Abonne|Et|Est|Faut|Peut|Penses|Selon|Qui|Quel|Quelle|Pourquoi|Comment|Doit|Va|Le|La|Les|Un|Une|Ce|Cette|Mbapp)$/;
    const noms = (q.match(/\b\p{Lu}[\p{L}'-]+(?:\s+(?:de\s+|d'|del\s+)?\p{Lu}[\p{L}'-]+)*/gu) ?? []).filter((n) => !NON.test(n.split(/\s+/)[0]) && n.length > 2);
    const sujet = noms[0];
    const g = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7); // change à chaque vidéo
    const COMMENTER = ['Dis-le en commentaire.', 'Réponds en commentaire.', 'Le débat est ouvert en commentaire.', 'Donne ton avis en commentaire.', 'Écris ta réponse en commentaire.'];
    const ABONNER = ['Abonne-toi pour ne rien rater.', 'Abonne-toi, on se retrouve au prochain coup d\'envoi.', 'Prends ta place en tribune : abonne-toi.', 'Abonne-toi, le prochain épisode arrive vite.', 'Rejoins la tribune Coup d\'Envoi : abonne-toi.'];
    // la phrase liée au sujet dépend de ce dont parle la vidéo : « le dossier » seulement pour une affaire qui dure
    // (transfert, départ, polémique, blessure, sanction), jamais pour un match ou un joueur à suivre ce soir
    const toute = `${q} ${script.scenes.find((x) => x.type === 'intro')?.voix ?? ''} ${format}`; // le sujet : la question et l'accroche
    const affaire = /mercato|transfert|départ|rester|quitter|prolong|contrat|offre|rumeur|polémique|sanction|suspen|blessure|blessé|écart(?:é|er|ement)|mise à l'écart|clash|crise/i.test(toute);
    const LIES = !sujet ? [] : affaire ? [`Abonne-toi pour suivre la suite du dossier ${sujet}.`, `Abonne-toi, on te dit la suite pour ${sujet}.`]
      : !['soir'].includes(edition) && !edition.startsWith('flash') ? [`On en reparle après le match : abonne-toi.`, `Abonne-toi, on fait le bilan après le match.`]
      : [`Abonne-toi pour suivre ${sujet} tout au long de la saison.`, `Abonne-toi, on ne lâche pas ${sujet}.`];
    const abo = LIES.length && g % 3 !== 0 ? LIES[(g >>> 4) % LIES.length] : ABONNER[(g >>> 6) % ABONNER.length];
    fin.voix = `${q} ${COMMENTER[(g >>> 2) % COMMENTER.length]} ${abo}`;
    fin.question = q; // affichée en grand sur l'écran de fin
  }
}
const sources = [...new Set(script.scenes.map((s) => s.source).filter(Boolean))];
// Pas de tiret cadratin : remplacé par une virgule dans tous les textes
const sansTiret = (v) => typeof v === 'string' ? v.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ') : Array.isArray(v) ? v.map(sansTiret) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansTiret(x)])) : v;
fs.writeFileSync(sortie, JSON.stringify(sansTiret({date, edition, format, ...(STYLE ? {style: {debut: STYLE.debut, titre: STYLE.titre, fin: STYLE.fin}} : {}), theme, relu, ...(ESPN_BLOQUE ? {alerte: 'ESPN indisponible : vidéo faite sur les articles seulement, sans données de matchs'} : etatEspn?.partiel ? {alerte: `ESPN a refusé ${etatEspn.refusesFinal} demande(s) : données de matchs incomplètes`} : {}), statut: 'a_valider', ...script, sourcesUtilisees: sources}), null, 2));
console.log(`→ ${sortie}`);
