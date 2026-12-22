// L'heure de sortie de chaque vidéo (heure GMT, celle de Lomé). Valider = programmer pour cette heure ;
// la vidéo part tout de suite seulement si l'heure est déjà passée (ou dans moins de 20 min : Facebook refuse plus court).
// Matin à 8 h : à 6 h, peu de monde est en ligne (YouTube Studio, 12/2026). Pour changer une heure, c'est ici, et dans le Studio.
export const HEURES = {matin: 8, midi: 12, debat: 18, soir: 23};
export const MARGE_MIN = 20;
export const editionDe = (cle) => {
  if (/^debat-/.test(cle)) return 'debat';
  if (/-flash-/.test(cle)) return null; // vidéo à la demande : pas d'heure prévue, elle part tout de suite
  return /-(midi|soir)$/.exec(cle)?.[1] ?? 'matin';
};
export const heureSortie = (cle, maintenant = new Date()) => {
  const jour = /\d{4}-\d{2}-\d{2}/.exec(cle)?.[0];
  const heure = HEURES[editionDe(cle)];
  if (!jour || heure == null) return null;
  const a = new Date(`${jour}T${String(heure).padStart(2, '0')}:00:00Z`);
  // plus d'un jour d'avance : date de script inhabituelle, on ne programme pas à l'aveugle
  return a - maintenant > MARGE_MIN * 60_000 && a - maintenant < 36 * 3600_000 ? a : null;
};
