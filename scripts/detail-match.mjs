// Détail d'un match terminé (ESPN, sans clé) : buts et cartons rouges minute par minute, joueurs décisifs,
// statistiques chiffrées et compositions rangées par ligne. Sert aux scènes « frise », « duel », « compo » et « joueur »
// (remplies par le code à partir de ces données, jamais inventées par le modèle).
const lire = async (url) => {
  try {
    const r = await fetch(url, {signal: AbortSignal.timeout(20000)});
    return r.ok ? await r.json() : null;
  } catch { return null; }
};
const minute = (txt) => { const m = String(txt ?? '').match(/(\d+)'(?:\+(\d+))?/); return m ? Number(m[1]) + (m[2] ? Number(m[2]) / 10 : 0) : null; };
// Ordre des postes sur le terrain : gardien, défense, milieu défensif, milieu, milieu offensif, attaque ; de gauche à droite
const rangPoste = (p = '') => (p === 'G' ? 0 : /B$|^CD|WB/.test(p) ? 1 : /^DM/.test(p) ? 2 : /^(CM|LM|RM)/.test(p) ? 3 : /^AM/.test(p) ? 4 : 5);
const coteLR = (p = '') => (/^L|-L$/.test(p) ? 0 : /^R|-R$/.test(p) ? 2 : 1);
const ranger = (r) => {
  const titulaires = (r?.roster ?? []).filter((x) => x.starter).map((x) => ({nom: x.athlete?.displayName ?? '?', poste: x.position?.abbreviation ?? ''}));
  if (titulaires.length !== 11) return null;
  titulaires.sort((a, b) => rangPoste(a.poste) - rangPoste(b.poste) || coteLR(a.poste) - coteLR(b.poste));
  const systeme = r.formation && /^\d(-\d)+$/.test(r.formation) ? r.formation : null;
  const parts = systeme ? systeme.split('-').map(Number) : [4, 4, 2];
  if (parts.reduce((a, b) => a + b, 0) !== 10) return null;
  const lignes = [[titulaires[0].nom]];
  let i = 1;
  for (const n of parts) { lignes.push(titulaires.slice(i, i + n).map((x) => x.nom)); i += n; }
  return {systeme: systeme ?? '4-4-2', lignes};
};

export const detailMatch = async (code, eventId) => {
  const s = await lire(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/summary?event=${eventId}`);
  if (!s) return null;
  const comp = s.header?.competitions?.[0]?.competitors ?? [];
  const idDom = comp.find((c) => c.homeAway === 'home')?.team?.id ?? comp[0]?.team?.id;
  const cote = (team) => (team?.id === idDom ? 'D' : 'E');
  const evenements = [];
  const decisifs = {};
  const rouges = [];
  for (const k of s.keyEvents ?? []) {
    const type = k.type?.text ?? '';
    const noms = (k.participants ?? []).map((p) => p.athlete?.displayName).filter(Boolean);
    const m = minute(k.clock?.displayValue);
    if (k.scoringPlay) {
      const genre = /own goal/i.test(type) ? 'csc' : /penalty/i.test(type) ? 'penalty' : 'but';
      evenements.push({minute: m, type: genre, joueur: noms[0] ?? '?', ...(genre === 'but' && noms[1] ? {passeur: noms[1]} : {}), cote: cote(k.team)});
      if (genre !== 'csc' && noms[0]) (decisifs[noms[0]] ??= {buts: 0, passes: 0, cote: cote(k.team)}).buts++;
      if (genre === 'but' && noms[1]) (decisifs[noms[1]] ??= {buts: 0, passes: 0, cote: cote(k.team)}).passes++;
    } else if (/red card/i.test(type)) {
      evenements.push({minute: m, type: 'rouge', joueur: noms[0] ?? '?', cote: cote(k.team)});
      rouges.push(`${k.clock?.displayValue ?? ''} ${noms[0] ?? ''}`.trim());
    }
  }
  const equipes = s.boxscore?.teams ?? [];
  const valeur = (t, n) => { const x = (t?.statistics ?? []).find((y) => y.name === n); return x ? Number(x.displayValue) : null; };
  const tD = equipes.find((t) => t.team?.id === idDom) ?? equipes[0], tE = equipes.find((t) => t !== tD);
  const statsNum = {};
  for (const [cle, nom] of [['possession', 'possessionPct'], ['tirs', 'totalShots'], ['cadres', 'shotsOnTarget'], ['corners', 'wonCorners'], ['arrets', 'saves']]) {
    const d = valeur(tD, nom), e = valeur(tE, nom);
    if (d != null && e != null) statsNum[cle] = [Math.round(d), Math.round(e)];
  }
  const rD = (s.rosters ?? []).find((r) => r.team?.id === idDom), rE = (s.rosters ?? []).find((r) => r !== rD);
  const compos = {D: ranger(rD), E: ranger(rE)};
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  return {
    evenements: evenements.sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0)),
    decisifsNum: Object.entries(decisifs).map(([nom, v]) => ({nom, ...v})).sort((a, b) => b.buts + b.passes - (a.buts + a.passes)),
    decisifs: Object.entries(decisifs).filter(([, v]) => v.buts >= 2 || v.passes >= 1).map(([n, v]) => `${n} : ${[v.buts ? pl(v.buts, 'but') : null, v.passes ? `${pl(v.passes, 'passe')} décisive${v.passes > 1 ? 's' : ''}` : null].filter(Boolean).join(' et ')}`),
    statsNum, compos: compos.D || compos.E ? compos : null, rouges,
    ...(s.gameInfo?.attendance ? {spectateurs: s.gameInfo.attendance} : {}),
  };
};
