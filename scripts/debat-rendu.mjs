// Fabrique « Le débat » (vertical) : node scripts/debat-rendu.mjs data/debat-<clé>.json [--apercu]
// 1. Une voix Edge par personnage pour chaque réplique (public/debat/<clé>/NN.mp3).
// 2. Le volume de chaque réplique, image par image, pour animer la bouche.
// 3. Rendu Remotion de la composition « Debat » → out/<clé>.mp4 (+ fiche .json).
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {genererMusique} from './musique.mjs';

const racine = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const fichier = path.resolve(args.find((a) => !a.startsWith('--')));
const cle = path.basename(fichier, '.json');
const script = JSON.parse(fs.readFileSync(fichier, 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const FPS = 30, INTRO = 50, PAUSE = 7, TAUX = 16000;
const VOIX = {A: {voix: 'fr-FR-HenriNeural', debit: '+10%', hauteur: '-2Hz'}, B: {voix: 'fr-FR-DeniseNeural', debit: '+6%', hauteur: '+0Hz'}};

// ffmpeg livré avec Remotion
const ffmpeg = (() => {
  const base = path.join(racine, 'node_modules', '@remotion');
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  for (const d of fs.readdirSync(base).filter((n) => n.startsWith('compositor-'))) {
    const bin = path.join(base, d, exe);
    if (fs.existsSync(bin)) return {bin, dossier: path.join(base, d)};
  }
  return {bin: 'ffmpeg', dossier: null};
})();
const niveaux = (mp3) => {
  const env = {...process.env};
  if (ffmpeg.dossier) env.LD_LIBRARY_PATH = [ffmpeg.dossier, env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  const wav = `${mp3}.wav`;
  const r = spawnSync(ffmpeg.bin, ['-v', 'error', '-y', '-i', mp3, '-ar', String(TAUX), '-ac', '1', '-c:a', 'pcm_s16le', wav], {env, encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`ffmpeg : ${r.stderr}`);
  const brut = fs.readFileSync(wav);
  fs.rmSync(wav, {force: true});
  let pos = 12; // cherche le bloc « data » du WAV
  while (pos < brut.length - 8 && brut.toString('ascii', pos, pos + 4) !== 'data') pos += 8 + brut.readUInt32LE(pos + 4);
  const buf = brut.subarray(pos + 8), n = Math.floor(buf.length / 2), parImage = TAUX / FPS;
  const res = [];
  for (let i = 0; i * parImage < n; i++) {
    let s = 0, c = 0;
    for (let j = Math.floor(i * parImage); j < Math.min(n, Math.floor((i + 1) * parImage)); j++) { const v = buf.readInt16LE(j * 2) / 32768; s += v * v; c++; }
    res.push(Math.sqrt(s / Math.max(1, c)));
  }
  const tri = [...res].sort((a, b) => a - b), haut = tri[Math.floor(tri.length * 0.95)] || 1;
  return res.map((v) => Math.round(Math.min(1, Math.max(0, (v / haut - 0.08) / 0.92)) * 100) / 100);
};

const dossier = path.join(racine, 'public', 'debat', cle);
fs.rmSync(dossier, {recursive: true, force: true});
fs.mkdirSync(dossier, {recursive: true});
let t = INTRO;
const repliques = [];
for (const [i, r] of script.repliques.entries()) {
  const o = VOIX[r.qui];
  const mp3 = path.join(dossier, `${String(i + 1).padStart(2, '0')}.mp3`), txt = `${mp3}.txt`;
  fs.writeFileSync(txt, r.texte, 'utf8');
  let ok = false;
  for (let essai = 0; essai < 3 && !ok; essai++) {
    const p = spawnSync(PYTHON, ['-m', 'edge_tts', '--voice', o.voix, `--rate=${o.debit}`, `--pitch=${o.hauteur}`, '-f', txt, '--write-media', mp3], {encoding: 'utf8', env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
    ok = p.status === 0;
    if (!ok && essai === 2) throw new Error(`edge-tts : ${p.stderr}`);
  }
  fs.rmSync(txt, {force: true});
  const niv = niveaux(mp3);
  repliques.push({qui: r.qui, texte: r.texte, emotion: r.emotion ?? 'neutre', reaction: r.reaction ?? 'neutre', audio: `debat/${cle}/${path.basename(mp3)}`, debut: t, duree: niv.length, niveaux: niv});
  console.log(`🎙 ${r.qui} ${(niv.length / FPS).toFixed(1)} s : ${r.texte.slice(0, 60)}`);
  t += niv.length + PAUSE;
}
const total = t + 110;
fs.mkdirSync(path.join(racine, 'public', 'musique'), {recursive: true});
genererMusique(config.musique ?? 'pulse', total / FPS + 3, `${cle}-debat`, path.join(racine, 'public', 'musique', `${cle}.wav`));

const inputProps = {titre: script.titre, question: script.question, sujet: script.sujet, personnages: script.personnages, compte: config.compte, musique: `musique/${cle}.wav`, repliques};
const serveUrl = await bundle({entryPoint: path.join(racine, 'src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'Debat', inputProps});
fs.mkdirSync(path.join(racine, 'out'), {recursive: true});
if (args.includes('--apercu')) {
  for (const [k, fr] of [INTRO - 10, repliques[0].debut + 15, repliques[1].debut + 20, total - 40].entries()) {
    await renderStill({composition, serveUrl, frame: Math.min(composition.durationInFrames - 1, fr), inputProps, output: path.join(racine, 'out', 'apercu', `${cle}-${k + 1}.png`)});
  }
  console.log('✔ aperçus dans out/apercu');
} else {
  const sortie = path.join(racine, 'out', `${cle}.mp4`);
  await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: sortie, inputProps, x264Preset: 'veryfast', crf: 23, concurrency: 4});
  await renderStill({composition, serveUrl, frame: repliques[0].debut + 12, inputProps, output: path.join(racine, 'out', `${cle}.jpg`), imageFormat: 'jpeg', jpegQuality: 88});
  fs.writeFileSync(path.join(racine, 'out', `${cle}.json`), JSON.stringify({
    titre: script.titre, statut: 'a_valider', fichier: `${cle}.mp4`, format: 'vertical',
    description: `${script.question} ${script.personnages.A.nom} et ${script.personnages.B.nom} ne sont pas d'accord… et toi ?\n\n${script.repliques.map((r) => `${script.personnages[r.qui].nom} : ${r.texte}`).join('\n')}\n\n💬 ${script.question} Dis-le en commentaire !\n\nDonnées : ${(script.sources ?? ['ESPN']).join(', ')}.\n\n#foot #football #debat #shorts`,
  }, null, 2));
  console.log(`✔ ${sortie} (${(composition.durationInFrames / FPS).toFixed(1)} s)`);
}
