// Articles qui ne parlent pas du foot à onze masculin professionnel : futsal, autres sports, jeunes, réserves, féminines.
// Ils trompaient la rédaction (un match de futsal du Barça présenté comme un match du Barça, « deuxième du tournoi »).
const SPORTS = /futsal|f[uú]tbol sala|futbol sala|futbol-sala|beach soccer|f[uú]tbol playa|baloncesto|basket|\bnba\b|euroliga|euroleague|\bacb\b|balonmano|handball|hockey|rugby|tennis|padel|p[aá]del|volley|voleibol|waterpolo|cyclisme|ciclismo|formule 1|f[oó]rmula 1|\bf1\b|motogp|athl[ée]tisme|atletismo|natation|nataci[oó]n|\be-?sports?\b|fifa ?2[0-9]|ea sports fc/i;
const JEUNES_TITRE = /\bu-?1[5-9]\b|\bu-?2[0-3]\b|\bsub-?1[5-9]\b|\bsub-?2[0-3]\b|\b[ée]quipe (de france )?espoirs\b|\bespoirs (fran[cç]ais|du|de l)/i; // dans le titre seulement : un article sur l'équipe première peut citer un passé en U23
const JEUNES = /juvenil|cadete|infantil|alev[ií]n|youth league|ligue de la jeunesse|la masia|barça atl[eè]tic|real madrid castilla|\bcastilla\b|\bfilial\b|(l'[ée]quipe|la) r[ée]serve (du|de|des)\b|r[ée]servistes/i;
const FEMININ = /f[ée]minin|femen[ií]|femenino|\bliga f\b|\bwsl\b|women'?s|\bwomen\b|\bladies\b|frauen|d1 arkema|arkema premi[eè]re ligue|\bjugadoras?\b|\bjoueuses?\b|aitana|alexia putellas/i;
// Indices du futsal espagnol quand le mot n'est pas écrit (article Mundo Deportivo du 21/12 : Barça - Noia, Torneo Apertura)
const INDICES_FUTSAL = /torneo apertura|\bnoia\b|javi rodr[ií]guez|palma futsal|liga prime|elpozo|jimbee|movistar inter|industrias santa coloma|valdepe[ñn]as|\bp[ée]niscola\b|cartagena costa c[aá]lida/i;
export const horsFoot = (c) => {
  const t = `${c.titre ?? ''} ${c.resume ?? ''} ${c.lien ?? ''}`;
  const tt = `${c.titre ?? ''} ${c.lien ?? ''}`;
  { const m = tt.match(JEUNES_TITRE); if (m) return `jeunes « ${m[0]} »`; }
  for (const [re, nom] of [[SPORTS, 'autre sport'], [INDICES_FUTSAL, 'futsal'], [JEUNES, 'jeunes ou réserve'], [FEMININ, 'féminines']]) { const m = t.match(re); if (m) return `${nom} « ${m[0]} »`; }
  return null;
};
