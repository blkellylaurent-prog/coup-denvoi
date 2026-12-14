// Lit les commentaires récents sous nos vidéos YouTube (lecture seule) et les range dans data/commentaires.json,
// sans aucun nom d'auteur. Les scripts de rédaction peuvent ensuite reprendre l'avis général des spectateurs
// (« dans les commentaires, beaucoup voyaient le Real gagner »).
// Variables : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (même connexion que la publication). Sans elles : rien.
import fs from 'node:fs';
import path from 'node:path';
import {google} from 'googleapis';

const racine = path.resolve(import.meta.dirname, '..');
const sortie = path.join(racine, 'data', 'commentaires.json');
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) { console.log('YouTube non connecté : commentaires non lus.'); process.exit(0); }

const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const yt = google.youtube({version: 'v3', auth});

// Écarte liens, pubs, insultes évidentes et textes inutilisables
const REJET = /(https?:\/\/|www\.|\.com\b|whatsapp|telegram|sub4sub|1xbet|casino|crypto|\bcon\b|connard|pute|merde|fdp|nique)/i;
const PARIS_SPORTIFS = /\b(pari|parier|paris sportifs?|bet|cotes?|mise)\b/; // sensible à la casse : « Paris » (la ville, le club) reste permis
const propre = (t) => t.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/@\S+/g, '').replace(/\s+/g, ' ').trim();

try {
  const chaine = (await yt.channels.list({part: ['contentDetails'], mine: true})).data.items?.[0];
  const uploads = chaine?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error('chaîne introuvable');
  const videos = (await yt.playlistItems.list({part: ['snippet'], playlistId: uploads, maxResults: 12})).data.items ?? [];
  const limite = Date.now() - 4 * 86400000;
  const avis = [];
  for (const v of videos) {
    const id = v.snippet?.resourceId?.videoId;
    if (!id) continue;
    try {
      const fils = (await yt.commentThreads.list({part: ['snippet'], videoId: id, maxResults: 50, order: 'time', textFormat: 'plainText'})).data.items ?? [];
      for (const f of fils) {
        const c = f.snippet?.topLevelComment?.snippet;
        if (!c || c.authorChannelId?.value === chaine.id) continue; // pas nos propres commentaires
        if (new Date(c.publishedAt).getTime() < limite) continue;
        const texte = propre(c.textDisplay ?? '');
        if (texte.length < 3 || texte.length > 300 || REJET.test(texte) || PARIS_SPORTIFS.test(texte)) continue;
        avis.push({texte, video: v.snippet.title, likes: c.likeCount ?? 0, date: c.publishedAt.slice(0, 10)});
      }
    } catch (e) { console.warn(`⚠ commentaires de « ${v.snippet.title} » : ${e.message}`); }
  }
  avis.sort((a, b) => b.likes - a.likes || b.date.localeCompare(a.date));
  fs.writeFileSync(sortie, JSON.stringify({lu: new Date().toISOString(), avis: avis.slice(0, 40)}, null, 2));
  console.log(`✔ ${avis.length} commentaires récents lus (${Math.min(40, avis.length)} gardés, sans nom d'auteur)`);
} catch (e) { console.warn(`⚠ Commentaires non lus : ${e.message}`); }
