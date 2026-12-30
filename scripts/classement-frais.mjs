// Le classement ESPN (« standings ») se met à jour avec du retard après les matchs du soir ; le tableau des scores
// (« scoreboard »), lui, donne tout de suite le bilan de chaque équipe (victoires-nuls-défaites) après son match.
// Quand ce bilan compte plus de matchs que le classement, on corrige la ligne (points, matchs, buts) et on retrie.
// Le 29 décembre, Manchester City passait pour troisième (34 points) alors qu'il était deuxième avec 35.
export const rafraichirClassement = (table, events = []) => {
  if (!table?.length) return table;
  const bilans = new Map();
  for (const e of events) {
    const c = e?.competitions?.[0];
    if (!c || !(e.status?.type?.completed === true || e.status?.type?.state === 'post')) continue;
    for (const t of c.competitors ?? []) {
      const s = t.records?.find((r) => r.type === 'total')?.summary ?? t.records?.[0]?.summary;
      const m = /^(\d+)-(\d+)-(\d+)$/.exec(s ?? '');
      if (!m) continue;
      const [v, n, d] = m.slice(1).map(Number);
      const autre = c.competitors.find((x) => x !== t);
      const b = {v, n, d, joues: v + n + d, pour: Number(t.score), contre: Number(autre?.score)};
      const deja = bilans.get(t.team.displayName);
      if (!deja || b.joues > deja.joues) bilans.set(t.team.displayName, b);
    }
  }
  let change = 0;
  for (const l of table) {
    const b = bilans.get(l.equipe);
    if (!b || b.joues !== (l.joues ?? 0) + 1) continue; // un seul match de retard, sinon on ne touche à rien
    l.joues = b.joues; l.points = 3 * b.v + b.n;
    if ('victoires' in l) { l.victoires = b.v; l.nuls = b.n; l.defaites = b.d; }
    if (Number.isFinite(b.pour) && Number.isFinite(b.contre)) {
      if ('pour' in l) { l.pour += b.pour; l.contre += b.contre; }
      if ('diff' in l) l.diff += b.pour - b.contre;
    }
    change++;
  }
  if (change) {
    table.sort((a, b) => b.points - a.points || (b.diff ?? 0) - (a.diff ?? 0) || (b.pour ?? 0) - (a.pour ?? 0) || a.rang - b.rang);
    table.forEach((l, i) => { l.rang = i + 1; });
  }
  return table;
};
