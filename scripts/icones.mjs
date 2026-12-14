// Construit src/icones.json : les dessins au trait utilisés en décor animé des vidéos paysage,
// tirés des icônes Tabler (https://tabler.io/icons, licence MIT, voir LICENCES.md). Même méthode que Verset du jour et Tech en 60.
// Usage : node scripts/icones.mjs   (à relancer après avoir modifié la liste)
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const racine = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const noeuds = require('@tabler/icons/tabler-nodes-outline.json');

// Trois dessins par type de chapitre
export const DESSINS = {
  intro: ['ball-football', 'building-stadium', 'trophy'],
  resultats: ['scoreboard', 'ball-football', 'flame'],
  bref: ['list-numbers', 'soccer-field', 'ball-football'],
  classement: ['podium', 'chart-bar', 'arrow-big-up-lines'],
  histoire: ['news', 'sparkles', 'star'],
  tops: ['crown', 'trophy', 'medal'],
  chiffres: ['chart-line', 'target-arrow', 'bolt'],
  buteurs: ['ball-football', 'run', 'target-arrow'],
  prochaines: ['calendar-event', 'clock', 'map-pin'],
  agenda: ['calendar-week', 'building-stadium', 'stopwatch'],
  fin: ['confetti', 'trophy', 'ball-football'],
};
const sortie = {parType: DESSINS, traits: {}};
for (const nom of new Set(Object.values(DESSINS).flat())) {
  if (!noeuds[nom]) throw new Error(`Icône inconnue : ${nom}`);
  // on enlève le carré invisible de 24×24 que Tabler met au début de chaque icône
  sortie.traits[nom] = noeuds[nom].filter(([, a]) => a.stroke !== 'none');
}
fs.writeFileSync(path.join(racine, 'src/icones.json'), JSON.stringify(sortie));
console.log(`✔ ${Object.keys(sortie.traits).length} dessins → src/icones.json`);
