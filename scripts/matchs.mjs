// Résultats récents et affiches à venir dans les grands championnats ET les coupes (données ESPN, sans clé).
// Les matchs les plus PROCHES dans le temps passent devant, puis les gros clubs ; les surprises sont repérées.
// Usage : node scripts/matchs.mjs [AAAA-MM-JJ[-edition]]  → data/matchs-ID.json
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const COMPETITIONS = [
  ['uefa.champions', 'Ligue des champions', 10], ['fra.1', 'Ligue 1', 8], ['eng.1', 'Premier League', 9], ['esp.1', 'Liga', 9],
  ['ita.1', 'Serie A', 7], ['ger.1', 'Bundesliga', 7], ['uefa.europa', 'Ligue Europa', 5], ['uefa.europa.conf', 'Ligue Europa Conférence', 3],
  ['esp.copa_del_rey', 'Coupe du Roi', 6], ['fra.coupe_de_france', 'Coupe de France', 6], ['eng.fa', 'FA Cup', 6], ['eng.league_cup', 'Coupe de la Ligue anglaise', 5],
  ['ita.coppa_italia', "Coupe d'Italie", 5], ['ger.dfb_pokal', "Coupe d'Allemagne", 5],
];
const GROS = ['Paris Saint-Germain', 'Marseille', 'Lyon', 'Monaco', 'Lille', 'Lens', 'Nice', 'Real Madrid', 'Barcelona', 'Atlético Madrid', 'Manchester City', 'Liverpool', 'Arsenal', 'Chelsea',
  'Manchester United', 'Tottenham Hotspur', 'Tottenham', 'Newcastle United', 'Newcastle', 'Bayern Munich', 'Borussia Dortmund', 'Bayer Leverkusen', 'Internazionale', 'AC Milan', 'Juventus', 'Napoli', 'Roma'];
const MYTHIQUES = ['Real Madrid', 'Barcelona', 'Paris Saint-Germain', 'Manchester City', 'Liverpool', 'Bayern Munich', 'Arsenal'];
const ajouter = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replaceAll('-', ''); };
// Heure de référence : maintenant si on fabrique la vidéo du jour, sinon l'heure de l'édition demandée
const HEURE_ED = {matin: 6, midi: 12, soir: 22}[id.slice(11)] ?? 6;
const maintenant = date === new Date().toISOString().slice(0, 10) ? Date.now() : new Date(`${date}T${String(HEURE_ED).padStart(2, '0')}:00:00Z`).getTime();
const JOURS_LUS = [-2, -1, 0, 1, 2, 3];

const lire = async (code, jour) => {
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${jour}`, {signal: AbortSignal.timeout(20000)});
    return r.ok ? (await r.json()).events ?? [] : [];
  } catch { return []; }
};
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const texteQuand = (iso) => { const d = new Date(iso); return `${JOURS[d.getUTCDay()]} · ${String(d.getUTCHours())}h${String(d.getUTCMinutes()).padStart(2, '0')} GMT`; };
const FORME = {W: 'V', D: 'N', L: 'D'}; // victoire, nul, défaite
const classement = async (code) => {
  try {
    const r = await fetch(`https://site.api.espn.com/apis/v2/sports/soccer/${code}/standings`, {signal: AbortSignal.timeout(20000)});
    if (!r.ok) return [];
    const st = (e, n) => Number(e.stats.find((x) => x.name === n)?.value ?? 0);
    return ((await r.json()).children?.[0]?.standings?.entries ?? []).map((e) => ({equipe: e.team.displayName, rang: st(e, 'rank'), points: st(e, 'points'), joues: st(e, 'gamesPlayed')})).sort((a, b) => a.rang - b.rang);
  } catch { return []; }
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
      stade: c.venue?.fullName ?? null, contexteD: cD, contexteE: cE, gros: nb > 0,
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
  garde = [...varie(sortie.filter((m) => m.genre === 'resultat'), 14), ...varie(sortie.filter((m) => m.genre === 'affiche'), 12)];
}
// Le soir : on creuse les plus gros matchs du jour (passeurs, cartons rouges, joueurs décisifs, stats) avec le détail ESPN
if (edition === 'soir') {
  const STATS = {possessionPct: 'possession %', totalShots: 'tirs', shotsOnTarget: 'tirs cadrés', saves: 'arrêts du gardien'};
  await Promise.all(garde.slice(0, 6).map(async (m) => {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${m._code}/summary?event=${m._id}`, {signal: AbortSignal.timeout(20000)});
      if (!r.ok) return;
      const s = await r.json();
      const decisifs = {};
      for (const k of s.keyEvents ?? []) {
        const t = k.text ?? '';
        if (/red card/i.test(k.type?.text ?? '')) (m.rouges ??= []).push(`${k.clock?.displayValue ?? ''} ${t}`.trim());
        if (!/^Goal!/.test(t) || /own goal/i.test(t)) continue;
        const buteur = t.match(/\. ([^.()]+?) \(([^)]+)\)/);
        const passeur = t.match(/Assisted by ([^.]+?)(?: with| following|\.|$)/);
        if (buteur) (decisifs[buteur[1].trim()] ??= {buts: 0, passes: 0}).buts++;
        if (passeur) (decisifs[passeur[1].trim()] ??= {buts: 0, passes: 0}).passes++;
      }
      m.decisifs = Object.entries(decisifs).filter(([, v]) => v.buts >= 2 || v.passes >= 1)
        .map(([n, v]) => `${n} : ${[v.buts ? `${v.buts} but${v.buts > 1 ? 's' : ''}` : null, v.passes ? `${v.passes} passe${v.passes > 1 ? 's' : ''} décisive${v.passes > 1 ? 's' : ''}` : null].filter(Boolean).join(' et ')}`);
      m.stats = (s.boxscore?.teams ?? []).map((t) => `${t.team.displayName} ${(t.statistics ?? []).filter((x) => STATS[x.name]).map((x) => `${STATS[x.name]} ${x.name === 'possessionPct' ? Math.round(Number(x.displayValue)) : x.displayValue}`).join(', ')}`);
      if (s.gameInfo?.attendance) m.spectateurs = s.gameInfo.attendance;
    } catch {}
  }));
}
for (const m of garde) { delete m._code; delete m._id; }
fs.writeFileSync(path.join(racine, 'data', `matchs-${id}.json`), JSON.stringify(garde, null, 2));
console.log(`${garde.filter((m) => m.genre === 'resultat').length} résultats (${garde.filter((m) => m.surprise).length} surprises), ${garde.filter((m) => m.genre === 'affiche').length} affiches → data/matchs-${id}.json`);
