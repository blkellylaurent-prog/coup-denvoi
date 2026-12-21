// Publie la vidéo d'un jour sur YouTube Shorts (API gratuite), seulement si le script est validé.
// Variables d'environnement : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (sans elles : « YouTube non connecté »)
// Usage : node scripts/publier-youtube.mjs AAAA-MM-JJ[-midi|-soir]   (lit out/<clé>.json et out/<clé>.mp4)
import {google} from 'googleapis';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const cle = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const fichierMeta = path.join(racine, 'out', `${cle}.json`);
const meta = JSON.parse(fs.readFileSync(fichierMeta, 'utf8'));
const script = JSON.parse(fs.readFileSync(path.join(racine, 'data', `${cle}.json`), 'utf8'));
if (script.statut !== 'valide') {
  console.error(`✖ Le script du ${cle} n'est pas validé (statut « ${script.statut} ») : publication refusée.`);
  process.exit(1);
}
meta.statut = 'valide';
const enregistrer = () => fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));

// --remplacer : la vidéo publiée contenait une erreur ; on publie la version corrigée (l'ancienne est supprimée à la main dans YouTube Studio)
if (meta.youtube && process.argv.includes('--remplacer')) { meta.ancienYoutube = meta.youtube; delete meta.youtube; console.log(`Remplacement de ${meta.ancienYoutube}`); }
if (meta.youtube) { console.log(`Déjà publié : ${meta.youtube}`); enregistrer(); process.exit(0); }
// Jour « image » : YouTube ne publie pas d'image par ce moyen. On note seulement l'heure de sortie prévue,
// pour que Facebook programme la photo à la bonne heure.
if (meta.format === 'image') {
  const h = {matin: 6, midi: 12, soir: 21}[script.edition];
  const m = new Date();
  const a = h ? new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate(), h, 0, 0)) : null;
  if (a && script.date === m.toISOString().slice(0, 10) && a - m > 10 * 60 * 1000) meta.enLigneA = a.toISOString();
  meta.publication = 'image';
  enregistrer();
  console.log('Image du jour : pas de YouTube (Facebook et Instagram uniquement).');
  process.exit(0);
}
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) {
  meta.publication = 'youtube-non-connecte';
  enregistrer();
  console.log('Identifiants YouTube absents : vidéo validée, mais pas publiée (YouTube non connecté).');
  process.exit(0);
}

const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const youtube = google.youtube({version: 'v3', auth});
// Midi et soir : si tu valides en avance, la vidéo est programmée pour sortir à son heure (heure GMT)
const HEURE = {matin: 6, midi: 12, soir: 21}[script.edition];
const maintenant = new Date();
const sortieA = HEURE ? new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate(), HEURE, 0, 0)) : null;
const programmer = Boolean(sortieA) && script.date === maintenant.toISOString().slice(0, 10) && sortieA - maintenant > 10 * 60 * 1000;
const res = await youtube.videos.insert({
  part: ['snippet', 'status'],
  requestBody: {
    snippet: {title: meta.titre.slice(0, 100), description: meta.description, ...(meta.tags?.length ? {tags: meta.tags} : {}), categoryId: '17', defaultLanguage: 'fr'},
    status: programmer
      ? {privacyStatus: 'private', publishAt: sortieA.toISOString(), selfDeclaredMadeForKids: false}
      : {privacyStatus: 'public', selfDeclaredMadeForKids: false},
  },
  media: {body: fs.createReadStream(path.join(racine, 'out', meta.fichier))},
});
meta.youtube = `https://youtube.com/shorts/${res.data.id}`;
// Miniature : l'image du début (titre-choc) plutôt qu'une image prise au hasard (souvent la fin)
const couverture = path.join(racine, 'out', meta.fichier.replace('.mp4', '.jpg'));
if (fs.existsSync(couverture)) {
  try {
    await youtube.thumbnails.set({videoId: res.data.id, media: {mimeType: 'image/jpeg', body: fs.createReadStream(couverture)}});
    meta.miniature = true;
    console.log('🖼  Miniature envoyée');
  } catch (e) {
    console.warn(`⚠ Miniature refusée par YouTube (${e.message}) : YouTube choisit lui-même l'image.`);
  }
}
meta.publication = programmer ? 'programme' : 'publie';
if (programmer) meta.enLigneA = sortieA.toISOString();
enregistrer();
console.log(`✔ ${programmer ? `Programmé pour ${sortieA.toISOString()}` : 'Publié'} : ${meta.youtube}`);
