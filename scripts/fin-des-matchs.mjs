// Édition du soir : attend la fin du dernier match du soir (données ESPN), puis rend la main pour lancer la fabrication.
// On n'attend pas après 22 h 12 (sortie à 22 h 30), sauf si un grand club joue encore (prolongation) : jusqu'à 22 h 45.
// Usage : node scripts/fin-des-matchs.mjs [--une-fois]   (--une-fois : dit où on en est, sans attendre)
import {COMPETITIONS, GROS} from './competitions.mjs';

const LIMITE = 22 * 60 + 12, LIMITE_GROS = 22 * 60 + 45, DEBUT = 20 * 60 + 30; // minutes GMT
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// ESPN refuse (erreur 403) quand on l'interroge trop : une compétition à la fois, et seulement celles qui ont encore un match à finir
export const lireMatchs = async (jour, codes = COMPETITIONS.map(([c]) => c)) => {
  const matchs = []; let complet = true;
  for (const code of codes) {
    try {
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${jour.replaceAll('-', '')}`, {signal: AbortSignal.timeout(20_000)});
      if (!r.ok) throw new Error(`refus ${r.status}`);
      for (const e of (await r.json()).events ?? []) matchs.push({code, match: e.name, debut: e.date, etat: e.status?.type?.state,
        gros: (e.competitions?.[0]?.competitors ?? []).some((c) => GROS.includes(c.team?.displayName))});
    } catch (e) { console.warn(`⚠ ESPN ${code} : ${e.message}`); complet = false; break; } // un refus : on n'insiste pas
    await pause(400);
  }
  return {matchs, complet};
};
// Prochaine lecture utile (ms) : pas avant la fin possible du premier match attendu (coup d'envoi + 1 h 45), puis toutes les 3 min
export const prochaineLecture = ({matchs, complet}, maintenant) => {
  const t = maintenant.getTime(); const minuit = Date.parse(`${maintenant.toISOString().slice(0, 10)}T00:00:00Z`);
  const limite = Math.max(60_000, minuit + (t < minuit + LIMITE * 60_000 ? LIMITE : LIMITE_GROS) * 60_000 - t);
  if (t < minuit + DEBUT * 60_000) return minuit + DEBUT * 60_000 - t;
  if (!complet) return Math.min(limite, 15 * 60_000);
  const fins = matchs.filter((m) => m.etat !== 'post' && m.debut.slice(11, 16) < '21:15').map((m) => Date.parse(m.debut) + 105 * 60_000);
  return Math.min(limite, Math.max(3 * 60_000, (fins.length ? Math.max(...fins) : t) - t));
};

// Faut-il partir ? (fonction pure, testable)
export const decider = ({matchs, complet}, maintenant) => {
  const jour = maintenant.toISOString().slice(0, 10);
  const minute = maintenant.getUTCHours() * 60 + maintenant.getUTCMinutes();
  // les matchs qui commencent à 21 h 15 ou plus tard finiraient après la sortie : on ne les attend pas
  const attendus = matchs.filter((m) => m.debut.slice(0, 10) === jour && m.debut.slice(11, 16) < '21:15' && m.etat !== 'post');
  if (minute >= LIMITE_GROS) return {partir: true, raison: 'heure limite atteinte'};
  if (minute >= LIMITE && !attendus.some((m) => m.gros && m.etat === 'in')) return {partir: true, raison: attendus.length ? `22 h 12 passées, sans attendre : ${attendus.map((m) => m.match).join(', ')}` : '22 h 12 passées'};
  if (minute < DEBUT) return {partir: false, raison: 'trop tôt (pas avant 20 h 30)'};
  if (!complet) return {partir: false, raison: 'données ESPN incomplètes'};
  if (attendus.length) return {partir: false, raison: `${attendus.length} match(s) pas finis : ${attendus.slice(0, 4).map((m) => m.match).join(', ')}`};
  return {partir: true, raison: 'tous les matchs du soir sont finis'};
};

if (process.argv[1]?.endsWith('fin-des-matchs.mjs')) {
  let etat = {matchs: [], complet: false};
  for (let tour = 0; ; tour++) {
    const jour = new Date().toISOString().slice(0, 10);
    if (new Date().getUTCHours() * 60 + new Date().getUTCMinutes() >= DEBUT) {
      // ensuite, seulement les compétitions qui ont encore un match pas fini
      const ouverts = [...new Set(etat.matchs.filter((m) => m.etat !== 'post').map((m) => m.code))];
      const lu = await lireMatchs(jour, etat.complet ? ouverts : undefined);
      if (lu.complet) etat = {complet: true, matchs: lu.matchs};
      else if (!etat.complet) etat = lu; // sinon on garde la dernière lecture complète
    }
    const maintenant = new Date();
    const d = decider(etat, maintenant);
    console.log(`${maintenant.toISOString().slice(11, 16)} ${d.partir ? '✔' : '…'} ${d.raison}`);
    if (d.partir || process.argv.includes('--une-fois')) break;
    await pause(prochaineLecture(etat, maintenant));
  }
}
