// Bloc « avis des spectateurs » pour les consignes Gemini, lu dans data/commentaires.json (écrit par commentaires.mjs)
import fs from 'node:fs';
import path from 'node:path';

const sortie = path.join(path.resolve(import.meta.dirname, '..'), 'data', 'commentaires.json');

// Vide s'il n'y a rien de récent
export const blocCommentaires = () => {
  try {
    const c = JSON.parse(fs.readFileSync(sortie, 'utf8'));
    if (Date.now() - new Date(c.lu).getTime() > 3 * 86400000 || !c.avis?.length) return '';
    return `\n\nCE QUE DISENT LES SPECTATEURS (commentaires récents sous nos vidéos, sans nom) :\n${c.avis.slice(0, 25).map((a) => `- ${a.texte}`).join('\n')}\nTu PEUX en reprendre l'avis général en UNE phrase s'il colle au sujet (« Dans les commentaires, beaucoup voyaient le Real gagner… »). Jamais de nom, jamais d'insulte, ce sont des opinions et pas des faits. Si rien ne colle, n'en parle pas.`;
  } catch { return ''; }
};
