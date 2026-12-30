// Résultats récents et affiches à venir dans les grands championnats ET les coupes (données ESPN, sans clé).
// Les matchs les plus PROCHES dans le temps passent devant, puis les gros clubs ; les surprises sont repérées.
// Usage : node scripts/matchs.mjs [AAAA-MM-JJ[-edition]]  → data/matchs-ID.json
import {rafraichirClassement} from './classement-frais.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {detailMatch} from './detail-match.mjs';
import {COMPETITIONS, GROS} from './competitions.mjs';
import {lireAvecCache, bilan, menageCache} from './espn.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const MYTHIQUES = ['Real Madrid', 'Barcelona', 'Paris Saint-Germain', 'Manchester City', 'Liverpool', 'Bayern Munich', 'Arsenal'];
const ajouter = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replaceAll('-', ''); };
// Heure de référence : maintenant si on fabrique la vidéo du jour, sinon l'heure de l'édition demandée
const HEURE_ED = {matin: 6, midi: 12, soir: 22}[id.slice(11)] ?? 6;
const maintenant = date === new Date().toISOString().slice(0, 10) ? Date.now() : new Date(`${date}T${String(HEURE_ED).padStart(2, '0')}:00:00Z`).getTime();
// Seulement les jours utiles à l'édition (avant : 6 jours x 14 compétitions = 84 requêtes d'un coup, ESPN finissait par refuser)
const EDITION = id.slice(11) || 'matin';
const JOURS_LUS = EDITION === 'soir' ? [0] : [0, 1, 2];
const AUJOURDHUI = new Date().toISOString().slice(0, 10).replaceAll('-', '');

// Un jour passé dont tous les matchs sont terminés ne changera plus : il est gardé dans data/cache-espn/
const lire = async (code, jour) => {
  const r = await lireAvecCache(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${jour}`, `sb-${code}-${jour}`,
    (j) => jour < AUJOURDHUI && (j.events ?? []).every((e) => e.status?.type?.completed === true || e.status?.type?.state === 'post'));
  return r.json?.events ?? [];
};
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const texteQuand = (iso) => { const d = new Date(iso); return `${JOURS[d.getUTCDay()]} · ${String(d.getUTCHours())}h${String(d.getUTCMinutes()).padStart(2, '0')} GMT`; };
const FORME = {W: 'V', D: 'N', L: 'D'}; // victoire, nul, défaite
// Classement : gardé pour la journée le matin et à midi ; le soir il est relu (les matchs du jour l'ont changé)
const classement = async (code) => {
  {
    const r = await lireAvecCache(`https://site.api.espn.com/apis/v2/sports/soccer/${code}/standings`, `st-${code}-${date.replaceAll('-', '')}`, (j) => EDITION !== 'soir' && (j.children?.[0]?.standings?.entries?.length ?? 0) > 0);
    if (!r.ok) return [];
    const st = (e, n) => Number(e.stats.find((x) => x.name === n)?.value ?? 0);
    const table = (r.json.children?.[0]?.standings?.entries ?? []).map((e) => ({equipe: e.team.displayName, rang: st(e, 'rank'), points: st(e, 'points'), joues: st(e, 'gamesPlayed')})).sort((a, b) => a.rang - b.rang);
    // le classement ESPN est en retard après les matchs du soir : corrigé avec le bilan du tableau des scores
    const hier = new Date(Date.parse(`${date}T12:00:00Z`) - 86400000).toISOString().slice(0, 10).replaceAll('-', '');
    return rafraichirClassement(table, [...await lire(code, hier), ...await lire(code, date.replaceAll('-', ''))]);
  }
};
// Contexte d'une équipe : place, points, écart avec le leader (ou avance sur le 2e), forme sur 5 matchs, bilan V-N-D
const contexte = (t, table) => {
  const l = table.find((x) => x.equipe === t.team.displayName);
  const ecart = l ? (l.rang === 1 ? `leader, ${l.points - (table[1]?.points ?? l.points)} points d'avance sur ${table[1]?.equipe}` : `à ${table[0].points - l.points} points du leader ${table[0].equipe}`) : null;
  return {
    ...(l ? {rang: l.rang, points: l.points, joues: l.joues, ecart} : {}),
    ...(t.form ? {forme: [...t.form].map((c) => FORME[c] ?? c).join('')} : {}),
    ...(t.records?.[0]?.summary ? {bilan: t.records[0].summary} : {}),
  };
};
// Surprise : un grand club battu ou tenu en échec par une équipe hors des grands, ou par une équipe bien moins classée
const surprise = (a, b, sa, sb, cA, cB) => {
  for (const [g, p, sg, sp, cg, cp] of [[a, b, sa, sb, cA, cB], [b, a, sb, sa, cB, cA]]) {
    const nomG = g.team.displayName, nomP = p.team.displayName;
    if (!GROS.includes(nomG) || sg > sp) continue;
    const plusFaible = !GROS.includes(nomP) || (cg.rang && cp.rang && cp.rang - cg.rang >= 8);
    if (!plusFaible) continue;
    return sg < sp ? `${nomG} battu par ${nomP}` : `${nomG} tenu en échec par ${nomP}`;
  }
  return null;
};
// Proximité : ce qui vient de se jouer et ce qui se joue aujourd'hui passent avant les matchs lointains
// (un petit match proche ne passe pas devant un grand club du lendemain)
const bonusProche = (quand, fini, fort) => {
  const h = (new Date(quand).getTime() - maintenant) / 3600e3;
  const k = fort ? 1 : 0.35;
  if (fini) return Math.round((h > -30 ? 12 : h > -54 ? 4 : 0) * k);
  return Math.round((h < 30 ? 12 : h < 54 ? 5 : 0) * k);
};

const sortie = [];
const vus = new Set();
// Les classements d'abord : ils disent aussi qui est en première division (utile pour repérer un exploit en coupe)
const TABLES = Object.fromEntries(await Promise.all(COMPETITIONS.filter(([c]) => /\.1$/.test(c)).map(async ([c]) => [c, await classement(c)])));
const ELITE = new Set(Object.values(TABLES).flat().map((x) => x.equipe));
const exploitCoupe = (a, b, sa, sb, note) => {
  const cite = (t) => new RegExp(t.team.displayName.split(' ')[0], 'i').test(note ?? '');
  const gagnant = sa > sb ? a : sb > sa ? b : cite(a) ? a : cite(b) ? b : null;
  if (!gagnant) return null;
  const perdant = gagnant === a ? b : a;
  return ELITE.has(perdant.team.displayName) && !ELITE.has(gagnant.team.displayName) ? `${perdant.team.displayName} éliminé par ${gagnant.team.displayName}, un club de division inférieure` : null;
};
await Promise.all(COMPETITIONS.map(async ([code, nom, poids]) => {
  const coupe = !/\.1$/.test(code);
  const table = TABLES[code] ?? [];
  const jours = await Promise.all(JOURS_LUS.map((n) => lire(code, ajouter(date, n))));
  for (const e of jours.flat()) {
    if (vus.has(e.id)) continue; vus.add(e.id);
    const etat = e.status?.type?.state; // pre | in | post
    const fini = e.status?.type?.completed === true;
    if (etat === 'in' || (!fini && etat === 'post')) continue; // en cours, reporté ou annulé
    const h = (new Date(e.date).getTime() - maintenant) / 3600e3;
    if (fini ? h < -54 : h < 0 || h > 78) continue; // résultats des ~2 derniers jours, affiches des ~3 prochains
    const c = e.competitions?.[0]; const [a, b] = c?.competitors ?? [];
    if (!a || !b) continue;
    const cD = contexte(a, table), cE = contexte(b, table);
    const nb = [a, b].filter((t) => GROS.includes(t.team.displayName)).length;
    const surp = fini ? surprise(a, b, Number(a.score), Number(b.score), cD, cE) ?? (coupe && !code.startsWith('uefa') ? exploitCoupe(a, b, Number(a.score), Number(b.score), c.notes?.[0]?.headline) : null) : null;
    sortie.push({genre: fini ? 'resultat' : 'affiche', competition: nom, quand: e.date, quandTexte: texteQuand(e.date), domicile: a.team.displayName, exterieur: b.team.displayName,
      codeD: a.team.abbreviation, codeE: b.team.abbreviation, couleurD: a.team.color ? `#${a.team.color}` : null, couleurE: b.team.color ? `#${b.team.color}` : null,
      ...(fini ? {scoreD: Number(a.score), scoreE: Number(b.score)} : {}),
      ...(c.notes?.[0]?.headline ? {tour: c.notes[0].headline} : {}),
      ...(fini && a.shootoutScore != null ? {tab: `${a.shootoutScore}-${b.shootoutScore} aux tirs au but`} : {}),
      stade: c.venue?.fullName ?? null, ville: c.venue?.address?.city ?? null, contexteD: cD, contexteE: cE, gros: nb > 0,
      ...(surp ? {surprise: surp} : {}),
      ...(fini ? {buteurs: (c.details ?? []).filter((d) => d.scoringPlay).map((d) => `${d.athletesInvolved?.[0]?.displayName ?? '?'} ${d.clock?.displayValue ?? ''}${d.penaltyKick ? ' (pen.)' : ''}${d.ownGoal ? ' (csc)' : ''} pour ${d.team?.id === a.team.id ? a.team.displayName : b.team.displayName}`)} : {}),
      importance: poids + nb * 4 + [a, b].filter((t) => MYTHIQUES.includes(t.team.displayName)).length * 3 + bonusProche(e.date, fini, nb > 0 || !!surp) + (surp ? 8 : 0),
      _code: code, _id: e.id});
  }
}));
sortie.sort((x, y) => y.importance - x.importance || (x.genre === 'resultat' ? y.quand.localeCompare(x.quand) : x.quand.localeCompare(y.quand)));
const varie = (liste, n) => { const compte = {}; return liste.filter((m) => m.gros || m.surprise || (compte[m.competition] = (compte[m.competition] ?? 0) + 1) <= 3).slice(0, n); };
// Chaque édition a son périmètre : le matin fait le point (résultats récents et matchs à venir),
// midi parle UNIQUEMENT des matchs du jour, le soir fait le récap UNIQUEMENT des matchs joués aujourd'hui.
const edition = id.slice(11) || 'matin';
const duJour = (m) => m.quand.slice(0, 10) === date;
let garde;
if (edition === 'midi') {
  let affiches = sortie.filter((m) => m.genre === 'affiche' && duJour(m));
  if (!affiches.length) { // pas de match aujourd'hui : le prochain jour de matchs
    const prochainJour = sortie.filter((m) => m.genre === 'affiche').map((m) => m.quand.slice(0, 10)).sort()[0];
    affiches = sortie.filter((m) => m.genre === 'affiche' && m.quand.slice(0, 10) === prochainJour);
  }
  garde = varie(affiches, 12);
} else if (edition === 'soir') {
  garde = varie(sortie.filter((m) => m.genre === 'resultat' && duJour(m)), 14);
} else {
  // matin : le programme (les résultats ont déjà été racontés la veille au soir)
  garde = varie(sortie.filter((m) => m.genre === 'affiche'), 14);
}
// Le soir : on creuse les plus gros matchs du jour (frise des buts, passeurs, cartons rouges, stats, compositions)
if (edition === 'soir') {
  await Promise.all(garde.slice(0, 6).map(async (m) => {
    const d = await detailMatch(m._code, m._id);
    if (!d) return;
    Object.assign(m, d);
    m.stats = d.statsNum.possession ? [`possession ${d.statsNum.possession.join('-')}`, d.statsNum.tirs ? `tirs ${d.statsNum.tirs.join('-')}` : null, d.statsNum.cadres ? `tirs cadrés ${d.statsNum.cadres.join('-')}` : null, d.statsNum.arrets ? `arrêts ${d.statsNum.arrets.join('-')}` : null].filter(Boolean) : [];
  }));
}
// Classement (championnats) : les 5 premiers et les deux équipes, pour la scène « classement »
for (const m of garde) {
  const t = TABLES[m._code];
  if (t?.length) m.classement = t.filter((l, i) => i < 5 || [m.domicile, m.exterieur].includes(l.equipe)).map((l) => ({rang: l.rang, equipe: l.equipe, points: l.points, joues: l.joues}));
}
for (const m of garde) { delete m._code; delete m._id; }
fs.writeFileSync(path.join(racine, 'data', `matchs-${id}.json`), JSON.stringify(garde, null, 2));
// État de l'accès à ESPN : un refus n'est pas « aucun match » (lu par la rédaction et affiché dans le journal)
const b = bilan();
fs.writeFileSync(path.join(racine, 'data', `espn-etat-${id}.json`), JSON.stringify({...b, quand: new Date().toISOString()}, null, 2));
menageCache(date);
console.log(`ESPN : ${b.requetes} requêtes, ${b.cache} lues en mémoire, ${b.refus} refus (${JSON.stringify(b.codes)})${b.bloque ? ' : BLOQUÉ, données de matchs indisponibles' : b.partiel ? ' : données INCOMPLÈTES' : ''}`);
if (b.partiel && process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ⚠ ESPN a refusé ${b.refusesFinal} demande(s) sur ${b.demandes}${b.bloque ? ' : vidéo faite sur les articles seulement' : ''}\n`);
if (b.partiel) console.log(`::warning::ESPN a refusé ${b.refusesFinal} demande(s) sur ${b.demandes}`);
console.log(`${garde.filter((m) => m.genre === 'resultat').length} résultats (${garde.filter((m) => m.surprise).length} surprises), ${garde.filter((m) => m.genre === 'affiche').length} affiches → data/matchs-${id}.json`);
