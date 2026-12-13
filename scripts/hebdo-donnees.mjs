// Données de la semaine pour « Le grand tour » (Liga + Premier League), via ESPN (sans clé).
// Usage : node scripts/hebdo-donnees.mjs [AAAA-MM-JJ]  (jour de fin de la semaine, défaut = aujourd'hui)
//   → data/hebdo-AAAA-MM-JJ.json : résultats détaillés (buteurs, cartons), classements, affiches de la semaine suivante.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const fin = (process.argv[2] ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
const COMPETITIONS = [['esp.1', 'Liga'], ['eng.1', 'Premier League']];
const decaler = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const compact = (iso) => iso.replaceAll('-', '');
const get = async (url) => { try { const r = await fetch(url, {signal: AbortSignal.timeout(25000)}); return r.ok ? await r.json() : null; } catch { return null; } };
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const stat = (e, n) => Number(e.stats.find((s) => s.name === n)?.value ?? 0);

const sortie = {fin, debut: decaler(fin, -6), competitions: []};
for (const [code, nom] of COMPETITIONS) {
  // ESPN refuse les plages de dates : une requête par jour
  const jours = async (de, a) => {
    const evts = [];
    for (let n = de; n <= a; n++) evts.push(...((await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${compact(decaler(fin, n))}`))?.events ?? []));
    return {events: evts};
  };
  const passe = await jours(-6, 0);
  const futur = await jours(1, 7);
  const classement = await get(`https://site.api.espn.com/apis/v2/sports/soccer/${code}/standings`);
  const resultats = [];
  for (const e of passe?.events ?? []) {
    if (e.status?.type?.completed !== true) continue;
    const c = e.competitions[0];
    const dom = c.competitors.find((x) => x.homeAway === 'home'), ext = c.competitors.find((x) => x.homeAway === 'away');
    const nomJoueur = (d) => d.athletesInvolved?.[0]?.displayName ?? '?';
    const equipe = (d) => (d.team?.id === dom.team.id ? dom.team.displayName : ext.team.displayName);
    const buts = (c.details ?? []).filter((d) => d.scoringPlay).map((d) => ({minute: d.clock?.displayValue, joueur: nomJoueur(d), equipe: equipe(d), penalty: !!d.penaltyKick, csc: !!d.ownGoal}));
    const rouges = (c.details ?? []).filter((d) => d.redCard).map((d) => ({minute: d.clock?.displayValue, joueur: nomJoueur(d), equipe: equipe(d)}));
    resultats.push({
      jour: JOURS[new Date(e.date).getUTCDay()], date: e.date.slice(0, 10),
      domicile: dom.team.displayName, exterieur: ext.team.displayName, codeD: dom.team.abbreviation, codeE: ext.team.abbreviation,
      couleurD: dom.team.color ? `#${dom.team.color}` : null, couleurE: ext.team.color ? `#${ext.team.color}` : null,
      scoreD: Number(dom.score), scoreE: Number(ext.score), buts, rouges,
    });
  }
  const table = (classement?.children?.[0]?.standings?.entries ?? []).map((e) => ({
    rang: stat(e, 'rank'), equipe: e.team.displayName, code: e.team.abbreviation, couleur: e.team.color ? `#${e.team.color}` : null,
    joues: stat(e, 'gamesPlayed'), victoires: stat(e, 'wins'), nuls: stat(e, 'ties'), defaites: stat(e, 'losses'),
    pour: stat(e, 'pointsFor'), contre: stat(e, 'pointsAgainst'), diff: stat(e, 'pointDifferential'), points: stat(e, 'points'),
  })).sort((a, b) => a.rang - b.rang);
  const affiches = (futur?.events ?? []).map((e) => {
    const c = e.competitions[0];
    const dom = c.competitors.find((x) => x.homeAway === 'home'), ext = c.competitors.find((x) => x.homeAway === 'away');
    const d = new Date(e.date);
    return {jour: JOURS[d.getUTCDay()], date: e.date.slice(0, 10), heureGMT: `${d.getUTCHours()}h${String(d.getUTCMinutes()).padStart(2, '0')}`,
      domicile: dom.team.displayName, exterieur: ext.team.displayName, codeD: dom.team.abbreviation, codeE: ext.team.abbreviation,
      couleurD: dom.team.color ? `#${dom.team.color}` : null, couleurE: ext.team.color ? `#${ext.team.color}` : null};
  });
  sortie.competitions.push({code, nom, resultats, classement: table, affiches});
  console.log(`${nom} : ${resultats.length} résultats, ${table.length} équipes au classement, ${affiches.length} affiches à venir`);
}
const fichier = path.join(racine, 'data', `hebdo-${fin}.json`);
fs.writeFileSync(fichier, JSON.stringify(sortie, null, 2));
console.log(`→ ${fichier}`);
