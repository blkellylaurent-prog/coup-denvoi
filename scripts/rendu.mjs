// Génère la vidéo à partir d'un script JSON : node scripts/rendu.mjs data/AAAA-MM-JJ.json [--sans-voix] [--apercu]
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import {creerMoteur, genererScenes, genererScenesGemini, assemblerPiste} from './voix.mjs';
import {ajouterPhotos} from './images.mjs';
import {genererMusique} from './musique.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));
const args = process.argv.slice(2);
const fichier = path.resolve(args.find((a) => a.endsWith('.json')));
// Pas de tiret cadratin : remplacé par une virgule dans tous les textes
const sansTiret = (v) => typeof v === 'string' ? v.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ') : Array.isArray(v) ? v.map(sansTiret) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansTiret(x)])) : v;
const script = sansTiret(JSON.parse(fs.readFileSync(fichier, 'utf8')));
const cle = path.basename(fichier, '.json');
script.scenes.forEach((s, i) => { if (s.source === undefined && ['affiche', 'chiffre', 'info'].includes(s.type)) console.warn(`⚠ Scène ${i + 1} sans source`); });

// Une voix et un rythme différents selon l'édition : la chaîne ne sonne pas pareil matin, midi et soir
const VOIX_EDITION = {matin: {voix: 'fr-FR-HenriNeural', debit: '+6%', hauteur: '+0Hz'}, midi: {voix: 'fr-FR-YvesNeural', debit: '+4%', hauteur: '+0Hz'}, soir: {voix: 'fr-FR-HenriNeural', debit: '+2%', hauteur: '-3Hz'}};
if (script.edition && VOIX_EDITION[script.edition] && /^(\d{4}-\d{2}-\d{2})(-midi|-soir)?$/.test(cle)) config.voix = {...(config.voix ?? {}), edge: {...(config.voix?.edge ?? {}), ...VOIX_EDITION[script.edition]}};
let voix = null;
const nomVoix = config.voix?.edge?.voix;
if (!args.includes('--sans-voix')) {
  if (/Multilingual/i.test(nomVoix)) throw new Error('Voix multilingue interdite');
  const dossierPublic = path.join(racine, 'public');
  fs.rmSync(path.join(dossierPublic, 'voix', cle), {recursive: true, force: true});
  const moteur = await creerMoteur(config);
  // Voix Gemini d'abord (plus naturelle), Edge en secours
  voix = await genererScenesGemini(moteur, script.scenes, dossierPublic, cle, /-flash-/.test(cle) ? 'flash' : script.edition);
  if (!voix) {
    fs.rmSync(path.join(dossierPublic, 'voix', cle), {recursive: true, force: true});
    voix = await genererScenes(moteur, script.scenes, dossierPublic, cle, config);
    console.log(`🎙  Voix prête (${moteur.nom()} ${nomVoix})`);
  }
}
// Photos réelles libres de droits (Wikimedia Commons), créditées à l'écran et dans la description
let creditsPhotos = [];
if (!args.includes('--sans-photos')) {
  fs.rmSync(path.join(racine, 'public', 'photos', cle), {recursive: true, force: true});
  try { creditsPhotos = await ajouterPhotos(script, cle, path.join(racine, 'public')); console.log(`🖼  ${creditsPhotos.length} photos libres`); }
  catch (e) { console.warn(`⚠ photos : ${e.message}`); }
}
// Une seule piste de voix (pas de claquement aux raccords) ; la musique dure toute la vidéo, sans reboucler
const pisteUnique = voix ? assemblerPiste(voix, path.join(racine, 'public'), cle) : null;
const total = pisteUnique ? pisteUnique.secondes + 2 : 30;
fs.mkdirSync(path.join(racine, 'public', 'musique'), {recursive: true});
genererMusique(config.musique ?? 'pulse', total, `${cle}-sport`, path.join(racine, 'public', 'musique', `${cle}.wav`));
const inputProps = {...script, nom: config.nom, compte: config.compte, voix, voixPiste: pisteUnique?.src ?? null, musique: `musique/${cle}.wav`};

const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'Sport', inputProps});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});
if (args.includes('--apercu')) {
  fs.mkdirSync(path.join(racine, 'out', 'apercu'), {recursive: true});
  const n = 8;
  for (let k = 0; k < n; k++) {
    const frame = Math.min(composition.durationInFrames - 1, Math.round(((k + 0.6) / n) * composition.durationInFrames));
    await renderStill({composition, serveUrl, output: path.join(racine, 'out', 'apercu', `${cle}-${String(frame).padStart(4, '0')}.png`), frame, inputProps});
  }
} else {
  const sortie = path.join(racine, 'out', `${cle}.mp4`);
  await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps, x264Preset: 'veryfast'});
  await renderStill({composition, serveUrl, output: sortie.replace('.mp4', '.jpg'), frame: 40, inputProps, imageFormat: 'jpeg', jpegQuality: 90});
  const sources = [...new Set(script.scenes.map((s) => s.source).filter(Boolean))];
  fs.writeFileSync(sortie.replace('.mp4', '.json'), JSON.stringify({
    // Mots-clés YouTube : les clubs, joueurs et compétitions de la vidéo (ce que les gens cherchent)
    tags: [...new Set([...script.scenes.flatMap((s) => [s.domicile, s.exterieur, s.equipe, s.club, s.nom, s.competition]), 'football', 'foot', 'actu foot', 'résultats foot', 'Coup d\'Envoi'].filter((t) => t && t.length <= 30))].reduce((a, t) => (a.join(',').length + t.length < 450 ? [...a, t] : a), []),
    ...(script.alerte ? {alerte: script.alerte} : {}),
    titre: script.titreYoutube, statut: script.statut ?? 'brouillon', fichier: path.basename(sortie),
    description: `${script.scenes.map((s) => s.voix).slice(1, -1).join(' ')}\n\n💬 ${String(script.scenes.at(-1)?.voix ?? '').split('?')[0].trim() ? String(script.scenes.at(-1).voix).split('?')[0].trim() + ' ? ' : ''}Ton avis en commentaire : on lit tout et on en parle dans les prochaines vidéos.\n\nSources : ${sources.join(', ')}${creditsPhotos.length ? `\n\nPhotos (licences libres) :\n${creditsPhotos.join('\n')}` : ''}\n\n${config.hashtags}`,
  }, null, 2));
  console.log(`✔ ${sortie} (${(composition.durationInFrames / composition.fps).toFixed(1)} s)`);
}
