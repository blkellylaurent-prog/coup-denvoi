// Accès à ESPN, poli et honnête : peu de requêtes à la fois avec une pause, mémoire des jours terminés,
// et un refus (403, 429, 5xx) n'est jamais confondu avec « aucun match ».
// Pas de contournement : même client, même adresse ; si ESPN refuse, on attend puis on le dit.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
export const DOSSIER_CACHE = path.join(racine, 'data', 'cache-espn');
const PARALLELE = 2; // requêtes simultanées au plus
const PAUSE_MS = Number(process.env.ESPN_PAUSE_MS ?? 400); // entre deux requêtes d'un même fil
const ATTENTES_MS = (process.env.ESPN_ATTENTES_MS ?? '60000,180000').split(',').map(Number); // nouvel essai après un refus
const lecteur = globalThis.__espnFetch ?? fetch; // les tests remplacent fetch par de fausses réponses

export const etat = {demandes: 0, requetes: 0, cache: 0, refus: 0, erreurs: 0, codes: {}, refusesFinal: 0, coupe: false};
const COUPE_APRES = 3; // après 3 ressources refusées malgré les nouveaux essais, on n'insiste plus (ESPN nous bloque)
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// File d'attente : PARALLELE fils, une pause entre deux requêtes
let actifs = 0;
const attente = [];
const prendre = () => new Promise((r) => { if (actifs < PARALLELE) { actifs++; r(); } else attente.push(r); });
const rendre = async () => { await dormir(PAUSE_MS); const s = attente.shift(); if (s) s(); else actifs--; };

// Renvoie {ok, json, refus} ; refus = true si ESPN a refusé même après les nouveaux essais
export const lireEspn = async (url) => {
  etat.demandes++;
  if (etat.coupe) { etat.refusesFinal++; return {ok: false, json: null, refus: true}; }
  for (let essai = 0; essai <= ATTENTES_MS.length; essai++) {
    await prendre();
    let statut = 0, json = null;
    try {
      etat.requetes++;
      const r = await lecteur(url, {signal: AbortSignal.timeout(20000)});
      statut = r.status;
      if (r.ok) json = await r.json();
    } catch { statut = 0; } finally { await rendre(); }
    if (json) return {ok: true, json, refus: false};
    etat.codes[statut] = (etat.codes[statut] ?? 0) + 1;
    const refus = statut === 403 || statut === 429 || statut >= 500 || statut === 0;
    if (statut === 0) etat.erreurs++; else if (refus) etat.refus++;
    if (!refus) return {ok: false, json: null, refus: false}; // 400, 404 : la ressource n'existe pas
    if (etat.coupe) break;
    if (essai < ATTENTES_MS.length) { console.warn(`⚠ ESPN ${statut || 'sans réponse'} : nouvel essai dans ${Math.round(ATTENTES_MS[essai] / 1000)} s (${url.split('/soccer/')[1]})`); await dormir(ATTENTES_MS[essai]); }
  }
  etat.refusesFinal++;
  if (etat.refusesFinal >= COUPE_APRES && !etat.coupe) { etat.coupe = true; console.warn('⚠ ESPN refuse nos requêtes : on arrête de demander pour cette fois.'); }
  return {ok: false, json: null, refus: true};
};

// Mémoire dans le dépôt : un jour terminé (avant-hier et plus vieux) ne change plus
const fichierCache = (cle) => path.join(DOSSIER_CACHE, `${cle.replace(/[^a-z0-9._-]/gi, '_')}.json`);
export const lireAvecCache = async (url, cle, gardable) => {
  const f = fichierCache(cle);
  if (fs.existsSync(f)) { etat.cache++; return {ok: true, json: JSON.parse(fs.readFileSync(f, 'utf8')), refus: false}; }
  const r = await lireEspn(url);
  if (r.ok && gardable(r.json)) { fs.mkdirSync(DOSSIER_CACHE, {recursive: true}); fs.writeFileSync(f, JSON.stringify(r.json)); }
  return r;
};
// Ménage : on ne garde que 10 jours de mémoire
export const menageCache = (aujourdhui) => {
  if (!fs.existsSync(DOSSIER_CACHE)) return;
  const limite = Number(aujourdhui.replaceAll('-', '')) - 10;
  for (const f of fs.readdirSync(DOSSIER_CACHE)) { const d = Number(f.match(/(\d{8})/)?.[1] ?? 0); if (d && d < limite) fs.rmSync(path.join(DOSSIER_CACHE, f)); }
};
export const bilan = () => ({...etat, bloque: etat.refusesFinal > 0 && etat.refusesFinal * 2 >= etat.demandes, partiel: etat.refusesFinal > 0});
