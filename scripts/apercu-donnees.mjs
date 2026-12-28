// Planche d'aperçu des variantes d'écrans de données (score, film du match, stats, classement, homme du match)
// Usage : node scripts/apercu-donnees.mjs [image]  → out/donnees/<type>-<n>.png
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const racine = path.resolve(import.meta.dirname, '..');
const image = Number(process.argv[2] ?? 80);
const photos = fs.readdirSync(path.join(racine, 'public', 'photos')).flatMap((d) => fs.statSync(path.join(racine, 'public', 'photos', d)).isDirectory() ? fs.readdirSync(path.join(racine, 'public', 'photos', d)).filter((f) => f.endsWith('.jpg')).map((f) => `photos/${d}/${f}`) : []);
const photo = (i) => ({src: photos[i % photos.length], credit: 'Photo : essai · CC BY-SA 4.0 · Wikimedia Commons'});
const match = {domicile: 'Crystal Palace', exterieur: 'Arsenal', codeD: 'CRY', codeE: 'ARS', couleurD: '#1B458F', couleurE: '#EF0107', scoreD: 1, scoreE: 1};
const SCENES = {
  affiche: (i) => ({type: 'affiche', etiquette: 'Le match', competition: 'Premier League', quand: 'Terminé', stade: 'Selhurst Park', source: 'ESPN', voix: '', ...match, ...(i % 2 ? {} : {photo: photo(i)})}),
  frise: () => ({type: 'frise', etiquette: 'Le film du match', competition: 'Premier League', source: 'ESPN', voix: '', ...match, evenements: [{minute: 71, type: 'but', joueur: 'Kai Havertz', passeur: 'Martin Ødegaard', cote: 'E'}, {minute: 80, type: 'but', joueur: 'Axel Disasi', passeur: 'Daichi Kamada', cote: 'D'}, {minute: 88, type: 'rouge', joueur: 'Marc Guéhi', cote: 'D'}]}),
  duel: () => ({type: 'duel', etiquette: 'Les stats', source: 'ESPN', voix: '', ...match, lignes: [{texte: 'Possession', d: 33, e: 67}, {texte: 'Tirs', d: 6, e: 9}, {texte: 'Tirs cadrés', d: 1, e: 4}, {texte: 'Corners', d: 2, e: 7}]}),
  classement: (i) => ({type: 'classement', etiquette: 'Ce que ça change', equipe: 'Arsenal', competition: 'Premier League', source: 'ESPN', voix: '', ...(i % 2 ? {} : {photo: photo(i)}), rangs: [{rang: 1, equipe: 'Arsenal', points: 37, joues: 16}, {rang: 2, equipe: 'Manchester City', points: 34, joues: 17}, {rang: 3, equipe: 'Aston Villa', points: 31, joues: 17}, {rang: 4, equipe: 'Brighton', points: 30, joues: 17}, {rang: 5, equipe: 'Chelsea', points: 26, joues: 17}]}),
  joueur: (i) => ({type: 'joueur', etiquette: "L'homme du match", nom: 'Martin Ødegaard', club: 'Arsenal', couleur: '#EF0107', source: 'ESPN', voix: '', elements: [{valeur: 1, texte: 'passe décisive'}, {valeur: 89, texte: 'ballons touchés'}], ...(i === 2 ? {} : {photo: photo(i + 3)})}),
};
const N = {affiche: 6, frise: 4, duel: 4, classement: 4, joueur: 3};
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
fs.mkdirSync(path.join(racine, 'out', 'donnees'), {recursive: true});
const SEUL = process.argv[3]?.split(",");
for (const [type, n] of Object.entries(N)) for (let v = 0; v <= n; v++) {
  if (SEUL && !SEUL.includes(`${type}-${v}`)) continue;
  const scene = {...SCENES[type](v), variante: v};
  const inputProps = {date: '2026-12-27', edition: 'soir', titreYoutube: 'essai', scenes: [scene], nom: "Coup d'Envoi", compte: '@coupdenvoitv', voix: null, voixPiste: null, musique: null};
  const composition = await selectComposition({serveUrl, id: 'Sport', inputProps});
  await renderStill({composition, serveUrl, output: path.join(racine, 'out', 'donnees', `${type}-${v}.png`), frame: Math.min(image, composition.durationInFrames - 1), inputProps});
  process.stdout.write(`${type}-${v} `);
}
