// Fabrique « Le grand tour » : node scripts/hebdo-rendu.mjs data/hebdo-script-AAAA-MM-JJ.json [--sans-voix] [--apercu]
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {creerMoteur, genererScenes} from './voix.mjs';
import {genererMusique} from './musique.mjs';
import {imagesDeFond} from './images.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));
const args = process.argv.slice(2);
const fichier = path.resolve(args.find((a) => a.endsWith('.json')));
// Pas de tiret cadratin : remplacé par une virgule dans tous les textes
const sansTiret = (v) => typeof v === 'string' ? v.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ') : Array.isArray(v) ? v.map(sansTiret) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansTiret(x)])) : v;
const script = sansTiret(JSON.parse(fs.readFileSync(fichier, 'utf8')));
script.titreYoutube = String(script.titreYoutube ?? '').replace('Le grand tour Liga et Premier League', 'Le grand tour du foot européen');
const cle = path.basename(fichier, '.json');

let voix = null;
if (!args.includes('--sans-voix')) {
  if (/Multilingual/i.test(config.voix?.edge?.voix ?? '')) throw new Error('Voix multilingue interdite');
  const dossierPublic = path.join(racine, 'public');
  fs.rmSync(path.join(dossierPublic, 'voix', cle), {recursive: true, force: true});
  const moteur = await creerMoteur(config);
  voix = await genererScenes(moteur, script.chapitres, dossierPublic, cle, config);
  console.log(`🎙  Voix prête (${moteur.nom()})`);
}
const secondes = voix ? voix.reduce((a, p) => a + (p ? p.duree + 1.0 + 0.7 : 5), 0) : 60;
console.log(`Durée estimée : ${(secondes / 60).toFixed(1)} min`);
// Le grand tour (résultats) vise un peu plus de 8 min : au-dessus, YouTube permet les publicités en milieu de vidéo
if (voix && script.partie !== 'avant' && secondes < 490) console.warn(`⚠ Moins de 8 min (${(secondes / 60).toFixed(1)} min) : pas de publicité en milieu de vidéo pour cette édition.`);
fs.mkdirSync(path.join(racine, 'public', 'musique'), {recursive: true});
genererMusique(config.musique ?? 'pulse', secondes + 5, `${script.date}-hebdo`, path.join(racine, 'public', 'musique', `${cle}.wav`));
// Photos d'ambiance libres en fond (Openverse sans clé, ou Pixabay / Pexels si une clé existe)
const images = !args.includes('--sans-images') ? await imagesDeFond(script.chapitres, path.join(racine, 'public'), cle) : {fonds: script.chapitres.map(() => null), credits: []};
script.chapitres.forEach((c, i) => { if (images.fonds[i]) c.fond = images.fonds[i]; });
const inputProps = {...script, nom: config.nom, compte: config.compte, voix, musique: `musique/${cle}.wav`};

const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'Hebdo', inputProps});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});
if (args.includes('--apercu')) {
  fs.mkdirSync(path.join(racine, 'out', 'apercu'), {recursive: true});
  const n = script.chapitres.length;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const d = voix?.[i] ? 8 + Math.ceil(voix[i].duree * 30) + 20 : 150;
    const frame = Math.min(composition.durationInFrames - 1, t + Math.round(d * 0.7));
    await renderStill({composition, serveUrl, output: path.join(racine, 'out', 'apercu', `${cle}-${String(i + 1).padStart(2, '0')}-${script.chapitres[i].id}.png`), frame, inputProps});
    t += d;
  }
} else {
  const sortie = path.join(racine, 'out', `${cle}.mp4`);
  await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps, x264Preset: 'veryfast', crf: 29, concurrency: 4});
  await renderStill({composition, serveUrl, output: sortie.replace('.mp4', '.jpg'), frame: 45, inputProps, imageFormat: 'jpeg', jpegQuality: 90});
  // Description : chapitres horodatés, sources, mention synthétique
  let t = 0; const lignes = [];
  script.chapitres.forEach((c, i) => {
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    lignes.push(`${m}:${String(s).padStart(2, '0')} ${c.type === 'intro' ? 'Introduction' : c.type === 'fin' ? 'Conclusion' : c.titre}`);
    t += voix?.[i] ? (8 + Math.ceil(voix[i].duree * 30) + 20) / 30 : 5;
  });
  const sources = [...new Set(script.chapitres.flatMap((c) => (c.source ?? '').split(', ')).filter(Boolean))];
  fs.writeFileSync(sortie.replace('.mp4', '.json'), JSON.stringify({
    titre: script.titreYoutube, statut: script.statut ?? 'brouillon', fichier: path.basename(sortie), format: 'paysage',
    description: `${script.partie === 'avant' ? 'La semaine qui arrive dans le football européen : prochaines rencontres des grands clubs (PSG, Real Madrid, Barça, Bayern, clubs anglais et italiens), grosses affiches des championnats et des coupes, ce qui se joue au classement et l’histoire du moment. Le grand tour des résultats sort chaque dimanche soir.' : 'Le tour de la semaine du football européen (Liga, Premier League, Ligue 1, Serie A, Bundesliga, Ligue des champions et coupes) : grands matchs, résultats, classements, chiffres et buteurs. La semaine qui arrive sort lundi matin.'}

${script.partie === 'avant' ? '💬 Ton pronostic pour les grosses affiches ? Écris-le en commentaire : on regarde qui avait vu juste dans le grand tour de dimanche.' : '💬 Le match de la semaine pour toi ? Dis-le en commentaire, on lit tout et on en parle dans les prochaines vidéos.'}\n\n${lignes.join('\n')}\n\nSources : ${sources.join(', ')}. Données : ESPN.${images.credits.length ? ` Photos d'ambiance libres de droits : ${images.credits.join(', ')}.` : ''} Voix et visuels générés par ordinateur ; aucune image de match.\n\n#foot #football #liga #premierleague #realmadrid #barca #resume`,
  }, null, 2));
  console.log(`✔ ${sortie} (${(composition.durationInFrames / composition.fps / 60).toFixed(1)} min)`);
}
