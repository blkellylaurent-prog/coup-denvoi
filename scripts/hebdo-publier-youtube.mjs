// Publie « Le grand tour » (vidéo longue paysage) sur YouTube : node scripts/hebdo-publier-youtube.mjs AAAA-MM-JJ
// Lit out/hebdo-<date>.json (fiche) et out/hebdo-<date>.mp4. Variables : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN.
import {google} from 'googleapis';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
// Argument : AAAA-MM-JJ (grand tour) ou une clé complète, ex. hebdo-avant-AAAA-MM-JJ (la semaine qui arrive)
const arg = process.argv[2];
const cleFiche = /^\d/.test(arg) ? `hebdo-${arg}` : arg;
const fichierMeta = path.join(racine, 'out', `${cleFiche}.json`);
const meta = JSON.parse(fs.readFileSync(fichierMeta, 'utf8'));
// Fiches fabriquées avant le 13/12 au soir : ancien titre et ancienne description « Liga et Premier League »
meta.titre = meta.titre.replace('Le grand tour Liga et Premier League', 'Le grand tour du foot européen');
meta.description = meta.description.replace('Le tour de la semaine en Liga et en Premier League : résultats, classements, grandes histoires, chiffres, buteurs et agenda.', 'Le tour de la semaine du football européen (Liga, Premier League, Ligue 1, Serie A, Bundesliga, Ligue des champions et coupes) : grands matchs, résultats, classements, grandes histoires, chiffres, buteurs, prochaines rencontres des grands clubs et agenda.');
// Titre coupé à 100 caractères (fiches du 14/12) : on raccourcit la fin
meta.titre = meta.titre.replace(/\(14 décembre au 20 décem.*$/, '(14-20 décembre)');
// Fiches fabriquées avant l'appel à commenter : on l'ajoute avant les sources
if (!meta.description.includes('💬')) meta.description = meta.description.replace('\n\nSources :', `\n\n${cleFiche.startsWith('hebdo-avant') ? '💬 Ton pronostic pour les grosses affiches ? Écris-le en commentaire : on regarde qui avait vu juste dans le grand tour de dimanche.' : '💬 Le match de la semaine pour toi ? Dis-le en commentaire, on lit tout et on en parle dans les prochaines vidéos.'}\n\nSources :`);
meta.description = meta.description.replace(' Voix et visuels générés par ordinateur ; aucune image de match.', ' Aucune image de match.');
const enregistrer = () => fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
if (meta.youtube) { console.log(`Déjà publié : ${meta.youtube}`); process.exit(0); }
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) { console.log('YouTube non connecté : pas de publication.'); process.exit(0); }
const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const youtube = google.youtube({version: 'v3', auth});
const res = await youtube.videos.insert({
  part: ['snippet', 'status'],
  requestBody: {
    snippet: {title: meta.titre.slice(0, 100), description: meta.description, categoryId: '17', defaultLanguage: 'fr', defaultAudioLanguage: 'fr',
      tags: ['football', 'Liga', 'Premier League', 'Ligue 1', 'Serie A', 'Bundesliga', 'Real Madrid', 'Barça', 'PSG', 'Bayern', cleFiche.includes('avant') ? 'programme de la semaine' : 'résumé de la semaine']},
    // Voix off de synthèse qui n imite personne, visuels animés, aucune image de match : pas de case « contenu synthétique » (décision du 14/12, comme les Shorts)
    status: {privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: false},
  },
  media: {body: fs.createReadStream(path.join(racine, 'out', `${cleFiche}.mp4`))},
});
meta.youtube = `https://youtu.be/${res.data.id}`;
const couverture = path.join(racine, 'out', `${cleFiche}.jpg`);
if (fs.existsSync(couverture)) {
  try { await youtube.thumbnails.set({videoId: res.data.id, media: {mimeType: 'image/jpeg', body: fs.createReadStream(couverture)}}); meta.miniature = true; console.log('🖼  Miniature envoyée'); }
  catch (e) { console.warn(`⚠ Miniature refusée (${e.message}) : YouTube choisit l'image.`); }
}
meta.publication = 'publie';
enregistrer();
console.log(`✔ Publié : ${meta.youtube}`);
