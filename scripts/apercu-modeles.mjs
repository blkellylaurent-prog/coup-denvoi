// Planche d'aperçu des 100 modèles d'écran Shorts : node scripts/apercu-modeles.mjs [premier] [dernier] [image]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const racine = path.resolve(import.meta.dirname, '..');
const [a = 0, b = 99, image = 75] = process.argv.slice(2).map(Number);
const photos = fs.readdirSync(path.join(racine, 'public', 'photos')).flatMap((d) => fs.statSync(path.join(racine, 'public', 'photos', d)).isDirectory() ? fs.readdirSync(path.join(racine, 'public', 'photos', d)).filter((f) => f.endsWith('.jpg')).map((f) => `photos/${d}/${f}`) : []);
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
fs.mkdirSync(path.join(racine, 'out', 'modeles'), {recursive: true});
for (let m = a; m <= b; m++) {
  const scene = {type: 'info', etiquette: 'Mercato', badge: 'Barça', titre: ['Baldé veut', 'rejoindre', 'Liverpool'], surligne: 2, detail: 'Très peu utilisé par Hansi Flick, il serait candidat au départ dès janvier.', voix: '', source: 'Foot Mercato', modele: m + 4,
    ...(m % 7 === 6 ? {} : {photo: {src: photos[m % photos.length], credit: 'Photo : essai · CC BY-SA 4.0 · Wikimedia Commons'}})};
  const inputProps = {date: '2026-12-26', edition: 'soir', titreYoutube: 'essai', scenes: [scene], nom: "Coup d'Envoi", compte: '@coupdenvoitv', voix: null, voixPiste: null, musique: null};
  const composition = await selectComposition({serveUrl, id: 'Sport', inputProps});
  await renderStill({composition, serveUrl, output: path.join(racine, 'out', 'modeles', `${String(m + 1).padStart(2, '0')}.png`), frame: Math.min(image, composition.durationInFrames - 1), inputProps});
  process.stdout.write(`${m + 1} `);
}
