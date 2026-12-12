// Résultats de la veille et affiches des 3 prochains jours dans les grands championnats (données ESPN, sans clé).
// Usage : node scripts/matchs.mjs [AAAA-MM-JJ]  → data/matchs-AAAA-MM-JJ.json
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const COMPETITIONS = [
  ['uefa.champions', 'Ligue des champions', 10], ['fra.1', 'Ligue 1', 8], ['eng.1', 'Premier League', 9], ['esp.1', 'Liga', 9],
  ['ita.1', 'Serie A', 7], ['ger.1', 'Bundesliga', 7], ['uefa.europa', 'Ligue Europa', 5], ['uefa.europa.conf', 'Ligue Europa Conférence', 3],
];
const GROS = ['Paris Saint-Germain', 'Marseille', 'Lyon', 'Monaco', 'Lille', 'Lens', 'Nice', 'Real Madrid', 'Barcelona', 'Atlético Madrid', 'Manchester City', 'Liverpool', 'Arsenal', 'Chelsea',
  'Manchester United', 'Tottenham', 'Newcastle', 'Bayern Munich', 'Borussia Dortmund', 'Bayer Leverkusen', 'Internazionale', 'AC Milan', 'Juventus', 'Napoli', 'Roma'];
const MYTHIQUES = ['Real Madrid', 'Barcelona', 'Paris Saint-Germain', 'Manchester City', 'Liverpool', 'Bayern Munich', 'Arsenal'];
const ajouter = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replaceAll('-', ''); };
const veille = ajouter(date, -1), debut = ajouter(date, 0), fin = ajouter(date, 3);

const lire = async (code) => {
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard`, {signal: AbortSignal.timeout(20000)});
    return r.ok ? (await r.json()).events ?? [] : [];
  } catch { return []; }
};
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const texteQuand = (iso) => { const d = new Date(iso); return `${JOURS[d.getUTCDay()]} · ${String(d.getUTCHours())}h${String(d.getUTCMinutes()).padStart(2, '0')} GMT`; };
const sortie = [];
for (const [code, nom, poids] of COMPETITIONS) {
  {
    for (const e of await lire(code)) {
      const jour = e.date.slice(0, 10).replaceAll('-', '');
      const fini = e.status?.type?.completed === true;
      const genre = fini ? 'resultat' : 'affiche';
      if (fini ? jour < ajouter(date, -2) : jour > fin || jour < debut) continue; // résultats des 2 derniers jours, affiches des 3 prochains
      const c = e.competitions?.[0]; const [a, b] = c?.competitors ?? [];
      if (!a || !b) continue;
      const nb = [a, b].filter((t) => GROS.includes(t.team.displayName)).length;
      sortie.push({genre, competition: nom, quand: e.date, quandTexte: texteQuand(e.date), domicile: a.team.displayName, exterieur: b.team.displayName,
        codeD: a.team.abbreviation, codeE: b.team.abbreviation, couleurD: a.team.color ? `#${a.team.color}` : null, couleurE: b.team.color ? `#${b.team.color}` : null,
        ...(fini ? {scoreD: Number(a.score), scoreE: Number(b.score)} : {}), importance: poids + nb * 4 + [a, b].filter((t) => MYTHIQUES.includes(t.team.displayName)).length * 3});
    }
  }
}
sortie.sort((x, y) => y.importance - x.importance || (x.genre === 'resultat' ? y.quand.localeCompare(x.quand) : x.quand.localeCompare(y.quand)));
const varie = (liste, n) => { const compte = {}; return liste.filter((m) => (compte[m.competition] = (compte[m.competition] ?? 0) + 1) <= 3).slice(0, n); };
const garde = [...varie(sortie.filter((m) => m.genre === 'resultat'), 10), ...varie(sortie.filter((m) => m.genre === 'affiche'), 12)];
fs.writeFileSync(path.join(racine, 'data', `matchs-${id}.json`), JSON.stringify(garde, null, 2));
console.log(`${garde.filter((m) => m.genre === 'resultat').length} résultats, ${garde.filter((m) => m.genre === 'affiche').length} affiches → data/matchs-${id}.json`);
