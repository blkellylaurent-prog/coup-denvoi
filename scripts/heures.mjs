// L'heure de sortie de chaque vidéo (heure GMT, celle de Lomé). Valider = programmer pour cette heure ;
// la vidéo part tout de suite seulement si l'heure est déjà passée. À moins de 20 min, Facebook refuse de programmer :
// la tâche de publication attend alors elle-même l'heure (attente(), utilisée par publier.yml). 22.5 = 22 h 30.
// Matin à 8 h : à 6 h, peu de monde est en ligne (YouTube Studio, 12/2026). Pour changer une heure, c'est ici, et dans le Studio.
export const HEURES = {matin: 8, midi: 12, debat: 18, soir: 22.5};
export const MARGE_MIN = 20;
export const editionDe = (cle) => {
  if (/^debat-/.test(cle)) return 'debat';
  if (/-flash-/.test(cle)) return null; // vidéo à la demande : pas d'heure prévue, elle part tout de suite
  return /-(midi|soir)$/.exec(cle)?.[1] ?? 'matin';
};
const sortiePrevue = (cle) => {
  const jour = /\d{4}-\d{2}-\d{2}/.exec(cle)?.[0];
  const heure = HEURES[editionDe(cle)];
  if (!jour || heure == null) return null;
  return new Date(Date.parse(`${jour}T00:00:00Z`) + heure * 3600_000);
};
// Secondes à attendre avant de publier, quand l'heure est trop proche pour être programmée (sinon 0)
export const attente = (cle, maintenant = new Date()) => {
  const a = sortiePrevue(cle);
  return a && a > maintenant && a - maintenant <= MARGE_MIN * 60_000 ? Math.ceil((a - maintenant) / 1000) : 0;
};
export const heureSortie = (cle, maintenant = new Date()) => {
  const a = sortiePrevue(cle);
  if (!a) return null;
  // plus d'un jour d'avance : date de script inhabituelle, on ne programme pas à l'aveugle
  return a - maintenant > MARGE_MIN * 60_000 && a - maintenant < 36 * 3600_000 ? a : null;
};
