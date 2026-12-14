// Envoie sur YouTube les réponses COCHÉES d'une fiche de validation (corps d'issue GitHub, lu dans un fichier).
// Usage : node scripts/reponses-envoyer.mjs fiche.md
// Variables : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (droit youtube.force-ssl).
import fs from 'node:fs';
import {google} from 'googleapis';

const corps = fs.readFileSync(process.argv[2], 'utf8').replace(/\r/g, '');
const aEnvoyer = [...corps.matchAll(/^- \[[xX]\] Répondre : (.+)\n<!-- commentaire:([^ ]+) -->/gm)]
  .map((m) => ({texte: m[1].replace(/[—–]/g, ',').trim(), id: m[2]})).filter((x) => x.texte);
console.log(`${aEnvoyer.length} réponse(s) cochée(s).`);
if (!aEnvoyer.length) process.exit(0);

const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN} = process.env;
if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) { console.error('YouTube non connecté.'); process.exit(1); }
const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const yt = google.youtube({version: 'v3', auth});

let ok = 0;
for (const r of aEnvoyer) {
  try {
    await yt.comments.insert({part: ['snippet'], requestBody: {snippet: {parentId: r.id, textOriginal: r.texte.slice(0, 500)}}});
    ok++; console.log(`✔ ${r.texte}`);
  } catch (e) { console.warn(`⚠ réponse non envoyée (${e.message}) : ${r.texte}`); }
  await new Promise((s) => setTimeout(s, 3000)); // espacées, pour ne pas ressembler à un robot
}
console.log(`${ok}/${aEnvoyer.length} réponse(s) envoyée(s).`);
if (!ok) process.exit(1);
