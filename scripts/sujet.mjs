// Vidéo à la demande : réunit tout ce qu'ESPN sait sur un club (son match du moment, ses stats, ses buteurs,
// son classement, ses derniers résultats et son prochain match). Données factuelles uniquement, sans cotes.
// Usage : node scripts/sujet.mjs "le Barça de ce soir" AAAA-MM-JJ-flash-HHMM  → data/sujet-<id>.json
import {rafraichirClassement} from './classement-frais.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {detailMatch} from './detail-match.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const sujet = process.argv[2] ?? '';
const id = process.argv[3] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const COMPETITIONS = [
  ['esp.1', 'Liga'], ['uefa.champions', 'Ligue des champions'], ['fra.1', 'Ligue 1'], ['eng.1', 'Premier League'], ['ita.1', 'Serie A'],
  ['ger.1', 'Bundesliga'], ['uefa.europa', 'Ligue Europa'], ['uefa.europa.conf', 'Ligue Europa Conférence'], ['esp.copa_del_rey', 'Coupe du Roi'],
  ['fra.coupe_de_france', 'Coupe de France'], ['eng.fa', 'FA Cup'], ['eng.league_cup', 'Coupe de la Ligue anglaise'], ['ita.coppa_italia', 'Coupe d\'Italie'], ['ger.dfb_pokal', 'Coupe d\'Allemagne'],
  ['ita.super_cup', 'Supercoupe d\'Italie'], ['esp.super_cup', 'Supercoupe d\'Espagne'], ['fra.super_cup', 'Trophée des champions'], ['ger.super_cup', 'Supercoupe d\'Allemagne'], ['eng.charity', 'Community Shield'],
];
// Surnoms courants → nom ESPN
const ALIAS = {
  'barca': 'Barcelona', 'barcelone': 'Barcelona', 'real': 'Real Madrid', 'madrid': 'Real Madrid', 'atletico': 'Atlético Madrid', 'atleti': 'Atlético Madrid',
  'psg': 'Paris Saint-Germain', 'paris': 'Paris Saint-Germain', 'om': 'Marseille', 'marseille': 'Marseille', 'ol': 'Lyon', 'lyon': 'Lyon', 'losc': 'Lille', 'lille': 'Lille',
  'monaco': 'Monaco', 'lens': 'Lens', 'nice': 'Nice', 'rennes': 'Rennes', 'city': 'Manchester City', 'united': 'Manchester United', 'mu': 'Manchester United',
  'liverpool': 'Liverpool', 'arsenal': 'Arsenal', 'chelsea': 'Chelsea', 'tottenham': 'Tottenham Hotspur', 'spurs': 'Tottenham Hotspur', 'newcastle': 'Newcastle United',
  'bayern': 'Bayern Munich', 'dortmund': 'Borussia Dortmund', 'bvb': 'Borussia Dortmund', 'leverkusen': 'Bayer Leverkusen', 'inter': 'Internazionale',
  'milan': 'AC Milan', 'juve': 'Juventus', 'juventus': 'Juventus', 'naples': 'Napoli', 'napoli': 'Napoli', 'rome': 'AS Roma', 'roma': 'AS Roma',
  'lazio': 'Lazio', 'atalanta': 'Atalanta', 'fiorentina': 'Fiorentina', 'bologne': 'Bologna', 'bologna': 'Bologna', 'turin': 'Torino', 'torino': 'Torino', 'como': 'Como',
  'seville': 'Sevilla', 'sevilla': 'Sevilla', 'betis': 'Real Betis', 'villarreal': 'Villarreal', 'sociedad': 'Real Sociedad', 'bilbao': 'Athletic Club', 'athletic': 'Athletic Club', 'valence': 'Valencia', 'valencia': 'Valencia', 'girona': 'Girona',
  'villa': 'Aston Villa', 'everton': 'Everton', 'brighton': 'Brighton & Hove Albion', 'leipzig': 'RB Leipzig', 'francfort': 'Eintracht Frankfurt', 'stuttgart': 'VfB Stuttgart',
  'benfica': 'Benfica', 'porto': 'FC Porto', 'sporting': 'Sporting CP', 'ajax': 'Ajax', 'psv': 'PSV Eindhoven', 'brest': 'Brest', 'strasbourg': 'Strasbourg', 'toulouse': 'Toulouse', 'nantes': 'Nantes',
};
// Noms en deux mots, lus avant les mots seuls (« Inter Milan » n'est pas l'AC Milan, « Real Sociedad » n'est pas le Real)
const DOUBLES = {'inter milan': 'Internazionale', 'milan ac': 'AC Milan', 'ac milan': 'AC Milan', 'real sociedad': 'Real Sociedad', 'real betis': 'Real Betis', 'atletico madrid': 'Atlético Madrid',
  'manchester city': 'Manchester City', 'man city': 'Manchester City', 'manchester united': 'Manchester United', 'man united': 'Manchester United', 'paris fc': 'Paris FC', 'aston villa': 'Aston Villa', 'west ham': 'West Ham United', 'as roma': 'AS Roma', 'bayern munich': 'Bayern Munich'};
// Mots de la demande qui ne désignent jamais une équipe
const VIDES = new Set(['contre', 'face', 'match', 'soir', 'demain', 'hier', 'aujourd', 'video', 'resume', 'avant', 'apres', 'finale', 'supercoupe', 'coupe', 'ligue', 'champions', 'championnat', 'derby', 'choc', 'grand', 'avec', 'pour', 'dans', 'entre']);
const plat = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const motsSujet = plat(sujet).split(' ').filter(Boolean);
const cibles = new Set();
const restes = []; // mots inconnus des alias : comparés aux noms ESPN (« Getafe », « Wolfsburg »…)
for (let i = 0; i < motsSujet.length; i++) {
  const deux = `${motsSujet[i]} ${motsSujet[i + 1] ?? ''}`;
  if (DOUBLES[deux]) { cibles.add(plat(DOUBLES[deux])); i++; continue; }
  if (ALIAS[motsSujet[i]]) cibles.add(plat(ALIAS[motsSujet[i]]));
  else if (motsSujet[i].length > 3 && !VIDES.has(motsSujet[i])) restes.push(motsSujet[i]);
}
const vise = (nom) => cibles.has(plat(nom)) || plat(nom).split(' ').some((w) => w.length > 3 && restes.includes(w));
// Équipes réellement visées (alias + noms trouvés), pour reconnaître une demande de match précis « A contre B »
const equipesVisees = new Set();

const lire = async (url) => { try { const r = await fetch(url, {signal: AbortSignal.timeout(20000)}); return r.ok ? await r.json() : null; } catch { return null; } };
const jourEspn = (n) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replaceAll('-', ''); };
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const texteQuand = (iso) => { const d = new Date(iso); return `${JOURS[d.getUTCDay()]} · ${d.getUTCHours()}h${String(d.getUTCMinutes()).padStart(2, '0')} GMT`; };

// 1. Tous les matchs du club, de J-3 à J+16 (le prochain match peut tomber après la trêve)
const trouves = [];
for (const [code, nom] of COMPETITIONS) {
  const jours = await Promise.all([-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((n) => lire(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${jourEspn(n)}`)));
  for (const j of jours) for (const e of j?.events ?? []) {
    const [a, b] = e.competitions?.[0]?.competitors ?? [];
    if (a && b && (vise(a.team.displayName) || vise(b.team.displayName)) && !trouves.some((x) => x.e.id === e.id)) trouves.push({code, nom, e});
  }
}
for (const x of trouves) for (const t of x.e.competitions?.[0]?.competitors ?? []) if (vise(t.team.displayName)) equipesVisees.add(t.team.displayName);
// Deux clubs demandés (« Inter contre Lazio ») : seulement leurs confrontations, jamais un autre match de l'un d'eux
const duel = (x) => { const [a, b] = x.e.competitions[0].competitors; return vise(a.team.displayName) && vise(b.team.displayName); };
const demandeDuel = cibles.size + restes.filter((w) => [...equipesVisees].some((n) => plat(n).split(' ').includes(w))).length >= 2 || /\b(contre|face|vs)\b/.test(plat(sujet));
if (demandeDuel && trouves.some(duel)) trouves.splice(0, trouves.length, ...trouves.filter(duel));
else if (demandeDuel && equipesVisees.size >= 2) { console.error(`Aucun match entre ${[...equipesVisees].join(' et ')} trouvé d'ici 16 jours : pas de vidéo plutôt qu'un autre match.`); process.exit(1); }
if (!trouves.length) { console.error(`Aucun match trouvé pour « ${sujet} » (essaie le nom du club : Barça, Real, PSG, OM, City…).`); process.exit(1); }
trouves.sort((x, y) => x.e.date.localeCompare(y.e.date));
const etat = (e) => e.status?.type?.completed ? 'fini' : e.status?.type?.state === 'in' ? 'en_cours' : 'a_venir';
// Le match « de ce soir » : celui du jour s'il existe, sinon le dernier terminé, sinon le prochain
const duJour = trouves.filter((x) => x.e.date.slice(0, 10) === date);
const finis = trouves.filter((x) => etat(x.e) === 'fini');
const avenir = trouves.filter((x) => etat(x.e) === 'a_venir');
const principal = duJour.at(-1) ?? finis.at(-1) ?? avenir[0];
const prochain = avenir.find((x) => x.e.date > principal.e.date);
// Match EN COURS : une vidéo faite pendant le match mélangerait l'avant et l'après.
// On attend le coup de sifflet final (contrôle toutes les 4 minutes, 2 h 30 au plus), puis on fait la vidéo d'après-match.
if (etat(principal.e) === 'en_cours') {
  console.log(`Match en cours (${principal.e.status?.displayClock ?? ''}) : on attend la fin pour faire la vidéo.`);
  const limite = Date.now() + 150 * 60000;
  while (Date.now() < limite) {
    await new Promise((r) => setTimeout(r, 4 * 60000));
    const j = await lire(`https://site.api.espn.com/apis/site/v2/sports/soccer/${principal.code}/scoreboard?dates=${principal.e.date.slice(0, 10).replaceAll('-', '')}`);
    const e = j?.events?.find((x) => x.id === principal.e.id);
    if (e) principal.e = e;
    if (etat(principal.e) === 'fini') { console.log('Match terminé : place à la vidéo.'); break; }
  }
  if (etat(principal.e) !== 'fini') { console.error('Le match n’est toujours pas terminé : vidéo annulée pour ne pas dire de bêtise.'); process.exit(1); }
}

// 2. Le détail du match principal
const s = await lire(`https://site.api.espn.com/apis/site/v2/sports/soccer/${principal.code}/summary?event=${principal.e.id}`);
const c = principal.e.competitions[0]; const [a, b] = c.competitors;
const STATS = {possessionPct: 'possession (%)', totalShots: 'tirs', shotsOnTarget: 'tirs cadrés', wonCorners: 'corners', saves: 'arrêts du gardien', foulsCommitted: 'fautes', yellowCards: 'cartons jaunes', redCards: 'cartons rouges', offsides: 'hors-jeu', accuratePasses: 'passes réussies'};
const stats = (s?.boxscore?.teams ?? []).map((t) => `${t.team.displayName} : ${(t.statistics ?? []).filter((x) => STATS[x.name]).map((x) => `${STATS[x.name]} ${x.name === 'possessionPct' ? Math.round(Number(x.displayValue)) : x.displayValue}`).join(', ')}`);
const TYPES = /goal|penalty - scored|red card|own goal/i;
const faits = (s?.keyEvents ?? []).filter((k) => TYPES.test(k.type?.text ?? '')).map((k) => `${k.clock?.displayValue ?? ''} ${k.text ?? ''}`.trim());
// Les joueurs décisifs : buts et passes décisives comptés par joueur (ex. « João Cancelo : 3 passes décisives »)
const decisifs = {};
for (const k of s?.keyEvents ?? []) {
  const t = k.text ?? '';
  if (!/^Goal!/.test(t) || /own goal/i.test(t)) continue;
  const buteur = t.match(/\. ([^.()]+?) \(([^)]+)\)/);
  const passeur = t.match(/Assisted by ([^.]+?)(?: with| following|\.|$)/);
  if (buteur) (decisifs[buteur[1].trim()] ??= {buts: 0, passes: 0, club: buteur[2]}).buts++;
  if (passeur) (decisifs[passeur[1].trim()] ??= {buts: 0, passes: 0, club: buteur?.[2] ?? ''}).passes++;
}
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const lignesDecisifs = Object.entries(decisifs)
  .sort((x, y) => (y[1].buts + y[1].passes) - (x[1].buts + x[1].passes))
  .map(([n, v]) => `${n} (${v.club}) : ${[v.buts ? pluriel(v.buts, 'but') : null, v.passes ? `${pluriel(v.passes, 'passe')} décisive${v.passes > 1 ? 's' : ''}` : null].filter(Boolean).join(' et ')}`);
const compos =(s?.rosters ?? []).map((r) => `${r.team.displayName} (${r.formation ?? '?'}) : ${(r.roster ?? []).filter((x) => x.starter).map((x) => x.athlete.displayName).join(', ')}`).filter((x) => !x.endsWith(': '));
const forme = (t) => t.form ? [...t.form].map((x) => ({W: 'V', D: 'N', L: 'D'})[x] ?? x).join('') : null;
const derniers = (s?.lastFiveGames ?? []).map((t) => `${t.team?.displayName} : ${(t.events ?? []).map((g) => `${g.gameResult ?? ''} ${g.score ?? ''} ${g.atVs ?? ''} ${g.opponent?.displayName ?? ''}`.replace(/\s+/g, ' ').trim()).join(' ; ')}`).filter((x) => !x.endsWith(': '));
// Classement de la compétition (championnat)
let classement = [];
if (!principal.code.startsWith('uefa') && !/coupe|cup|copa|coppa|pokal|fa$/i.test(principal.code)) {
  const st = await lire(`https://site.api.espn.com/apis/v2/sports/soccer/${principal.code}/standings`);
  const v = (e, n) => e.stats.find((x) => x.name === n)?.value ?? 0;
  classement = (st?.children?.[0]?.standings?.entries ?? []).map((e) => ({equipe: e.team.displayName, rang: v(e, 'rank'), points: v(e, 'points'), joues: v(e, 'gamesPlayed'), diff: v(e, 'pointDifferential')})).sort((x, y) => x.rang - y.rang);
  // le classement ESPN est en retard après les matchs du soir : corrigé avec le bilan du tableau des scores
  const sb = await lire(`https://site.api.espn.com/apis/site/v2/sports/soccer/${principal.code}/scoreboard?dates=${principal.e.date.slice(0, 10).replaceAll('-', '')}`);
  rafraichirClassement(classement, sb?.events ?? []);
}
const lignesClassement = classement.filter((l, i) => i < 5 || [a.team.displayName, b.team.displayName].includes(l.equipe)).map((l) => `${l.rang}. ${l.equipe} ${l.points} pts (${l.joues} matchs, différence ${l.diff > 0 ? '+' : ''}${l.diff})`);

// Format identique à data/matchs-*.json, pour les scènes « affiche »
const versMatch = (x) => {
  const cc = x.e.competitions[0]; const [d, ex] = cc.competitors; const fini = etat(x.e) === 'fini';
  return {genre: fini ? 'resultat' : 'affiche', competition: x.nom, quand: x.e.date, quandTexte: texteQuand(x.e.date), domicile: d.team.displayName, exterieur: ex.team.displayName,
    codeD: d.team.abbreviation, codeE: ex.team.abbreviation, couleurD: d.team.color ? `#${d.team.color}` : null, couleurE: ex.team.color ? `#${ex.team.color}` : null,
    ...(fini ? {scoreD: Number(d.score), scoreE: Number(ex.score)} : {}), stade: cc.venue?.fullName ?? null, ville: cc.venue?.address?.city ?? null};
};
const m = versMatch(principal);
// Données structurées pour les scènes remplies par le code (frise, duel de stats, compo, joueur, classement)
if (etat(principal.e) === 'fini') { const d = await detailMatch(principal.code, principal.e.id); if (d) Object.assign(m, d); }
if (classement.length) m.classement = classement.filter((l, i) => i < 5 || [m.domicile, m.exterieur].includes(l.equipe)).map((l) => ({rang: l.rang, equipe: l.equipe, points: l.points, joues: l.joues}));
const L = String.fromCharCode(10);
const dossier = [
  `MATCH PRINCIPAL (${etat(principal.e) === 'fini' ? 'terminé' : etat(principal.e) === 'en_cours' ? 'EN COURS, score provisoire' : 'à venir'}) : ${m.competition}, ${m.quandTexte}, ${m.domicile} ${m.scoreD != null || etat(principal.e) === 'en_cours' ? `${a.score ?? 0}-${b.score ?? 0}` : 'contre'} ${m.exterieur}${m.stade ? `, stade ${m.stade}` : ''}${s?.gameInfo?.attendance ? `, ${s.gameInfo.attendance} spectateurs` : ''}`,
  faits.length ? `BUTS ET FAITS DU MATCH :${L}${faits.map((f) => `- ${f}`).join(L)}` : null,
  lignesDecisifs.length ? `JOUEURS DÉCISIFS (compté sur les buts du match) :${L}${lignesDecisifs.map((f) => `- ${f}`).join(L)}` : null,
  stats.length ? `STATISTIQUES :${L}${stats.map((f) => `- ${f}`).join(L)}` : null,
  compos.length ? `COMPOSITIONS DE DÉPART :${L}${compos.map((f) => `- ${f}`).join(L)}` : null,
  [a, b].some(forme) ? `FORME (5 derniers matchs, V/N/D) : ${[a, b].map((t) => forme(t) ? `${t.team.displayName} ${forme(t)}` : null).filter(Boolean).join(' ; ')}` : null,
  derniers.length ? `DERNIERS RÉSULTATS :${L}${derniers.map((f) => `- ${f}`).join(L)}` : null,
  lignesClassement.length ? `CLASSEMENT ${m.competition} :${L}${lignesClassement.map((f) => `- ${f}`).join(L)}` : null,
  prochain ? `PROCHAIN MATCH DU CLUB : ${prochain.nom}, ${texteQuand(prochain.e.date)}, ${prochain.e.competitions[0].competitors[0].team.displayName} contre ${prochain.e.competitions[0].competitors[1].team.displayName}` : null,
].filter(Boolean).join(L + L);

const matchs = [m, ...(prochain ? [versMatch(prochain)] : []), ...finis.filter((x) => x !== principal).slice(-2).map(versMatch)];
fs.writeFileSync(path.join(racine, 'data', `sujet-${id}.json`), JSON.stringify({sujet, etat: etat(principal.e), matchs, dossier}, null, 2));
console.log(`Sujet « ${sujet} » : ${m.domicile} - ${m.exterieur} (${etat(principal.e)})${prochain ? `, prochain : ${texteQuand(prochain.e.date)}` : ''}`);
console.log(dossier.slice(0, 1500));
