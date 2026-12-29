// Deux vidéos paysage par semaine, écrites avec Gemini à partir des données ESPN (hebdo-donnees.mjs) et de la presse (selection.mjs) :
//   resultats : « Le grand tour », dimanche soir, ~8 min 30 (au-dessus de 8 min : publicités en milieu de vidéo)
//   avant     : « La semaine qui arrive », lundi matin, ~4 min 30 (prochaines rencontres, affiches, enjeux, histoire du moment)
// Usage : GEMINI_API_KEY=… node scripts/hebdo-redaction.mjs AAAA-MM-JJ [resultats|avant]
//   → data/hebdo-script-AAAA-MM-JJ.json (resultats) ou data/hebdo-avant-AAAA-MM-JJ.json (avant)
// Respecte marque/charte-monetisation.md : chiffres uniquement issus des données, sources citées, pas de paris, pas de répétition.
import fs from 'node:fs';
import path from 'node:path';

import {blocCommentaires} from './avis.mjs';
import {horsFoot} from './horsfoot.mjs';
const racine = path.resolve(import.meta.dirname, '..');
const fin = (process.argv[2] ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
const cle = process.env.GEMINI_API_KEY;
if (!cle) { console.error('GEMINI_API_KEY manquante.'); process.exit(2); }
// Vidéos paysage du jour (~2 min) : 14 formats (marque/catalogue-styles.md) qui tournent d'un jour à l'autre (« jour »),
// ou un format donné. Un format sans matière ce jour-là passe au suivant de la liste (voir plus bas).
const FORMATS = ['actu', 'match', 'loupe', 'polemique', 'top5', 'mercato', 'duel', 'classements', 'programme', 'chiffre', 'histoire-club', 'afrique', 'dossier', 'journal'];
const numJourP = Math.floor(Date.parse(`${fin}T12:00:00Z`) / 86400000);
const demande = process.argv[3] === 'jour' ? FORMATS[numJourP % FORMATS.length] : process.argv[3];
let PARTIE = ['avant', ...FORMATS].includes(demande) ? demande : 'resultats';
const QUOTIDIEN = FORMATS.includes(PARTIE);
const donnees = JSON.parse(fs.readFileSync(path.join(racine, 'data', `hebdo-${fin}.json`), 'utf8'));
const fCand = path.join(racine, 'data', `candidats-${fin}.json`);
const candidats = (fs.existsSync(fCand) ? JSON.parse(fs.readFileSync(fCand, 'utf8')) : []).filter((c) => !horsFoot(c));
const comp = (code) => donnees.competitions.find((c) => c.code === code);
const L = comp('esp.1'), P = comp('eng.1'), F = comp('fra.1'), I = comp('ita.1'), G = comp('ger.1'), CL = comp('uefa.champions');
const sortie = path.join(racine, 'data', QUOTIDIEN ? `paysage-${fin}.json` : PARTIE === 'avant' ? `hebdo-avant-${fin}.json` : `hebdo-script-${fin}.json`);

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const decalerJ = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dateFr = (iso) => { const d = new Date(`${iso}T12:00:00Z`); return `${d.getUTCDate() === 1 ? '1er' : d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`; };

// ---------- Données calculées (jamais par l'IA) ----------
const tousResultats = donnees.competitions.flatMap((c) => c.resultats);
// Fraîcheur : un gros match d'hier ou d'aujourd'hui passe devant un gros match d'il y a six jours (c'est ce qui accroche)
const ageJours = (m) => Math.round((new Date(`${donnees.fin}T12:00:00Z`) - new Date(`${m.date}T12:00:00Z`)) / 86400000);
const score = (m) => m.importance + (ageJours(m) <= 0 ? 8 : ageJours(m) === 1 ? 5 : ageJours(m) === 2 ? 2 : 0) + (Math.abs((m.scoreD ?? 0) - (m.scoreE ?? 0)) >= 3 ? 2 : 0);
const grandsMatchs = [...tousResultats].sort((a, b) => score(b) - score(a)).slice(0, 8);
// À la une : les gros résultats les plus récents (aujourd'hui et hier), pour ouvrir l'émission
const aLaUne = [...tousResultats].filter((m) => ageJours(m) <= 1 && m.importance >= 12).sort((a, b) => score(b) - score(a)).slice(0, 3);
const affichesTop = donnees.competitions.flatMap((c) => c.affiches).filter((a) => PARTIE !== 'avant' || a.date <= decalerJ(donnees.fin, 6)).sort((a, b) => b.importance - a.importance).slice(0, 12).sort((a, b) => `${a.date}${a.heureGMT.padStart(5, '0')}`.localeCompare(`${b.date}${b.heureGMT.padStart(5, '0')}`));
const buteursSemaine = () => {
  const n = new Map();
  for (const c of donnees.competitions) for (const r of c.resultats) for (const b of r.buts) if (!b.csc) { const k = `${b.joueur}|${b.equipe}|${c.nom}`; n.set(k, (n.get(k) ?? 0) + 1); }
  return [...n.entries()].map(([k, buts]) => { const [joueur, equipe, competition] = k.split('|'); return {joueur, equipe, competition, buts}; }).sort((a, b) => b.buts - a.buts).slice(0, 6);
};
const chiffresDe = (c) => {
  const gros = [...c.resultats].sort((a, b) => Math.abs(b.scoreD - b.scoreE) - Math.abs(a.scoreD - a.scoreE))[0];
  const attaque = [...c.classement].sort((a, b) => b.pour - a.pour)[0], defense = [...c.classement].sort((a, b) => a.contre - b.contre)[0];
  return {competition: c.nom, butsSemaine: c.resultats.reduce((s, r) => s + r.scoreD + r.scoreE, 0), matchs: c.resultats.length,
    plusGrosScore: gros ? {match: `${gros.domicile} ${gros.scoreD}-${gros.scoreE} ${gros.exterieur}`, ecart: Math.abs(gros.scoreD - gros.scoreE)} : null,
    meilleureAttaque: {equipe: attaque.equipe, buts: attaque.pour}, meilleureDefense: {equipe: defense.equipe, buts: defense.contre}};
};
const records = (c) => { const att = [...c.classement].sort((a, b) => b.pour - a.pour)[0], def = [...c.classement].sort((a, b) => a.contre - b.contre)[0];
  return {meilleureAttaque: {equipe: att.equipe, buts: att.pour}, meilleureDefense: {equipe: def.equipe, buts: def.contre}}; };
const classementResume = (c) => ({haut: c.classement.slice(0, 8), bas: c.classement.slice(-3), ecartLeaderSecond: c.classement[0].points - c.classement[1].points, records: records(c)});
const leaders = ['esp.1', 'eng.1', 'fra.1', 'ita.1', 'ger.1'].map(comp).filter(Boolean).map((c) => ({competition: c.nom, top: c.classement.slice(0, 3).map((t) => ({rang: t.rang, equipe: t.equipe, code: t.code, couleur: t.couleur, points: t.points})), ecart: c.classement[0].points - c.classement[1].points}));
// Prochaine rencontre de chaque grand club (championnat, coupes ou Europe), dans les 14 jours
const GRANDS_CLUBS = ['Real Madrid', 'Barcelona', 'Paris Saint-Germain', 'Bayern Munich', 'Manchester City', 'Liverpool', 'Arsenal', 'Internazionale', 'Juventus', 'AC Milan'];
const toutesAffiches = donnees.competitions.flatMap((c) => c.affiches).sort((a, b) => `${a.date}${a.heureGMT.padStart(5, '0')}`.localeCompare(`${b.date}${b.heureGMT.padStart(5, '0')}`));
const prochaines = GRANDS_CLUBS.map((club) => {
  const m = toutesAffiches.find((a) => a.domicile === club || a.exterieur === club);
  if (!m) return null;
  const dom = m.domicile === club;
  return {club, code: (dom ? m.codeD : m.codeE), couleur: dom ? m.couleurD : m.couleurE, adversaire: dom ? m.exterieur : m.domicile, codeAdv: dom ? m.codeE : m.codeD, couleurAdv: dom ? m.couleurE : m.couleurD, aDomicile: dom, competition: m.competition, jour: m.jour, date: m.date, heureGMT: m.heureGMT, aujourdhui: m.date === fin};
}).filter(Boolean).sort((a, b) => `${a.date}${a.heureGMT.padStart(5, '0')}`.localeCompare(`${b.date}${b.heureGMT.padStart(5, '0')}`));
const texteCand = (mots) => candidats.filter((x) => !mots || mots.test(`${x.source} ${x.titre} ${x.resume}`)).slice(0, 25).map((x) => `- ${x.source} | ${x.titre} | ${x.resume}`).join('\n');
const sansButs = (r) => r.map(({jour, domicile, exterieur, scoreD, scoreE, buts, rouges, competition, codeD, codeE, couleurD, couleurE}) => ({jour, competition, domicile, exterieur, scoreD, scoreE, buts, rouges, codeD, codeE, couleurD, couleurE}));

// ---------- Chapitres (les championnats sans match cette semaine sont sautés) ----------
const CH = [];
const ajout = (c) => CH.push(c);
// ---------- Vidéos du jour : faits du jour (aujourd'hui, sinon hier) ; un format sans matière passe à un autre ----------
const duJour = (() => { const a = tousResultats.filter((m) => ageJours(m) <= 0); return (a.length ? a : tousResultats.filter((m) => ageJours(m) <= 1)).sort((x, y) => score(y) - score(x)); })();
const demain = decalerJ(fin, 1);
const affichesDemain = toutesAffiches.filter((a) => a.date === demain).sort((a, b) => b.importance - a.importance);
const TEXTES_GRANDS = /real madrid|barça|barcelona|psg|paris|bayern|manchester|liverpool|arsenal|inter|juventus|milan|chelsea|dortmund|atl[eé]tico|marseille|napoli/i;
const TEXTES_AFRIQUE = /afrique|africain|\bcan\b|togo|éperviers|sénégal|maroc|nigeria|cameroun|côte d'ivoire|ivoirien|algérie|tunisie|ghana|egypte|égypte|mali|burkina|gabon|congo|bénin/i;
const TEXTES_RUMEUR = /transfert|mercato|offre|pourrait|serait|aurait|piste|intéress|recrue|prêt|départ|contrat|prolong/i;
const TEXTES_POLEMIQUE = /arbitr|\bvar\b|penalty|polémique|colère|critiqu|sifflé|clash|tension|excuse|sanction|suspen|accus|furieux|dénonce/i;
const nbTextes = (re) => candidats.filter((x) => re.test(`${x.titre} ${x.resume}`)).length;
// Un format sans matière ce jour-là passe au suivant de la liste
const possible = (x) => x === 'match' ? duJour.length > 0 : x === 'journal' ? duJour.length > 0 : x === 'programme' ? affichesDemain.length > 0
  : x === 'afrique' ? nbTextes(TEXTES_AFRIQUE) >= 2 : x === 'mercato' ? nbTextes(TEXTES_RUMEUR) >= 2 : x === 'polemique' ? nbTextes(TEXTES_POLEMIQUE) >= 1
  : x === 'actu' ? candidats.length >= 4
  : x === 'duel' ? new Set(donnees.competitions.flatMap((c) => c.resultats.flatMap((r) => r.buts.filter((b) => !b.csc).map((b) => b.equipe)))).size >= 2 : true;
if (QUOTIDIEN && !possible(PARTIE)) { const k = FORMATS.indexOf(PARTIE); PARTIE = [...FORMATS.slice(k + 1), ...FORMATS.slice(0, k)].find(possible) ?? 'dossier'; console.log(`Format sans matière aujourd'hui, à la place : ${PARTIE}`); }
const avecContexte = (m) => ({...m, contexte: {domicile: (() => { const c = comp(m.code); const t = c?.classement.find((x) => x.equipe === m.domicile); return t ? {rang: t.rang, points: t.points, ecartLeader: c.classement[0].points - t.points} : null; })(),
  exterieur: (() => { const c = comp(m.code); const t = c?.classement.find((x) => x.equipe === m.exterieur); return t ? {rang: t.rang, points: t.points, ecartLeader: c.classement[0].points - t.points} : null; })()}});
const INTRO_JOUR = "Ouverture COURTE (environ 15 secondes). PREMIÈRE PHRASE : 3 à 7 mots chargés d'émotion sur le fait le plus fort, SANS salut. Puis une phrase qui annonce ce que la vidéo va expliquer.";
const FIN_JOUR = "Conclusion en 3 phrases : l'enseignement principal en une phrase, « abonne-toi à Coup d'Envoi », puis UNE QUESTION DE DÉBAT qui nomme un club ou un joueur du sujet, où les avis se partagent vraiment (jamais une réponse évidente, jamais un pronostic chiffré).";
let top5Buteurs = [];
if (PARTIE === 'journal') {
  const top = duJour.slice(0, 3).map(avecContexte);
  ajout({id: 'intro', type: 'intro', mots: 45, consigne: INTRO_JOUR, don: () => ({periode: `du ${dateFr(fin)}`, aLaUne: sansButs(top)})});
  if (top.length) ajout({id: 'matchs-du-jour', type: 'resultats', badge: 'LES MATCHS DU JOUR', mots: 150, consigne: "Les grands matchs du jour, dans l'ordre de la liste : pour chacun, le score, qui a marqué et quand, et ce que ça change au classement (contexte fourni).", don: () => ({resultats: sansButs(top).map((m, k) => ({...m, contexte: top[k].contexte}))}), liste: () => top});
  ajout({id: 'histoire', type: 'histoire', badge: "L'INFO DU JOUR", mots: top.length ? 110 : 230, consigne: "Choisis LA nouvelle la plus forte des TEXTES sur un grand club, avec son POURQUOI, reformulée, la source citée dans la phrase (« selon … »). Rumeur au conditionnel.", don: () => ({classementsLeaders: leaders}), textes: TEXTES_GRANDS});
  ajout({id: 'fin', type: 'fin', mots: 45, consigne: FIN_JOUR, don: () => ({matchs: top.map((m) => `${m.domicile} ${m.scoreD}-${m.scoreE} ${m.exterieur}`)})});
} else if (PARTIE === 'match') {
  const m = avecContexte(duJour[0]); const c = comp(m.code);
  ajout({id: 'intro', type: 'intro', mots: 45, consigne: INTRO_JOUR + ' Le sujet : ce seul match.', don: () => ({periode: `du ${dateFr(fin)}`, aLaUne: sansButs([m])})});
  ajout({id: 'le-match', type: 'resultats', badge: 'LE MATCH RACONTÉ', mots: 190, consigne: "Raconte CE match en entier, dans l'ordre : le contexte avant (places au classement fournies), puis chaque but avec sa minute et son buteur, les cartons rouges s'il y en a, comment le match a basculé, et ce que le résultat change.", don: () => ({resultats: [{...m}]}), liste: () => [m]});
  if (c?.classement?.length) ajout({id: `${c.code}-classement`, type: 'classement', comp: c.code, badge: c.nom.toUpperCase(), mots: 80, consigne: `Le classement de la ${c.nom} après ce match : la place des deux équipes, la course en tête (écart en points).`, don: () => classementResume(c)});
  ajout({id: 'fin', type: 'fin', mots: 45, consigne: FIN_JOUR, don: () => ({match: `${m.domicile} ${m.scoreD}-${m.scoreE} ${m.exterieur}`})});
} else if (PARTIE === 'dossier') {
  ajout({id: 'intro', type: 'intro', mots: 45, consigne: INTRO_JOUR + " Le sujet : l'histoire la plus forte des TEXTES sur un grand club (celle du dossier qui suit).", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_GRANDS});
  ajout({id: 'histoire', type: 'histoire', badge: 'LE DOSSIER DU JOUR', mots: 240, consigne: "UN SEUL sujet, expliqué en entier comme un dossier : les faits, le contexte (place au classement, chiffres des DONNÉES), le POURQUOI, ce que disent les différentes sources, et ce qui peut se passer ensuite (prudemment). Reformule, cite les sources dans les phrases. Rumeur au conditionnel.", don: () => ({classementsLeaders: leaders}), textes: TEXTES_GRANDS});
  ajout({id: 'fin', type: 'fin', mots: 45, consigne: FIN_JOUR, don: () => ({leaders: leaders.map((l) => `${l.competition} : ${l.top[0].equipe}`)}), textes: TEXTES_GRANDS});
} else if (PARTIE === 'top5') {
  // Top 5 : seulement les 5 grands championnats et la Ligue des champions (pas les coupes nationales)
  const n = new Map();
  for (const c of donnees.competitions.filter((x) => ['esp.1', 'eng.1', 'fra.1', 'ita.1', 'ger.1', 'uefa.champions'].includes(x.code))) for (const r of c.resultats) for (const b of r.buts) if (!b.csc) { const k = `${b.joueur}|${b.equipe}|${c.nom}`; n.set(k, (n.get(k) ?? 0) + 1); }
  const b5 = [...n.entries()].map(([k, buts]) => { const [joueur, equipe, competition] = k.split('|'); return {joueur, equipe, competition, buts}; }).sort((a, b) => b.buts - a.buts || GRANDS_CLUBS.includes(b.equipe) - GRANDS_CLUBS.includes(a.equipe)).slice(0, 5);
  top5Buteurs = b5;
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + ' Le sujet : le top 5 des buteurs des sept derniers jours, puis les leaders.', don: () => ({periode: `du ${dateFr(donnees.debut)} au ${dateFr(fin)}`, grandsMatchs: sansButs(grandsMatchs.slice(0, 3))})});
  if (b5.length) ajout({id: 'buteurs', type: 'buteurs', badge: 'LE TOP 5 DES BUTEURS', mots: 140, consigne: "Le top 5 des buteurs des sept derniers jours, du cinquième au premier (compte à rebours) : nom, club, nombre de buts sur la période uniquement.", don: () => ({buteurs: b5})});
  ajout({id: 'leaders', type: 'tops', badge: 'LES LEADERS', mots: 110, consigne: "Les leaders des 5 grands championnats : le leader, ses points, l'écart sur le deuxième. Termine par le championnat le plus serré d'après les écarts.", don: () => ({leaders})});
  ajout({id: 'fin', type: 'fin', mots: 45, consigne: FIN_JOUR, don: () => ({buteurs: b5.map((x) => `${x.joueur} (${x.equipe})`)})});
} else if (PARTIE === 'programme') {
  const grands = affichesDemain.filter((a) => GRANDS_CLUBS.includes(a.domicile) || GRANDS_CLUBS.includes(a.exterieur));
  const prochDemain = prochaines.filter((x) => x.date === demain);
  const autres = affichesDemain.filter((a) => !prochDemain.some((x) => [a.domicile, a.exterieur].includes(x.club))).slice(0, 8);
  ajout({id: 'intro', type: 'intro', mots: 45, consigne: INTRO_JOUR + ` Le sujet : les matchs de demain, ${dateFr(demain)}.`, don: () => ({periode: `du ${dateFr(demain)}`, affiches: (grands.length ? grands : affichesDemain).slice(0, 3)})});
  if (prochDemain.length) ajout({id: 'prochaines', type: 'prochaines', badge: 'DEMAIN', mots: 130, consigne: "Pour chaque grand club de la liste : son match de demain, adversaire, compétition, heure GMT, à domicile ou à l'extérieur, et l'enjeu tiré du classement des DONNÉES. Sans pronostic.", don: () => ({prochaines: prochDemain})});
  if (autres.length) ajout({id: 'agenda', type: 'agenda', badge: 'AUSSI DEMAIN', mots: prochDemain.length ? 80 : 180, consigne: "Les autres affiches de demain, en bref, avec compétition et heure GMT. Sans pronostic.", don: () => ({affiches: autres})});
  ajout({id: 'fin', type: 'fin', mots: 45, consigne: FIN_JOUR + ' La question porte sur le plus gros match de demain.', don: () => ({affiches: affichesDemain.slice(0, 3)})});
} else if (PARTIE === 'actu') {
  // L'actu du jour : quatre nouvelles fortes, une par chapitre, chacune avec son pourquoi
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + " Le sujet : les quatre nouvelles fortes du jour ; la première phrase porte sur la plus forte.", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_GRANDS});
  for (const [k, badge] of [[1, "L'INFO DU JOUR"], [2, 'AUSSI'], [3, 'AUSSI'], [4, 'ET ENCORE']]) ajout({id: `info-${k}`, type: 'histoire', badge, mots: k === 1 ? 85 : 60, consigne: `La nouvelle numéro ${k} du jour par ordre d'importance, UN seul sujet, DIFFÉRENT de ceux déjà traités dans la vidéo, avec son POURQUOI et sa source (« selon … »). Rumeur au conditionnel.`, don: () => ({}), textes: k <= 2 ? TEXTES_GRANDS : /./});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question porte sur la nouvelle numéro un.', don: () => ({})});
} else if (PARTIE === 'loupe') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + " Le sujet : UN joueur dont la presse parle aujourd'hui, nommé dès la première phrase.", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_GRANDS});
  ajout({id: 'histoire', type: 'histoire', badge: 'LE JOUEUR À LA LOUPE', mots: 150, consigne: "UN joueur dont parlent les TEXTES : ce qui vient de se passer pour lui, son poste et son rôle dans son club, ce que disent les sources, et ce qui peut se passer ensuite (prudemment). Chiffres seulement s'ils sont écrits dans les TEXTES ou les DONNÉES.", don: () => ({classementsLeaders: leaders}), textes: TEXTES_GRANDS});
  ajout({id: 'avis', type: 'histoire', badge: 'CE QUI SE DIT', mots: 70, consigne: "Sur CE MÊME joueur : ce que les différentes sources en disent, les avis qui se partagent, sans trancher à leur place.", don: () => ({}), textes: TEXTES_GRANDS});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question porte sur ce joueur et le nomme.', don: () => ({})});
} else if (PARTIE === 'polemique') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + " Le sujet : LA polémique du jour (arbitrage, décision, déclaration), posée comme une question.", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_POLEMIQUE});
  ajout({id: 'le-fait', type: 'histoire', badge: 'LA POLÉMIQUE', mots: 100, consigne: "LE FAIT discuté, raconté précisément : qui, quoi, quand, et pourquoi ça fait débat, avec les sources (« selon … »).", don: () => ({}), textes: TEXTES_POLEMIQUE});
  ajout({id: 'pour', type: 'histoire', badge: 'POUR', mots: 60, consigne: "Sur CE MÊME sujet : les arguments d'un camp, tirés des TEXTES, attribués.", don: () => ({}), textes: TEXTES_POLEMIQUE});
  ajout({id: 'contre', type: 'histoire', badge: 'CONTRE', mots: 60, consigne: "Sur CE MÊME sujet : les arguments de l'autre camp, tirés des TEXTES, attribués. Sans trancher.", don: () => ({}), textes: TEXTES_POLEMIQUE});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question demande de choisir un camp sur cette polémique.', don: () => ({})});
} else if (PARTIE === 'mercato') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + " Le sujet : la rumeur de transfert la plus forte du jour, au conditionnel.", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_RUMEUR});
  ajout({id: 'la-rumeur', type: 'histoire', badge: 'MERCATO', mots: 100, consigne: "LA rumeur la plus forte des TEXTES, au CONDITIONNEL et attribuée (« selon … ») : quel joueur, quel club, à quelles conditions si c'est écrit. Jamais présentée comme un fait.", don: () => ({}), textes: TEXTES_RUMEUR});
  ajout({id: 'pourquoi', type: 'histoire', badge: 'POURQUOI LUI', mots: 65, consigne: "Sur CETTE MÊME rumeur : ce que ce joueur apporterait à ce club, d'après les TEXTES, au conditionnel.", don: () => ({classementsLeaders: leaders}), textes: TEXTES_RUMEUR});
  ajout({id: 'autres', type: 'histoire', badge: 'AUSSI SUR LE MARCHÉ', mots: 65, consigne: "Deux AUTRES rumeurs ou officialisations du jour, différentes de la première, chacune attribuée à sa source, au conditionnel pour les rumeurs.", don: () => ({}), textes: TEXTES_RUMEUR});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question : bonne ou mauvaise idée, ce transfert ?', don: () => ({})});
} else if (PARTIE === 'duel') {
  const n = new Map();
  for (const c of donnees.competitions) for (const r of c.resultats) for (const b of r.buts) if (!b.csc) { const k = `${b.joueur}|${b.equipe}|${c.nom}`; n.set(k, (n.get(k) ?? 0) + 1); }
  const b2 = [...n.entries()].map(([k, buts]) => { const [joueur, equipe, competition] = k.split('|'); return {joueur, equipe, competition, buts}; }).sort((a, b) => b.buts - a.buts || GRANDS_CLUBS.includes(b.equipe) - GRANDS_CLUBS.includes(a.equipe)).filter((x, i, t) => t.findIndex((y) => y.equipe === x.equipe) === i).slice(0, 2);
  top5Buteurs = b2;
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + ` Le sujet : le duel de la semaine entre ${b2.map((x) => x.joueur).join(' et ') || 'deux buteurs'}.`, don: () => ({duel: b2})});
  for (const [k, x] of b2.entries()) ajout({id: `joueur-${k + 1}`, type: 'histoire', badge: k ? 'EN FACE' : 'LE DUEL', mots: 75, consigne: `${x.joueur} (${x.equipe}) : ses buts des sept derniers jours (DONNÉES), dans quels matchs, et ce que disent les TEXTES sur lui s'ils en parlent (« selon … »).`, don: () => ({joueur: x, matchs: tousResultats.filter((m) => m.buts.some((b) => b.joueur === x.joueur)).map((m) => ({match: `${m.domicile} ${m.scoreD}-${m.scoreE} ${m.exterieur}`, buts: m.buts.filter((b) => b.joueur === x.joueur).map((b) => b.minute)}))}), textes: new RegExp(x.joueur.split(' ').at(-1), 'i')});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question : lequel des deux choisis-tu, et pourquoi ?', don: () => ({duel: b2})});
} else if (PARTIE === 'classements') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + ' Le sujet : ce qui a bougé en tête des cinq grands championnats.', don: () => ({periode: `du ${dateFr(donnees.debut)} au ${dateFr(fin)}`, aLaUne: sansButs(grandsMatchs.slice(0, 3))})});
  ajout({id: 'leaders', type: 'tops', badge: 'LES LEADERS', mots: 110, consigne: "Les leaders des 5 grands championnats : le leader, ses points, l'écart sur le deuxième, et le championnat le plus serré d'après les écarts.", don: () => ({leaders})});
  for (const c of [L, P].filter((x) => x?.classement?.length)) ajout({id: `${c.code}-classement`, type: 'classement', comp: c.code, badge: c.nom.toUpperCase(), mots: 70, consigne: `Le classement de la ${c.nom} : la course en tête (écart en points), puis la zone rouge, en quelques phrases.`, don: () => classementResume(c)});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question porte sur la course au titre la plus serrée.', don: () => ({leaders: leaders.map((l) => `${l.competition} : ${l.top[0].equipe}`)})});
} else if (PARTIE === 'chiffre') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + ' Le sujet : les chiffres les plus étonnants de la semaine ; la première phrase est un chiffre.', don: () => ({periode: `du ${dateFr(donnees.debut)} au ${dateFr(fin)}`})});
  ajout({id: 'chiffres', type: 'chiffres', badge: 'LES CHIFFRES', mots: 110, consigne: 'Les chiffres de la semaine dans les trois championnats donnés : plus gros écart, meilleure attaque, meilleure défense. Explique ce que chacun veut dire.', don: () => ({liga: chiffresDe(L), premierLeague: chiffresDe(P), ligue1: F && chiffresDe(F)})});
  ajout({id: 'buteurs', type: 'buteurs', badge: 'LES BUTEURS', mots: 70, consigne: 'Les meilleurs buteurs des sept derniers jours (buts de la période uniquement), dans l’ordre de la liste.', don: () => ({buteurs: buteursSemaine()})});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question porte sur le chiffre le plus étonnant.', don: () => ({})});
} else if (PARTIE === 'histoire-club') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + " Le sujet : UN grand club au cœur de l'actualité, et l'histoire derrière.", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_GRANDS});
  ajout({id: 'histoire', type: 'histoire', badge: "L'HISTOIRE", mots: 130, consigne: "UN grand club dont parlent les TEXTES : ce qui vient de se passer, puis le CONTEXTE qui l'explique (sa place au classement et son écart d'après les DONNÉES, sa série, ses choix), avec les sources (« selon … »).", don: () => ({classementsLeaders: leaders}), textes: TEXTES_GRANDS});
  ajout({id: 'suite', type: 'histoire', badge: 'ET MAINTENANT', mots: 70, consigne: "Sur CE MÊME club : ce qui peut se passer ensuite, prudemment, et son prochain match s'il est dans les DONNÉES (jour, heure GMT, compétition).", don: () => ({prochaines}), textes: TEXTES_GRANDS});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question porte sur ce club et le nomme.', don: () => ({})});
} else if (PARTIE === 'afrique') {
  ajout({id: 'intro', type: 'intro', mots: 40, consigne: INTRO_JOUR + " Le sujet : les joueurs et sélections africaines dont on parle aujourd'hui.", don: () => ({periode: `du ${dateFr(fin)}`}), textes: TEXTES_AFRIQUE});
  for (const [k, badge] of [[1, "L'AFRIQUE FOOT"], [2, 'AUSSI'], [3, 'ET ENCORE']]) ajout({id: `afrique-${k}`, type: 'histoire', badge, mots: k === 1 ? 90 : 65, consigne: `La nouvelle africaine numéro ${k} (un joueur africain en Europe, une sélection, la CAN, les Éperviers du Togo en priorité si les TEXTES en parlent), DIFFÉRENTE de celles déjà traitées, avec son POURQUOI et sa source (« selon … »).`, don: () => ({}), textes: TEXTES_AFRIQUE});
  ajout({id: 'fin', type: 'fin', mots: 40, consigne: FIN_JOUR + ' La question porte sur un joueur ou une sélection africaine de la vidéo.', don: () => ({})});
} else if (PARTIE === 'resultats') {
ajout({id: 'intro', type: 'intro', mots: 55, consigne: "Ouverture COURTE et percutante (environ 20 secondes, l'écran montre les scores). PREMIÈRE PHRASE : 3 à 7 mots chargés d'émotion sur le fait le plus fort, qui donnent envie de rester (ex. « Dortmund s'est effondré à Leipzig. »), SANS salut avant. Puis annonce le grand tour de la semaine du football européen (Liga, Premier League, Ligue 1, Serie A, Bundesliga et Ligue des champions quand il y a des matchs), OUVRE OBLIGATOIREMENT sur le fait le plus récent et le plus fort : le premier match de « aLaUne » (gros résultat d'aujourd'hui ou d'hier d'un grand club, avec le score), raconté avec énergie dès la première phrase après le salut ; puis cite rapidement un ou deux autres faits de « aLaUne » s'il y en a. Termine par une phrase qui lance le premier chapitre.", don: () => ({periode: `du ${dateFr(donnees.debut)} au ${dateFr(donnees.fin)}`, aLaUne: sansButs(aLaUne.length ? aLaUne : grandsMatchs.slice(0, 1)), grandsMatchs: sansButs(grandsMatchs.slice(0, 3)), leaders: leaders.map((l) => ({competition: l.competition, leader: l.top[0]}))})});
// Grands matchs : le cœur de l'émission. Chaque match arrive avec son contexte au classement (calculé, jamais inventé).
const rangDe = (code, equipe) => { const c = comp(code); const t = c?.classement.find((x) => x.equipe === equipe); return t ? {rang: t.rang, points: t.points, ecartLeader: c.classement[0].points - t.points} : null; };
const grands6 = grandsMatchs.slice(0, 6).map((m) => ({...m, contexte: {domicile: rangDe(m.code, m.domicile), exterieur: rangDe(m.code, m.exterieur)}}));
const dejaRaconte = new Set(grands6.map((m) => `${m.domicile}|${m.exterieur}|${m.date}`));
ajout({id: 'grands-matchs', type: 'resultats', badge: 'LES GRANDS MATCHS', mots: 430, consigne: "C'est le cœur de l'émission : prends le temps sur chacun des grands matchs de la liste, dans l'ordre (l'écran suit ta voix, match après match). Pour CHAQUE match : 1) le score et la compétition ; 2) comment le match a basculé, d'après les minutes des buts et les cartons rouges fournis (ouverture du score, retournement, but tardif) ; 3) les buteurs ; 4) ce que ça change, d'après « contexte » (rang, points, écart avec le leader) : utilise UNIQUEMENT ces chiffres, sans rien inventer. Raconte avec du rythme, comme un commentateur qui fait revivre le match.", don: () => ({resultats: sansButs(grands6).map((m, k) => ({...m, contexte: grands6[k].contexte}))}), liste: () => grands6});
// Championnats en bref : pas de buteurs, pas de match déjà raconté (sauf un élément nouveau sur l'équipe), les scores défilent à l'écran
for (const [c, nomBadge, plus] of [[L, 'LIGA', ''], [P, 'PREMIER LEAGUE', ''], [F, 'LIGUE 1', ' Dis un mot du PSG s\'il apparaît.'], [I, 'SERIE A', ''], [G, 'BUNDESLIGA', '']]) {
  if (!c?.resultats.length) continue;
  const liste = c.resultats.map((m) => ({...m, dejaRaconte: dejaRaconte.has(`${m.domicile}|${m.exterieur}|${m.date}`)}));
  ajout({id: `${c.code}-resultats`, type: 'bref', comp: c.code, badge: nomBadge, mots: 85, consigne: `Le reste de la ${c.nom} EN BREF, 3 ou 4 phrases au maximum. Les matchs « dejaRaconte » ont déjà été racontés : n'y reviens pas, sauf pour UN élément nouveau sur une de ces équipes (place au classement, écart). Résume les autres SANS citer de buteurs, en les regroupant (larges victoires, nuls, surprises) ; tous les scores défilent déjà à l'écran, inutile de tous les citer. Termine par le leader et ses points.${plus}`, don: () => ({resultats: liste.map(({domicile, exterieur, scoreD, scoreE, dejaRaconte}) => ({domicile, exterieur, scoreD, scoreE, dejaRaconte})), haut: classementResume(c).haut.slice(0, 3)}), liste: () => liste});
  if ((c === L || c === P) && c.classement.length) ajout({id: `${c.code}-classement`, type: 'classement', comp: c.code, badge: nomBadge, mots: 90, consigne: `Le classement de la ${c.nom} : la course en tête (écart en points), le groupe qui suit, puis la zone rouge, en quelques phrases. Parle des équipes dans l'ordre du tableau : l'écran suit ta voix.`, don: () => classementResume(c)});
}
ajout({id: 'leaders', type: 'tops', badge: 'LES LEADERS', mots: 80, consigne: "Fais le tour des leaders des 5 grands championnats : pour chacun, le leader, ses points, l'écart sur le deuxième. Termine par une phrase de comparaison (quel championnat est le plus serré, lequel est le plus déséquilibré, d'après les écarts fournis).", don: () => ({leaders})});
ajout({id: 'chiffres', type: 'chiffres', badge: 'LES CHIFFRES', mots: 80, consigne: 'Présente les chiffres de la semaine dans les trois championnats donnés : plus gros écart, meilleure attaque, meilleure défense. Compare les championnats.', don: () => ({liga: chiffresDe(L), premierLeague: chiffresDe(P), ligue1: F && chiffresDe(F)}).valueOf()});
ajout({id: 'buteurs', type: 'buteurs', badge: 'LES BUTEURS', mots: 75, consigne: 'Présente les meilleurs buteurs de la semaine, tous championnats confondus (nombre de buts de la semaine uniquement). Garde l\'ordre de la liste.', don: () => ({buteurs: buteursSemaine()})});
ajout({id: 'fin', type: 'fin', mots: 70, consigne: "Conclusion : résume en une phrase les deux grands enseignements de la semaine, annonce que demain matin sort « La semaine qui arrive » (les prochaines rencontres des grands clubs et les grosses affiches), invite à s'abonner à Coup d'Envoi, puis pose UNE QUESTION DE DÉBAT sur le grand sujet de la semaine, qui NOMME le club, le joueur ou l'entraîneur et où les gens ne seront pas d'accord (ex. « Dortmund doit-il changer d'entraîneur ? Dis-le en commentaire. »), au « tu », sans argent ni pari. Jamais de question vague (« Ton avis ? »).", don: () => ({leaders: leaders.map((l) => `${l.competition} : ${l.top[0].equipe}`)})});
} else {
ajout({id: 'intro', type: 'intro', mots: 55, consigne: "Ouverture COURTE et percutante de « La semaine qui arrive » (environ 20 secondes, l'écran montre les matchs). PREMIÈRE PHRASE : 3 à 7 mots chargés d'émotion sur l'enjeu le plus fort de la semaine (ex. « Semaine décisive pour le Real. »), SANS salut avant. Puis rappelle en UNE phrase le résultat le plus fort du week-end (premier match de « aLaUne », avec le score), puis annonce ce qui attend les grands clubs cette semaine (PSG, Real, Barça, Bayern, clubs anglais et italiens) : prochaines rencontres, grosses affiches, enjeux au classement. Termine par une phrase qui lance le premier chapitre.", don: () => ({aLaUne: sansButs(aLaUne.length ? aLaUne : grandsMatchs.slice(0, 1)), periode: `du ${dateFr(donnees.fin)} au ${dateFr(decalerJ(donnees.fin, 6))}`, affiches: affichesTop.slice(0, 3)})});
if (prochaines.length) ajout({id: 'prochaines', type: 'prochaines', badge: 'PROCHAINES RENCONTRES', mots: 170, consigne: "Pour chaque grand club de la liste (déjà triée par date), annonce sa prochaine rencontre : adversaire, compétition (championnat ou coupe), jour et heure GMT, à domicile ou à l'extérieur. Si « aujourdhui » est vrai, dis que c'est aujourd'hui. Garde l'ordre de la liste : l'écran suit ta voix. Ne dis rien du match au-delà des données.", don: () => ({prochaines})});
// Les autres affiches : sans les matchs des grands clubs déjà annoncés dans « prochaines rencontres »
const dejaAnnonce = new Set(prochaines.map((x) => `${x.aDomicile ? x.club : x.adversaire}|${x.aDomicile ? x.adversaire : x.club}|${x.date}`));
const autresAffiches = affichesTop.filter((a) => !dejaAnnonce.has(`${a.domicile}|${a.exterieur}|${a.date}`));
if (autresAffiches.length) ajout({id: 'agenda', type: 'agenda', badge: 'AUSSI CETTE SEMAINE', mots: 110, consigne: "EN BREF : les autres affiches de la semaine (liste fournie, dans l'ordre chronologique), SANS revenir sur les matchs des grands clubs déjà annoncés juste avant. Ne détaille pas chaque match : regroupe par jour, cite les deux ou trois plus intéressants avec l'heure GMT, et dis UN enjeu au maximum, d'après les classements fournis. Garde l'ordre de la liste : l'écran suit ta voix, jour après jour.", don: () => ({affiches: autresAffiches})});
ajout({id: 'enjeux', type: 'tops', badge: 'CE QUI SE JOUE', mots: 150, consigne: "Pour chacun des 5 grands championnats : qui est en tête, avec combien de points d'avance sur le deuxième, et ce que la semaine qui arrive peut changer (dis-le prudemment, sans pronostic ni pari). Termine par le championnat le plus serré d'après les écarts fournis.", don: () => ({leaders})});
ajout({id: 'histoire', type: 'histoire', badge: "L'HISTOIRE DE LA SEMAINE", mots: 160, consigne: "Choisis UNE histoire marquante dans les TEXTES (priorité : Real Madrid, FC Barcelone, PSG, Bayern ou un grand club anglais ou italien), reformule-la avec tes mots (traduis de l'espagnol si besoin), cite la source dans la phrase (« selon Marca », « d'après Foot Mercato »…), puis relie-la aux chiffres. Les puces de l'écran sont 3 faits courts.", don: () => ({classementsLeaders: leaders}), textes: /real madrid|barça|barcelona|psg|paris|bayern|manchester|liverpool|arsenal|inter|juventus|milan|marca|mundo|bbc|foot mercato|rmc/i});
ajout({id: 'fin', type: 'fin', mots: 70, consigne: "Conclusion : cite le match à ne pas manquer cette semaine (le plus gros de la liste d'affiches), invite à s'abonner à Coup d'Envoi, puis pose UNE QUESTION DE DÉBAT sur ce match, qui nomme les deux clubs ou un joueur et où les gens ne seront pas d'accord (ex. « Mbappé ou Raphinha, qui fera la différence samedi ? Dis-le en commentaire. »), au « tu », sans score à parier, sans argent. Donne rendez-vous dimanche soir pour « Le grand tour » des résultats, où on regardera qui avait vu juste. Souhaite une bonne semaine de foot.", don: () => ({affiches: affichesTop.slice(0, 3)})});
}
const CHAPITRES = CH;

// La voix lit environ 3 mots par seconde : 9 à 10 minutes demandent ~1 800 mots (Gemini écrit un peu moins que la cible)
// résultats : ~8 min 30 ; avant : ~4 min 30
CHAPITRES.forEach((c) => { c.mots = Math.round(c.mots * (QUOTIDIEN ? 1.1 : PARTIE === 'avant' ? 1.1 : 1.26)); });

// ---------- Mémoire : ne pas répéter une semaine sur l'autre ----------
const mots = (t) => new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 4));
const anciens = fs.readdirSync(path.join(racine, 'data')).filter((f) => /^(hebdo-(script|avant)|paysage)-\d{4}-\d{2}-\d{2}\.json$/.test(f) && f !== path.basename(sortie))
  .flatMap((f) => { try { return JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')).chapitres.filter((c) => c.type === 'histoire').map((c) => mots(c.voix)); } catch { return []; } });
const repete = (voix) => { const a = mots(voix); return anciens.some((b) => { const m = Math.min(a.size, b.size); return m >= 8 && [...a].filter((w) => b.has(w)).length / m > 0.5; }); };

// ---------- Gemini ----------
const MODELES = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
const SCHEMA = {type: 'object', properties: {voix: {type: 'string'}, titre: {type: 'string'}, puces: {type: 'array', items: {type: 'string'}}}, required: ['voix', 'titre', 'puces']};
const REGLES = `RÈGLE ABSOLUE : jamais de tiret cadratin (« — » ou « – ») dans aucun texte ; utilise une virgule, un point ou deux-points.
Tu es la voix de « Coup d'Envoi », une chaîne de football en français. Tu écris UN chapitre d'une vidéo de ${QUOTIDIEN ? '2 minutes 30' : '10 minutes'}.
RÈGLES STRICTES :
- PRÉCISION : chaque match À VENIR cité se donne avec son jour, son heure GMT et sa compétition. Chaque grand club cité (Real, Barça, PSG, City, Liverpool, Arsenal, Bayern, Inter, Juventus, Milan, OM…) reçoit au moins un fait concret tiré des données : sa place et ses points, l'écart avec le leader, son dernier score ou son buteur. Jamais de généralité vide (« il est en forme ») sans le chiffre qui la prouve.
- Texte ORAL fait pour être lu à voix haute : phrases courtes (25 mots maximum), ton posé, passionné mais neutre et respectueux. Pas d'émojis, pas de listes, pas de markdown, pas de parenthèses.
- Utilise UNIQUEMENT les faits des DONNÉES (et des TEXTES pour les chapitres d'histoire). N'invente aucun chiffre, aucun score, aucun joueur, aucune date. Tout nombre que tu écris doit figurer dans les données.
- Pas de paris, de cotes, de bookmakers, de pronostic chiffré. Pas de rumeur sur la vie privée, pas d'insulte, pas de politique.
- Ne dis « meilleure attaque », « meilleure défense » ou « leader » que si les DONNÉES l'indiquent explicitement (champ records, rang 1). Ne compare jamais deux équipes sans les deux chiffres dans les données.
- Explique le « pourquoi » (écarts, dynamique, séries) à partir des chiffres : c'est une analyse, pas une lecture de tableau.
- ANALYSE : au moins deux fois dans le chapitre, une lecture du match dite NATURELLEMENT, comme un consultant à la télé qui affirme ce qu'il voit (ex. « Le Barça a gagné ce match dans les airs : trois buts de la tête sur centre. »). JAMAIS de formule d'opinion (« pour moi », « selon moi », « à mon avis », « je pense », « je trouve », « je retiens », « ce que je retiens »), argumentée par les faits : ce qui fait la différence, le joueur clé, ce que ça annonce. Un vrai point de vue, respectueux, sans fait nouveau ni pronostic chiffré.
- Ne recopie jamais une phrase d'un article : reformule avec tes mots et cite la source (« selon … »).
- Toujours « tu », JAMAIS « vous », « votre », « abonnez-vous » (dis « abonne-toi »).
- LE POURQUOI, TOUJOURS : une décision, une sanction, une mise à l'écart, un départ, une blessure, une polémique s'annonce AVEC SA CAUSE tirée des TEXTES. Si la raison n'y est pas, ne prends pas ce sujet.
- RUMEUR de transfert : au conditionnel et attribuée (« le Barça suivrait…, selon RMC »). Jamais présentée comme un fait.
- Uniquement le foot à onze masculin des clubs : pas de futsal, de jeunes, de réserve, de féminines, d'autre sport.
- DU CONCRET, PAS DES ADJECTIFS. MOTS INTERDITS : « démonstration », « machine », « inarrêtable », « impressionnant », « en beauté », « véritable », « une victoire qui », « sans appel ». Pas de phrase creuse ni de remplissage.
- Écris les nombres en chiffres, les heures en « heure GMT ». Les noms de clubs comme dans les données.
- Les puces : 2 à 4 faits très courts (60 caractères maximum chacun) affichés à l'écran, tous issus des données. Le titre : 40 caractères maximum, sans point.
- Réponds en JSON : {"voix": "...", "titre": "...", "puces": ["..."]}.`;

const appeler = async (modele, consigne) => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': cle},
    body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {temperature: 0.5, maxOutputTokens: 16384, responseMimeType: 'application/json', responseJsonSchema: SCHEMA}}),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${modele} ${r.status} : ${j.error?.message?.slice(0, 120) ?? ''}`);
  return JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
};
// Sensible à la casse : « Paris » (PSG, Paris FC) reste autorisé ; seuls les mots de paris en minuscules sont refusés
const MOTS_INTERDITS = /\b(parier|parie|pariez|paris sportifs?|pari|paris en ligne|bookmakers?|cotes?|pronostics?|mises?)\b/;
const verifier = (ch, rep, ctx, essai) => {
  const pb = [];
  const n = rep.voix.trim().split(/\s+/).length;
  const bas = essai < 6 ? 0.8 : 0.65;
  if (n < ch.mots * bas) pb.push(`trop court (${n} mots, cible ${ch.mots})`);
  if (n > ch.mots * 1.4) pb.push(`trop long (${n} mots, cible ${ch.mots})`);
  if (MOTS_INTERDITS.test(rep.voix)) pb.push('mot interdit (paris/cotes)');
  if (/\b(vous|votre|vos|abonnez|dites-moi|dites|donnez)\b/i.test(rep.voix)) pb.push('vouvoiement interdit : toujours « tu »');
  if (/pour moi|à mon avis|selon moi|je pense|je trouve|je retiens|ce qui me frappe|je crois/i.test(rep.voix)) pb.push('formule d’opinion interdite : dis l’analyse directement');
  const cliche = rep.voix.match(/démonstration|\bmachine\b|inarrêtable|impressionnant|en beauté|\bvéritable\b|une victoire qui|de main de maître|sans appel/i);
  if (cliche && essai < 8) pb.push(`cliché interdit : « ${cliche[0]} »`);
  // Une rumeur de transfert au conditionnel ; une décision ou une polémique avec sa raison
  for (const phrase of rep.voix.split(/(?<=[.!?])\s+/)) {
    if (/\b(suit de (tr[eè]s )?pr[eè]s|piste|cible|s'int[ée]resse|courtise|dans le viseur|sur les traces|veut recruter)\b/i.test(phrase) && !/(rait|raient)\b|selon|d'apr[eè]s/i.test(phrase)) pb.push(`rumeur sans conditionnel : « ${phrase.slice(0, 60)}… »`);
    if (/mise à l'écart|mis à l'écart|écarté|sanction|suspendu|limogé|polémique|clash|recadr/i.test(phrase) && !/parce qu|\bcar\b|après (son|sa|ses|un|une|le|la|les|avoir)|à cause|en raison|pour avoir|suite à|:/i.test(phrase)) pb.push(`dis pourquoi : « ${phrase.slice(0, 60)}… »`);
  }
  // L'ouverture saisit en deux secondes : une première phrase courte
  if (ch.id === 'intro' && essai < 8) { const premiere = rep.voix.trim().split(/[.!?…]/)[0].trim().split(/\s+/).length; if (premiere > 10) pb.push(`première phrase trop longue (${premiere} mots) : 3 à 7 mots qui saisissent`); }
  // La question de fin est un débat qui nomme quelqu'un
  if (ch.id === 'fin' && essai < 8) {
    const q = rep.voix.split(/(?<=[.!])\s+/).find((x) => x.includes('?')) ?? '';
    if (!q || !/[A-ZÉ][a-zéèëïç]{2,}/.test(q.replace(/^[^ ]+ /, '')) || /ton avis \?|qu'en penses-tu \?|qui sera champion \?/i.test(q)) pb.push('question de fin trop vague : un débat qui nomme le club ou le joueur');
  }
  // L'ouverture doit parler du fait le plus récent : le premier match « à la une » (une équipe + son score) dans les 3 premières phrases
  if (ch.id === 'intro' && aLaUne.length && ['resultats', 'journal', 'match'].includes(PARTIE) && essai < 10) {
    const m = aLaUne[0]; const debut = rep.voix.split(/(?<=[.!?])\s+/).slice(0, 3).join(' ');
    const court = (x) => x.replace(/^(FC|AC|AS|SC|TSG|Real|Stade)\s+/i, '').split(' ')[0];
    const equipe = [m.domicile, m.exterieur].some((x) => debut.includes(x) || debut.includes(court(x)));
    const LETTRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
    const motsDebut = debut.toLowerCase().split(/[^0-9a-zàâçéèêëîïôûùüÿ]+/);
    const score = [m.scoreD, m.scoreE].some((x) => motsDebut.includes(String(x)) || motsDebut.includes(LETTRES[x]));
    if (!equipe || !score)
      pb.push(`l'ouverture ne commence pas par ${m.domicile} ${m.scoreD}-${m.scoreE} ${m.exterieur}`);
  }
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
// Mode essai (HEBDO_TEST=1) : voix simple construite depuis les données, sans Gemini (pour contrôler les visuels)
const voixEssai = (ch, d) => {
  const lst = d.resultats?.map((m) => `${m.domicile} ${m.scoreD}, ${m.exterieur} ${m.scoreE}.`) ?? d.haut?.concat(d.bas).map((t) => `${t.equipe} avec ${t.points} points.`) ?? d.leaders?.map((l) => `${l.competition ?? ''} ${l.top?.[0]?.equipe ?? ''}.`) ?? d.prochaines?.map((x) => `${x.club} contre ${x.adversaire}.`) ?? d.affiches?.map((x) => `${x.domicile} contre ${x.exterieur}.`) ?? d.buteurs?.map((b) => `${b.joueur}.`) ?? ['Texte de contrôle pour mesurer la mise en page.'];
  return lst.join(' ');
};
for (const ch of CHAPITRES) {
  if (process.env.HEBDO_TEST) {
    const d = ch.don();
    resultat.push({id: ch.id, type: ch.type, comp: ch.comp, badge: ch.badge, titre: `Titre ${ch.id}`, puces: ['Premier fait de contrôle', 'Deuxième fait de contrôle', 'Troisième fait'], voix: voixEssai(ch, d), source: 'ESPN', donnees: ch.liste ? {...d, resultats: ch.liste()} : d});
    continue;
  }
  const d = ch.don();
  const donneesTexte = JSON.stringify(d);
  const textes = ch.textes ? texteCand(ch.textes) : '';
  const ctx = `${donneesTexte}\n${textes}`;
  const precedent = (resultat.at(-1) ? `\nCHAPITRE PRÉCÉDENT (pour l'enchaînement, ne le répète pas) : ${resultat.at(-1).voix.slice(-220)}` : '')
    + (resultat.some((c) => c.type === 'histoire') ? `\nSUJETS DÉJÀ TRAITÉS DANS CETTE VIDÉO : ${resultat.filter((c) => c.type === 'histoire').map((c) => `${c.titre} (${c.voix.slice(0, 90)}…)`).join(' ; ')}` : '');
  const consigne = `${REGLES}\n\nCHAPITRE : ${ch.id} — ${ch.consigne}\nLONGUEUR : environ ${ch.mots} mots de voix.${precedent}${['intro', 'grands-matchs', 'enjeux', 'histoire', 'fin'].includes(ch.id) ? blocCommentaires() : ''}\n\nDONNÉES (JSON) :\n${donneesTexte}${textes ? `\n\nTEXTES (source | titre | résumé) :\n${textes}` : ''}`;
  let rep = null, derniere = null, reserve = null;
  for (let essai = 0; essai < 10 && !rep; essai++) {
    const modele = MODELES[essai % MODELES.length];
    try {
      const r = await appeler(modele, consigne);
      const pb = verifier(ch, r, ctx, essai);
      if (pb.length) {
        console.warn(`⚠ ${ch.id} (${modele}) : ${pb.join(' ; ')}`); derniere = r;
        // Seul défaut « trop court » : on le garde en réserve (le plus long), utilisé si rien de mieux ne vient
        if (pb.every((x) => x.startsWith('trop court')) && (!reserve || r.voix.split(/\s+/).length > reserve.voix.split(/\s+/).length)) reserve = r;
        continue;
      }
      rep = r;
    } catch (e) { console.warn(`⚠ ${ch.id} : ${e.message}`); await new Promise((r) => setTimeout(r, 5000 + essai * 2000)); }
  }
  if (!rep && reserve) { console.warn(`⚠ ${ch.id} : version plus courte gardée (${reserve.voix.split(/\s+/).length} mots)`); rep = reserve; }
  if (!rep) { console.error(`Chapitre « ${ch.id} » impossible à écrire correctement.`); if (derniere) fs.writeFileSync(sortie.replace('.json', '-refuse.json'), JSON.stringify(derniere, null, 2)); process.exit(1); }
  const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nomCourt = (src) => src.replace(/\s*\(.*\)/, '').trim();
  const citees = [...new Set(candidats.map((x) => x.source))].filter((src) => new RegExp(`(?<![\\p{L}\\d])${echapper(nomCourt(src))}(?![\\p{L}\\d])`, 'u').test(rep.voix));
  const source = ch.type === 'histoire' ? ([...new Set(citees.map(nomCourt))].join(', ') || 'Presse') : 'ESPN';
  resultat.push({id: ch.id, type: ch.type, comp: ch.comp, badge: ch.badge, titre: rep.titre.replace(/[.]$/, ''), puces: (rep.puces ?? []).slice(0, 4), voix: rep.voix.trim(), source, donnees: ch.liste ? {...d, resultats: ch.liste()} : d});
  console.log(`✔ ${ch.id} : ${rep.voix.trim().split(/\s+/).length} mots`);
}
const mots_total = resultat.reduce((s, c) => s + c.voix.split(/\s+/).length, 0);
console.log(`Total : ${mots_total} mots (≈ ${(mots_total / 2.4 / 60).toFixed(1)} min de voix)`);
// Titre YouTube : le fait le plus récent et le plus fort (score), c'est lui qui donne envie de cliquer
const noms = {'Paris Saint-Germain': 'PSG', 'Internazionale': 'Inter', 'Bayern Munich': 'Bayern', 'Barcelona': 'Barça', 'Marseille': 'OM', 'Manchester City': 'Man City', 'Manchester United': 'Man United'};
const nc = (x) => noms[x] ?? x;
const grosseAffiche = [...affichesTop].sort((a, b) => b.importance - a.importance).slice(0, 2);
// Un résultat raconté du point de vue du grand club : « Barça gagne 3-0 contre la Real Sociedad », « Dortmund tombe 2-0 à Leipzig »
const recit = (m) => {
  const dGros = GRANDS_CLUBS.includes(m.domicile) || /Dortmund|Atlético|Chelsea|Tottenham|Napoli|Marseille|Leverkusen|Newcastle|United/.test(m.domicile);
  const eGros = GRANDS_CLUBS.includes(m.exterieur) || /Dortmund|Atlético|Chelsea|Tottenham|Napoli|Marseille|Leverkusen|Newcastle|United/.test(m.exterieur);
  const [club, autre, pour, contre, dom] = !dGros && eGros ? [m.exterieur, m.domicile, m.scoreE, m.scoreD, false] : [m.domicile, m.exterieur, m.scoreD, m.scoreE, true];
  if (pour > contre) return `${nc(club)} gagne ${pour}-${contre} ${dom ? 'contre' : 'chez'} ${nc(autre)}`;
  if (pour < contre) return `${nc(club)} tombe ${pour}-${contre} ${dom ? 'contre' : 'chez'} ${nc(autre)}`;
  return `${nc(club)} accroché ${pour}-${contre} par ${nc(autre)}`;
};
const hook = PARTIE === 'avant' && grosseAffiche.length ? grosseAffiche.map((m) => `${nc(m.domicile)} - ${nc(m.exterieur)}`).join(', ') : aLaUne.length ? aLaUne.slice(0, 2).map(recit).join(', ') : resultat[0].titre;
const EMISSIONS = {journal: ['LE JOURNAL', 'DU SOIR'], match: ['LE MATCH', 'RACONTÉ'], dossier: ['LE DOSSIER', 'DU JOUR'], top5: ['LE TOP 5', 'DES BUTEURS'], programme: ['DEMAIN', 'AU PROGRAMME'],
  actu: ["L'ACTU", 'DU JOUR'], loupe: ['LE JOUEUR', 'À LA LOUPE'], polemique: ['LA', 'POLÉMIQUE'], mercato: ['LE MERCATO', 'EXPLIQUÉ'], duel: ['LE DUEL', 'DE LA SEMAINE'], classements: ['LES', 'CLASSEMENTS'], chiffre: ['LES CHIFFRES', 'QUI ÉTONNENT'], 'histoire-club': ["L'HISTOIRE", 'DU JOUR'], afrique: ["L'AFRIQUE", 'FOOT']};
const nomEmission = (x) => ({journal: 'Le journal du soir', match: 'Le match raconté', dossier: 'Le dossier du jour', top5: 'Le top 5 des buteurs', programme: 'Demain au programme',
  actu: "L'actu du jour", loupe: 'Le joueur à la loupe', polemique: 'La polémique', mercato: 'Le mercato expliqué', duel: 'Le duel de la semaine', classements: 'Les classements', chiffre: 'Les chiffres qui étonnent', 'histoire-club': "L'histoire du jour", afrique: "L'Afrique foot"})[x];
const accrocheJour = () => {
  if (PARTIE === 'journal' && duJour.length) return duJour.slice(0, 2).map(recit).join(', ');
  if (PARTIE === 'match') return recit(duJour[0]);
  if (PARTIE === 'duel' && top5Buteurs.length === 2) return `${top5Buteurs[0].joueur} ou ${top5Buteurs[1].joueur}, le duel de la semaine`;
  if (PARTIE === 'top5') { const b = top5Buteurs[0]; const b2 = top5Buteurs[1]; return b ? (b2?.buts === b.buts ? `${b.joueur} et ${b2.joueur}, ${b.buts} buts en 7 jours` : `${b.joueur} en tête, ${b.buts} buts en 7 jours`) : resultat[0].titre; }
  if (PARTIE === 'programme' && affichesDemain.length) return affichesDemain.slice(0, 2).map((m) => `${nc(m.domicile)} - ${nc(m.exterieur)}`).join(', ');
  return (resultat.find((c) => c.type === 'histoire') ?? resultat[0]).titre;
};
const script = QUOTIDIEN
  ? {date: fin, edition: 'paysage', partie: PARTIE, emission: EMISSIONS[PARTIE], finLignes: ['À DEMAIN', "SUR COUP D'ENVOI"], statut: 'a_valider', debut: donnees.debut, fin,
    titreYoutube: `${accrocheJour()} | ${nomEmission(PARTIE)} (${dateFr(fin)})`.slice(0, 100), chapitres: resultat}
  : PARTIE === 'avant'
  ? {date: fin, edition: 'hebdo-avant', partie: 'avant', statut: 'a_valider', debut: fin, fin: decalerJ(fin, 6),
    titreYoutube: `${hook} | La semaine qui arrive (${new Date(`${fin}T12:00:00Z`).getUTCDate()}-${dateFr(decalerJ(fin, 6))})`.slice(0, 100), chapitres: resultat}
  : {date: fin, edition: 'hebdo', partie: 'resultats', statut: 'a_valider', debut: donnees.debut, fin: donnees.fin,
    titreYoutube: `${hook} | Le grand tour du foot européen (${dateFr(fin)})`.slice(0, 100), chapitres: resultat};
// Pas de tiret cadratin : remplacé par une virgule dans tous les textes
const sansTiret = (v) => typeof v === 'string' ? v.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ') : Array.isArray(v) ? v.map(sansTiret) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansTiret(x)])) : v;
fs.writeFileSync(sortie, JSON.stringify(sansTiret(script), null, 2));
console.log(`→ ${sortie}`);
