// Voix off gratuite, sans clé d'API.
//  - moteur "edge"  : voix neuronales Microsoft Edge via edge-tts (très naturelles, nécessite Internet)
//  - moteur "piper" : synthèse hors ligne (https://github.com/OHF-Voice/piper1-gpl), utilisée aussi en secours
// Le texte est découpé en phrases ; chaque phrase est synthétisée à part puis recollée avec de vraies pauses
// (plus longues après un point qu'après un point-virgule), ce qui donne un rythme posé et naturel.
// Prérequis : `pip install -r requirements.txt`
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const DOSSIER_MODELES = path.join(racine, '.voix');
const TAUX = 24000; // Hz, mono, 16 bits

// Python : variable PYTHON, sinon "python3" (Linux/Mac) ou "python" (Windows)
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

// ---------- ffmpeg (celui livré avec Remotion, sinon celui du système) ----------
const trouverFfmpeg = () => {
  if (process.env.FFMPEG) return {bin: process.env.FFMPEG, dossier: null};
  const base = path.join(racine, 'node_modules', '@remotion');
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base).filter((n) => n.startsWith('compositor-'))) {
      const bin = path.join(base, d, exe);
      if (fs.existsSync(bin)) return {bin, dossier: path.join(base, d)};
    }
  }
  return {bin: 'ffmpeg', dossier: null};
};
const FFMPEG = trouverFfmpeg();

const versPcm = (entree) => {
  const sortie = `${entree}.pcm.wav`;
  const env = {...process.env};
  if (FFMPEG.dossier) env.LD_LIBRARY_PATH = [FFMPEG.dossier, env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  const r = spawnSync(FFMPEG.bin, ['-v', 'error', '-y', '-i', entree, '-ar', String(TAUX), '-ac', '1', '-c:a', 'pcm_s16le', sortie], {env, encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`ffmpeg a échoué : ${r.stderr || r.error}`);
  const echantillons = lireWav(sortie);
  fs.rmSync(sortie, {force: true});
  return echantillons;
};

// ---------- WAV ----------
const lireWav = (fichier) => {
  const b = fs.readFileSync(fichier);
  let pos = 12;
  while (pos < b.length - 8) {
    const id = b.toString('ascii', pos, pos + 4);
    const taille = b.readUInt32LE(pos + 4);
    if (id === 'data') {
      const n = Math.floor(Math.min(taille, b.length - pos - 8) / 2);
      const out = new Int16Array(n);
      for (let i = 0; i < n; i++) out[i] = b.readInt16LE(pos + 8 + i * 2);
      return out;
    }
    pos += 8 + taille + (taille % 2);
  }
  throw new Error(`WAV invalide : ${fichier}`);
};

const ecrireWav = (fichier, ech) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + ech.length * 2, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(TAUX, 24); h.writeUInt32LE(TAUX * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(ech.length * 2, 40);
  fs.mkdirSync(path.dirname(fichier), {recursive: true});
  fs.writeFileSync(fichier, Buffer.concat([h, Buffer.from(ech.buffer, ech.byteOffset, ech.byteLength)]));
};

// Retire le silence au début et à la fin d'une phrase (les pauses sont ensuite maîtrisées)
const rogner = (ech, seuil = 400) => {
  let a = 0, b = ech.length - 1;
  while (a < b && Math.abs(ech[a]) < seuil) a++;
  while (b > a && Math.abs(ech[b]) < seuil) b--;
  const marge = Math.round(TAUX * 0.08);
  return ech.subarray(Math.max(0, a - marge), Math.min(ech.length, b + marge));
};

// Petit fondu pour éviter les clics aux raccords
const adoucir = (ech) => {
  const n = Math.min(ech.length >> 1, Math.round(TAUX * 0.01));
  const out = Int16Array.from(ech);
  for (let i = 0; i < n; i++) {
    out[i] = Math.round(out[i] * (i / n));
    out[out.length - 1 - i] = Math.round(out[out.length - 1 - i] * (i / n));
  }
  return out;
};

// ---------- Moteurs ----------
export const preparerModele = async (nom) => {
  fs.mkdirSync(DOSSIER_MODELES, {recursive: true});
  const onnx = path.join(DOSSIER_MODELES, `${nom}.onnx`);
  const [langue, locuteur, qualite] = nom.split('-');
  const base = `https://huggingface.co/rhasspy/piper-voices/resolve/main/${langue.split('_')[0]}/${langue}/${locuteur}/${qualite}/${nom}`;
  for (const [fichier, url] of [[onnx, `${base}.onnx`], [`${onnx}.json`, `${base}.onnx.json`]]) {
    if (fs.existsSync(fichier)) continue;
    console.log(`↓ Téléchargement de la voix ${path.basename(fichier)}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Voix introuvable (${res.status}) : ${url}`);
    fs.writeFileSync(fichier, Buffer.from(await res.arrayBuffer()));
  }
  return onnx;
};

const lancer = (args, quoi) => {
  const r = spawnSync(PYTHON, args, {encoding: 'utf8', env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
  if (r.status !== 0) throw new Error(`${quoi} a échoué (${PYTHON} ${args.slice(0, 2).join(' ')}). As-tu fait "pip install -r requirements.txt" ?\n${r.stderr || r.error}`);
};

const phraseEdge = (texte, fichier, o) => {
  const entree = `${fichier}.txt`;
  fs.writeFileSync(entree, texte, 'utf8');
  try {
    for (let essai = 1; ; essai++) {
      try {
        lancer(['-m', 'edge_tts', '--voice', o.voix, `--rate=${o.debit}`, `--pitch=${o.hauteur}`, '-f', entree, '--write-media', fichier], 'edge-tts');
        return;
      } catch (e) {
        if (essai >= 3) throw e;
      }
    }
  } finally {
    fs.rmSync(entree, {force: true});
  }
};

const phrasePiper = (texte, fichier, o) => {
  const entree = `${fichier}.txt`;
  fs.writeFileSync(entree, texte, 'utf8');
  try {
    lancer(['-m', 'piper', '-m', o.modeleOnnx, '-i', entree, '-f', fichier,
      '--length-scale', String(1 / o.vitesse), '--noise-scale', '0.7', '--noise-w-scale', '0.9'], 'Piper');
  } finally {
    fs.rmSync(entree, {force: true});
  }
};

// Crée le synthétiseur selon config.json (avec secours Piper si edge-tts ne répond pas)
export const creerMoteur = async (config) => {
  const c = config.voix ?? {};
  const edge = {voix: 'fr-FR-DeniseNeural', debit: '-8%', hauteur: '-2Hz', ...(c.edge ?? {})};
  if (Array.isArray(edge.voix)) edge.voix = edge.voix[0];
  const piper = {modele: 'fr_FR-siwis-medium', vitesse: 0.9, ...(c.piper ?? {})};
  let moteur = c.moteur ?? 'edge';
  // Mots que la voix prononce mal (noms de marques, mots anglais) : orthographe phonétique, pour l'oral seulement
  const prononciation = c.prononciation ?? {};
  // - les plus longs d'abord (« ChatGPT » avant « GPT ») ; caractères spéciaux protégés (« C++ »)
  // - un mot écrit en minuscules (« startup ») est cherché sans tenir compte des majuscules ;
  //   un sigle ou une marque (« IA », « Meta ») seulement tel quel, pour ne pas toucher « ia » ou « méta »
  const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regles = Object.entries(prononciation)
    .sort((a, b) => b[0].length - a[0].length)
    .map(([mot, dit]) => [
      new RegExp(String.raw`(?<![\p{L}\d])${echapper(mot)}(?![\p{L}\d])`, mot === mot.toLowerCase() ? 'giu' : 'gu'),
      dit,
    ]);
  const prononcer = (t) => regles.reduce((acc, [re, dit]) => acc.replace(re, dit), t);
  const tmp = path.join(racine, '.voix', 'tmp');
  fs.mkdirSync(tmp, {recursive: true});
  let n = 0;

  const assurerPiper = async () => {
    if (!piper.modeleOnnx) piper.modeleOnnx = await preparerModele(piper.modele);
  };
  if (moteur === 'piper') await assurerPiper();

  const phrase = async (texteEcrit) => {
    const texte = prononcer(texteEcrit);
    const base = path.join(tmp, `p${n++}`);
    if (moteur === 'edge') {
      try {
        phraseEdge(texte, `${base}.mp3`, edge);
        const ech = versPcm(`${base}.mp3`);
        fs.rmSync(`${base}.mp3`, {force: true});
        return adoucir(rogner(ech));
      } catch (e) {
        console.warn(`⚠ edge-tts indisponible, passage à Piper (hors ligne).\n${e.message.split('\n')[0]}`);
        moteur = 'piper';
      }
    }
    await assurerPiper();
    phrasePiper(texte, `${base}.wav`, piper);
    const ech = versPcm(`${base}.wav`);
    fs.rmSync(`${base}.wav`, {force: true});
    return adoucir(rogner(ech));
  };
  return {phrase, prononcer, nom: () => moteur};
};

// ---------- Découpage et pauses ----------
const PAUSES = {virgule: 0, pointVirgule: 0.45, point: 0.7};

// Coupe aux ; : . ! ? (les virgules restent dans la phrase : la voix les respire d'elle-même)
export const phrases = (texte) =>
  (texte.match(/[^;:.!?…]+[;:.!?…»"]*\s*/g) ?? [texte]).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s));

const pauseApres = (p, pauses) => (/[.!?…]["»]?$/.test(p) ? pauses.point : /[;:]$/.test(p) ? pauses.pointVirgule : pauses.virgule);

// Synthétise un texte phrase par phrase et renvoie la piste + le minutage de chaque phrase
const piste = async (moteur, texte, fichier, pauses) => {
  const morceaux = phrases(texte);
  const blocs = [];
  const segments = [];
  let t = 0;
  for (let i = 0; i < morceaux.length; i++) {
    const ech = await moteur.phrase(morceaux[i]);
    segments.push({texte: morceaux[i], debut: t / TAUX, fin: (t + ech.length) / TAUX});
    blocs.push(ech);
    t += ech.length;
    if (i < morceaux.length - 1) {
      const silence = new Int16Array(Math.round(pauseApres(morceaux[i], pauses) * TAUX));
      blocs.push(silence);
      t += silence.length;
    }
  }
  const tout = new Int16Array(t);
  let pos = 0;
  for (const b of blocs) { tout.set(b, pos); pos += b.length; }
  ecrireWav(fichier, tout);
  return {duree: t / TAUX, segments};
};

// Génère une piste par scène (texte du champ "voix") et renvoie, pour chaque scène,
// son chemin (relatif à public/), sa durée et le minutage de chaque phrase (pour les sous-titres).
export const genererScenes = async (moteur, scenes, dossierPublic, cle, config) => {
  const pauses = {...PAUSES, ...(config.voix?.pauses ?? {})};
  const res = [];
  for (let i = 0; i < scenes.length; i++) {
    const texte = scenes[i].voix?.trim();
    if (!texte) { res.push(null); continue; }
    const rel = `voix/${cle}/scene-${String(i + 1).padStart(2, '0')}.wav`;
    const {duree, segments} = await piste(moteur, texte, path.join(dossierPublic, rel), pauses);
    res.push({src: rel, duree, segments});
  }
  return res;
};

// ---------- Voix Gemini (plus naturelle) ----------
// Un seul appel pour toute la vidéo (le quota gratuit est compté en appels), puis la piste est coupée
// en scènes et en phrases sur les silences les plus proches des coupures attendues.
// Au moindre doute (appel refusé, découpage incohérent), on renvoie null et Edge prend le relais.
const VOIX_GEMINI = {matin: 'Puck', midi: 'Charon', soir: 'Fenrir', flash: 'Orus'};
const silences = (ech, minDuree = 0.22) => {
  const pas = Math.round(TAUX * 0.02);
  const res = [];
  let debut = -1;
  for (let i = 0; i + pas <= ech.length; i += pas) {
    let s = 0;
    for (let j = i; j < i + pas; j += 4) s += Math.abs(ech[j]);
    const calme = s / (pas / 4) < 300;
    if (calme && debut < 0) debut = i;
    if (!calme && debut >= 0) { if ((i - debut) / TAUX >= minDuree) res.push({debut, fin: i, milieu: (debut + i) >> 1}); debut = -1; }
  }
  return res;
};
// Coupe [a, b) en n morceaux dont les longueurs suivent les poids, en s'accrochant aux silences
const couper = (sil, a, b, poids, tolerance) => {
  const tot = poids.reduce((x, y) => x + y, 0);
  const coupes = [a];
  let cumul = 0;
  for (let k = 0; k < poids.length - 1; k++) {
    cumul += poids[k];
    const attendu = a + ((b - a) * cumul) / tot;
    const prec = coupes.at(-1);
    const cand = sil.filter((x) => x.milieu > prec + TAUX * 0.3 && x.milieu < b - TAUX * 0.3);
    if (!cand.length) return null;
    const best = cand.reduce((m, x) => (Math.abs(x.milieu - attendu) < Math.abs(m.milieu - attendu) ? x : m));
    if (Math.abs(best.milieu - attendu) > tolerance * (b - a)) return null;
    coupes.push(best.milieu);
  }
  coupes.push(b);
  return coupes;
};
let modeleTts;
const trouverModeleTts = async (cle) => {
  if (modeleTts) return modeleTts;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {headers: {'x-goog-api-key': cle}});
  const j = await r.json();
  const noms = (j.models ?? []).map((m) => m.name.replace('models/', '')).filter((n) => /tts/i.test(n) && !/pro/i.test(n));
  noms.sort((x, y) => (/preview/.test(x) ? 1 : 0) - (/preview/.test(y) ? 1 : 0) || y.localeCompare(x));
  modeleTts = noms[0];
  return modeleTts;
};
export const genererScenesGemini = async (moteur, scenes, dossierPublic, cle, edition) => {
  const apiCle = process.env.GEMINI_API_KEY;
  if (!apiCle || process.env.VOIX_EDGE) return null;
  try {
    const modele = await trouverModeleTts(apiCle);
    if (!modele) throw new Error('aucun modèle de voix Gemini');
    const voix = VOIX_GEMINI[edition] ?? 'Orus';
    const idx = scenes.map((s, i) => (s.voix?.trim() ? i : -1)).filter((i) => i >= 0);
    const textes = idx.map((i) => moteur.prononcer(scenes[i].voix.trim()));
    const consigne = `Lis ce texte en français comme un journaliste sportif à la radio : voix vivante et chaleureuse, rythme soutenu mais naturel, un peu plus d'énergie sur les scores et les buts, sans exagérer. Marque une vraie pause entre chaque paragraphe. Ne dis rien d'autre que le texte.\n\n${textes.join('\n\n')}`;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
      method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': apiCle},
      body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {responseModalities: ['AUDIO'], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: voix}}}}}),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`${modele} ${r.status} : ${j.error?.message?.slice(0, 160) ?? ''}`);
    const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part) throw new Error('pas d’audio dans la réponse');
    const taux = Number(/rate=(\d+)/.exec(part.inlineData.mimeType ?? '')?.[1] ?? TAUX);
    if (taux !== TAUX) throw new Error(`fréquence inattendue ${taux}`);
    const buf = Buffer.from(part.inlineData.data, 'base64');
    const tout = rogner(new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength >> 1));
    const car = textes.reduce((n, t) => n + t.length, 0);
    const dureeTot = tout.length / TAUX;
    // Débit plausible : entre 10 et 26 caractères par seconde, sinon la voix a sauté ou répété du texte
    if (car / dureeTot < 10 || car / dureeTot > 26) throw new Error(`débit incohérent (${(car / dureeTot).toFixed(1)} car/s)`);
    const sil = silences(tout);
    const coupes = couper(sil, 0, tout.length, textes.map((t) => t.length + 25), 0.12);
    if (!coupes) throw new Error('découpage en scènes impossible');
    const res = scenes.map(() => null);
    for (let k = 0; k < idx.length; k++) {
      const morceau = adoucir(rogner(tout.subarray(coupes[k], coupes[k + 1])));
      const rel = `voix/${cle}/scene-${String(idx[k] + 1).padStart(2, '0')}.wav`;
      ecrireWav(path.join(dossierPublic, rel), morceau);
      // sous-titres : phrases calées sur les silences de la scène, sinon au prorata des caractères
      const ph = phrases(scenes[idx[k]].voix.trim());
      const silS = silences(morceau, 0.12);
      const c2 = couper(silS, 0, morceau.length, ph.map((p) => p.length + 8), 0.2)
        ?? ph.reduce((acc, p, i) => (acc.push(acc[i] + (morceau.length * (p.length + 8)) / ph.reduce((n, q) => n + q.length + 8, 0)), acc), [0]);
      const segments = ph.map((p, i) => ({texte: p, debut: c2[i] / TAUX, fin: c2[i + 1] / TAUX}));
      const duree = morceau.length / TAUX;
      const attendu = (dureeTot * (textes[k].length + 25)) / (car + 25 * idx.length);
      if (duree < attendu * 0.4 || duree > attendu * 2.2) throw new Error(`scène ${idx[k] + 1} incohérente`);
      res[idx[k]] = {src: rel, duree, segments};
    }
    console.log(`🎙 Voix Gemini (${modele}, ${voix}) : ${dureeTot.toFixed(1)} s`);
    return res;
  } catch (e) {
    console.warn(`⚠ Voix Gemini indisponible, voix Edge à la place : ${e.message}`);
    return null;
  }
};
