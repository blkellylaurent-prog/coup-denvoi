// Musique créée par le code (aucun fichier externe, aucun droit d'auteur) : un petit synthétiseur qui écrit un WAV.
//   « doux »  : nappes d'accords lentes + clochettes (Verset du jour)
//   « pulse » : rythme léger, basse et accords (Tech en 60)
// La tonalité et l'enchaînement d'accords changent selon la « graine » (la date) : jamais deux fois la même musique.
// Usage : node scripts/musique.mjs <doux|pulse> <durée en s> <graine> <fichier.wav>
import fs from 'node:fs';
import path from 'node:path';

const TAUX = 44100;

// petit générateur pseudo-aléatoire reproductible
const hasard = (graine) => {
  let h = 2166136261;
  for (const c of String(graine)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
};
const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

// enchaînements d'accords (degrés de la gamme majeure, en demi-tons depuis la tonique)
const PROGRESSIONS = [
  [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], // I maj7 – vi – IV – V
  [[0, 4, 7, 14], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 19]], // I – IV – vi – V
  [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 11], [7, 11, 14, 17]], // vi – IV – I – V
  [[0, 4, 7, 11], [4, 7, 11, 14], [5, 9, 12, 16], [5, 8, 12, 15]], // I – iii – IV – iv
];

export const genererMusique = (style, duree, graine, sortie) => {
  const r = hasard(`${style}-${graine}`);
  const n = Math.round(duree * TAUX);
  const g = new Float32Array(n); // canal gauche
  const d = new Float32Array(n); // canal droit
  const tonique = 48 + Math.floor(r() * 7); // do à fa#
  const prog = PROGRESSIONS[Math.floor(r() * PROGRESSIONS.length)];
  const ajouter = (t0, dureeNote, f, vol, forme = 'sinus', pan = 0, attaque = 0.02, chute = 0.3) => {
    const i0 = Math.floor(t0 * TAUX);
    const i1 = Math.min(n, Math.floor((t0 + dureeNote + chute) * TAUX));
    for (let i = Math.max(0, i0); i < i1; i++) {
      const t = (i - i0) / TAUX;
      let env = t < attaque ? t / attaque : t < dureeNote ? 1 : Math.exp(-(t - dureeNote) / (chute / 3));
      env *= Math.min(1, (i1 - i) / (TAUX * 0.02)); // la note s'éteint jusqu'à zéro (sinon petit clic à la coupure)
      const ph = 2 * Math.PI * f * t;
      let v = forme === 'sinus' ? Math.sin(ph)
        : forme === 'doux' ? Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph)
        : forme === 'cloche' ? Math.sin(ph) * Math.exp(-t * 3) + 0.3 * Math.sin(2.76 * ph) * Math.exp(-t * 6)
        : Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.33 * Math.sin(3 * ph); // « basse »
      v *= env * vol;
      g[i] += v * (1 - pan) * 0.5 * 2; d[i] += v * (1 + pan) * 0.5 * 2;
    }
  };

  if (style === 'doux') {
    const parAccord = duree / 4;
    prog.forEach((acc, k) => {
      const t0 = k * parAccord;
      acc.forEach((deg, j) => {
        ajouter(t0, parAccord, freq(tonique + deg), 0.07, 'doux', (j - 1.5) * 0.3, 0.9, 1.6); // nappe lente
        ajouter(t0, parAccord, freq(tonique + deg) * 1.003, 0.04, 'sinus', -(j - 1.5) * 0.3, 1.1, 1.6); // léger désaccord : chaleur
      });
      ajouter(t0, parAccord, freq(tonique + acc[0] - 12), 0.06, 'sinus', 0, 0.8, 1.5); // basse douce
      // clochettes : quelques notes de l'accord, au hasard
      for (let b = 0; b < 3; b++) {
        if (r() < 0.75) ajouter(t0 + (b + 0.3) * parAccord / 3, 0.2, freq(tonique + 24 + acc[Math.floor(r() * acc.length)]), 0.05, 'cloche', r() * 1.2 - 0.6, 0.005, 1.8);
      }
    });
  } else {
    const bpm = 112 + Math.floor(r() * 16);
    const temps = 60 / bpm;
    const nbTemps = Math.floor(duree / temps);
    for (let b = 0; b < nbTemps; b++) {
      const t0 = b * temps;
      const acc = prog[Math.floor(b / 4) % prog.length];
      // grosse caisse sur chaque temps : sinus qui descend vite
      const i0 = Math.floor(t0 * TAUX);
      for (let i = i0; i < Math.min(n, i0 + TAUX * 0.25); i++) {
        const t = (i - i0) / TAUX;
        const v = Math.sin(2 * Math.PI * (50 + 110 * Math.exp(-t * 30)) * t) * Math.exp(-t * 14) * 0.5;
        g[i] += v; d[i] += v;
      }
      // charleston entre les temps : bruit très court
      const j0 = Math.floor((t0 + temps / 2) * TAUX);
      for (let i = j0; i < Math.min(n, j0 + TAUX * 0.05); i++) {
        const t = (i - j0) / TAUX;
        const v = (r() * 2 - 1) * Math.exp(-t * 90) * 0.12;
        g[i] += v * 0.8; d[i] += v * 1.2;
      }
      // basse sur la fondamentale, accords en notes piquées
      ajouter(t0, temps * 0.45, freq(tonique + acc[0] - 12), 0.09, 'basse', 0, 0.01, 0.08);
      if (b % 2 === 1) acc.slice(0, 3).forEach((deg, j) => ajouter(t0 + temps / 2, temps * 0.3, freq(tonique + 12 + deg), 0.035, 'doux', (j - 1) * 0.5, 0.01, 0.15));
    }
    // nappe de fond très discrète
    prog.forEach((acc, k) => acc.forEach((deg) => ajouter(k * duree / 4, duree / 4, freq(tonique + 12 + deg), 0.015, 'sinus', 0, 0.5, 0.8)));
  }

  // écho léger (impression d'espace), fondu d'entrée et de sortie, normalisation
  const retard = Math.floor(TAUX * (style === 'doux' ? 0.31 : 0.19));
  for (let i = retard; i < n; i++) { g[i] += d[i - retard] * 0.28; d[i] += g[i - retard] * 0.28; }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(g[i]), Math.abs(d[i]));
  const fin = TAUX * 1.2;
  const pcm = Buffer.alloc(44 + n * 4);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write('WAVE', 8); pcm.write('fmt ', 12);
  pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(TAUX, 24);
  pcm.writeUInt32LE(TAUX * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const fondu = Math.min(1, i / (TAUX * 0.4), (n - i) / fin);
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (g[i] / max) * 0.85 * fondu)) * 32767), 44 + i * 4);
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (d[i] / max) * 0.85 * fondu)) * 32767), 46 + i * 4);
  }
  fs.mkdirSync(path.dirname(sortie), {recursive: true});
  fs.writeFileSync(sortie, pcm);
  return sortie;
};

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [style = 'doux', duree = '10', graine = 'essai', sortie = 'out/musique.wav'] = process.argv.slice(2);
  console.log(`🎵 ${genererMusique(style, Number(duree), graine, sortie)}`);
}
