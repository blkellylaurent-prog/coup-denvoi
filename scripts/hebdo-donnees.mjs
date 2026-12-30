// Données de la semaine pour « Le grand tour » (Liga + Premier League), via ESPN (sans clé).
// Usage : node scripts/hebdo-donnees.mjs [AAAA-MM-JJ]  (jour de fin de la semaine, défaut = aujourd'hui)
//   → data/hebdo-AAAA-MM-JJ.json : résultats détaillés (buteurs, cartons), classements, affiches de la semaine suivante.
import {rafraichirClassement} from './classement-frais.mjs';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const fin = (process.argv[2] ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
const COMPETITIONS = [['esp.1', 'Liga', 9], ['eng.1', 'Premier League', 9], ['fra.1', 'Ligue 1', 8], ['ita.1', 'Serie A', 7], ['ger.1', 'Bundesliga', 7], ['uefa.champions', 'Ligue des champions', 10],
  // coupes : pas de classement, mais leurs matchs comptent pour les grands matchs et les prochaines rencontres des grands clubs
  ['esp.copa_del_rey', "Coupe d'Espagne", 6], ['eng.league_cup', 'Coupe de la Ligue anglaise', 5], ['eng.fa', 'FA Cup', 6], ['fra.coupe_de_france', 'Coupe de France', 5], ['ita.coppa_italia', "Coupe d'Italie", 5], ['ger.dfb_pokal', "Coupe d'Allemagne", 5], ['uefa.europa', 'Ligue Europa', 5]];
// Importance d'un match : poids du championnat + 4 par grand club + 3 par club mythique (même logique que matchs.mjs)
const GROS = ['Paris Saint-Germain', 'Marseille', 'Lyon', 'Monaco', 'Lille', 'Lens', 'Nice', 'Real Madrid', 'Barcelona', 'Atlético Madrid', 'Manchester City', 'Liverpool', 'Arsenal', 'Chelsea',
  'Manchester United', 'Tottenham Hotspur', 'Newcastle United', 'Bayern Munich', 'Borussia Dortmund', 'Bayer Leverkusen', 'Internazionale', 'AC Milan', 'Juventus', 'Napoli', 'Roma'];
const MYTHIQUES = ['Real Madrid', 'Barcelona', 'Paris Saint-Germain', 'Manchester City', 'Liverpool', 'Bayern Munich', 'Arsenal', 'Internazionale', 'Juventus', 'AC Milan'];
const importance = (poids, a, b) => poids + [a, b].filter((x) => GROS.includes(x)).length * 4 + [a, b].filter((x) => MYTHIQUES.includes(x)).length * 3;
const decaler = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const compact = (iso) => iso.replaceAll('-', '');
import {lireEspn, bilan} from './espn.mjs';
// Même accès poli que les Shorts : 2 requêtes à la fois avec pause, nouveaux essais après un refus, refus comptés
const get = async (url) => (await lireEspn(url)).json;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const stat = (e, n) => Number(e.stats.find((s) => s.name === n)?.value ?? 0);

// Vidéo paysage du jour : moins de jours à lire (PASSE jours en arrière, FUTUR jours en avant), ESPN est moins sollicité
const PASSE = Number(process.env.PASSE ?? 6), FUTUR = Number(process.env.FUTUR ?? 14);
const sortie = {fin, debut: decaler(fin, -PASSE), competitions: [], equipes: {}}; // equipes : nom ESPN → {id, ligue}, pour l'effectif (photos des joueurs)
for (const [code, nom, poids] of COMPETITIONS) {
  // ESPN refuse les plages de dates : une requête par jour
  const jours = async (de, a) => {
    const evts = [];
    for (let n = de; n <= a; n++) evts.push(...((await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${compact(decaler(fin, n))}&_=${Date.now()}`))?.events ?? []));
    // Le tableau « en direct » (sans date) est plus à jour pour les matchs du jour : il remplace la version datée (cache)
    if (de <= 0 && a >= 0) for (const e of (await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?_=${Date.now()}`))?.events ?? []) {
      const i = evts.findIndex((x) => x.id === e.id);
      if (i >= 0) { if (e.status?.type?.completed) evts[i] = e; } else if (e.date.slice(0, 10) === decaler(fin, 0) && de <= 0) evts.push(e);
    }
    return {events: evts};
  };
  const passe = await jours(-PASSE, 0);
  const futur = await jours(0, FUTUR); // dès aujourd'hui (matchs pas encore joués) jusqu'à 14 jours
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
      competition: nom, code, importance: importance(poids, dom.team.displayName, ext.team.displayName),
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
  // le classement ESPN est en retard après les matchs du soir : corrigé avec le bilan du tableau des scores
  rafraichirClassement(table, passe?.events ?? []);
  const affiches = (futur?.events ?? []).filter((e) => e.status?.type?.completed !== true).map((e) => {
    const c = e.competitions[0];
    const dom = c.competitors.find((x) => x.homeAway === 'home'), ext = c.competitors.find((x) => x.homeAway === 'away');
    const d = new Date(e.date);
    return {competition: nom, code, importance: importance(poids, dom.team.displayName, ext.team.displayName), jour: JOURS[d.getUTCDay()], date: e.date.slice(0, 10), heureGMT: `${d.getUTCHours()}h${String(d.getUTCMinutes()).padStart(2, '0')}`,
      domicile: dom.team.displayName, exterieur: ext.team.displayName, codeD: dom.team.abbreviation, codeE: ext.team.abbreviation,
      couleurD: dom.team.color ? `#${dom.team.color}` : null, couleurE: ext.team.color ? `#${ext.team.color}` : null};
  });
  for (const ev of [...(passe?.events ?? []), ...(futur?.events ?? [])]) for (const x of ev.competitions?.[0]?.competitors ?? []) if (x.team?.id && !sortie.equipes[x.team.displayName]) sortie.equipes[x.team.displayName] = {id: x.team.id, ligue: code};
  for (const e of classement?.children?.[0]?.standings?.entries ?? []) if (e.team?.id && !sortie.equipes[e.team.displayName]) sortie.equipes[e.team.displayName] = {id: e.team.id, ligue: code};
  if (!table.length && !resultats.length && !affiches.length) continue;
  sortie.competitions.push({code, nom, resultats, classement: table, affiches});
  console.log(`${nom} : ${resultats.length} résultats, ${table.length} équipes au classement, ${affiches.length} affiches à venir`);
}
const fichier = path.join(racine, 'data', `hebdo-${fin}.json`);
const b = bilan();
if (b.partiel) { sortie.alerte = `ESPN a refusé ${b.refusesFinal} demande(s) sur ${b.demandes} : données incomplètes`; console.log(`::warning::${sortie.alerte}`); }
if (b.bloque) { console.error('ESPN bloque nos requêtes : pas de vidéo paysage plutôt qu\'une vidéo sans les matchs.'); process.exit(1); }
fs.writeFileSync(fichier, JSON.stringify(sortie, null, 2));
console.log(`→ ${fichier}`);
