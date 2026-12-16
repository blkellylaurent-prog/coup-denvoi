export const FPS = 30;
export const MARGE_VOIX = 8;  // petit silence avant la voix
export const FIN_SCENE = 12;  // respiration après la voix
export type Segment = {texte: string; debut: number; fin: number};
export type Piste = {src: string; duree: number; segments?: Segment[]};
export type SceneSport =
  | {type: 'intro'; surtitre: string; lignes: string[]; voix: string; variante?: number; couleurs?: string[]}
  | {type: 'affiche'; etiquette: string; competition: string; domicile: string; exterieur: string; codeD: string; codeE: string; couleurD: string; couleurE: string; quand: string; scoreD?: number; scoreE?: number; contexte?: string; voix: string; source?: string}
  | {type: 'chiffre'; etiquette: string; valeur: number; texte: string; detail?: string; voix: string; source?: string}
  | {type: 'info'; etiquette: string; badge?: string; titre: string[]; surligne?: number; detail?: string; afrique?: boolean; voix: string; source?: string}
  | {type: 'trio'; etiquette: string; elements: {valeur: number; texte: string}[]; voix: string; source?: string}
  | {type: 'question'; etiquette: string; question: string; options?: string[]; voix: string}
  | {type: 'fin'; titre: string; voix: string};
export type Script = {date: string; titreYoutube: string; statut?: string; theme?: string; format?: string; edition?: string; scenes: SceneSport[]};
const MIN = 3;
export const calculer = (scenes: SceneSport[], voix?: (Piste | null)[] | null) => {
  const durees = scenes.map((_, i) => Math.max(MIN * FPS, voix?.[i] ? MARGE_VOIX + Math.ceil(voix[i]!.duree * FPS) + FIN_SCENE : MIN * FPS));
  const debuts: number[] = []; let t = 0;
  for (const d of durees) { debuts.push(t); t += d; }
  return {durees, debuts, total: t};
};
