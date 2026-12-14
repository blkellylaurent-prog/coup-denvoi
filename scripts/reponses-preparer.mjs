// Prépare des réponses aux commentaires récents sous nos vidéos YouTube, À VALIDER (rien n'est envoyé ici).
// Écrit out/reponses.md : une fiche à cocher (corps d'une « issue » GitHub). On coche, on corrige le texte si besoin,
// puis on ferme la fiche : le workflow reponses.yml envoie seulement les réponses cochées (scripts/reponses-envoyer.mjs).
// Variables : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (droit youtube.force-ssl), GEMINI_API_KEY.
// data/commentaires-vus.json garde seulement les identifiants déjà proposés (aucun texte, aucun nom).
import fs from 'node:fs';
import path from 'node:path';
import {google} from 'googleapis';

const racine = path.resolve(import.meta.dirname, '..');
const fVus = path.join(racine, 'data', 'commentaires-vus.json');
const fSortie = path.join(racine, 'out', 'reponses.md');
const MAX = 10; // pas plus de 10 réponses proposées par jour (au-delà, YouTube peut y voir du spam)
const {YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, GEMINI_API_KEY} = process.env;
if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN || !GEMINI_API_KEY) { console.log('YouTube ou Gemini non connecté : rien à préparer.'); process.exit(0); }

const auth = new google.auth.OAuth2(YT_CLIENT_ID, YT_CLIENT_SECRET);
auth.setCredentials({refresh_token: YT_REFRESH_TOKEN});
const yt = google.youtube({version: 'v3', auth});

const REJET = /(https?:\/\/|www\.|\.com\b|whatsapp|telegram|sub4sub|1xbet|casino|crypto|\bcon\b|connard|pute|merde|fdp|nique)/i;
const PARIS_SPORTIFS = /\b(pari|parier|paris sportifs?|bet|cotes?|mise)\b/;
// On ne répond pas automatiquement à ceux qui demandent si c'est un robot ou une IA : à toi d'y répondre, sans mentir
const ROBOT = /(\b(ia|i\.a|robots?|bots?|chatgpt|gpt|ai voice|generated)\b|intelligence artificielle|voix (de )?synth|vraie voix|g[ée]n[ée]r[ée])/i;

const vus = new Set(fs.existsSync(fVus) ? JSON.parse(fs.readFileSync(fVus, 'utf8')) : []);
const chaine = (await yt.channels.list({part: ['contentDetails'], mine: true})).data.items?.[0];
const uploads = chaine?.contentDetails?.relatedPlaylists?.uploads;
if (!uploads) { console.error('Chaîne introuvable.'); process.exit(1); }
const videos = (await yt.playlistItems.list({part: ['snippet'], playlistId: uploads, maxResults: 15})).data.items ?? [];
const limite = Date.now() - 5 * 86400000;

const candidats = [];
for (const v of videos) {
  const id = v.snippet?.resourceId?.videoId;
  if (!id) continue;
  try {
    const fils = (await yt.commentThreads.list({part: ['snippet', 'replies'], videoId: id, maxResults: 50, order: 'time', textFormat: 'plainText'})).data.items ?? [];
    for (const f of fils) {
      const c = f.snippet?.topLevelComment?.snippet;
      if (!c || c.authorChannelId?.value === chaine.id || vus.has(f.id)) continue;
      if (new Date(c.publishedAt).getTime() < limite) continue;
      if ((f.replies?.comments ?? []).some((r) => r.snippet?.authorChannelId?.value === chaine.id)) continue; // déjà répondu
      const texte = (c.textDisplay ?? '').replace(/\s+/g, ' ').trim();
      if (texte.length < 2 || texte.length > 500 || REJET.test(texte) || PARIS_SPORTIFS.test(texte) || ROBOT.test(texte)) continue;
      candidats.push({id: f.id, texte, video: v.snippet.title, likes: c.likeCount ?? 0});
    }
  } catch (e) { console.warn(`⚠ « ${v.snippet.title} » : ${e.message}`); }
}
candidats.sort((a, b) => b.likes - a.likes);
console.log(`${candidats.length} commentaires sans réponse.`);
if (!candidats.length) process.exit(0);

const choisis = candidats.slice(0, MAX * 2);
const SCHEMA = {type: 'array', items: {type: 'object', properties: {n: {type: 'integer'}, reponse: {type: 'string'}}, required: ['n', 'reponse']}};
const consigne = `Tu réponds, au nom de la chaîne YouTube de foot « Coup d'Envoi » (en français, public d'Afrique de l'Ouest et de France), à des commentaires de spectateurs.
RÈGLES :
- Réponse courte (une ou deux phrases, 180 caractères maximum), chaleureuse, naturelle, on tutoie. Un emoji au maximum.
- Ne donne AUCUN fait, score, chiffre ou info qui n'est pas dans le commentaire ou dans le titre de la vidéo. Pas de promesse, sauf « on en parle dans une prochaine vidéo ».
- Jamais d'argent ni de pari. Jamais de nom de personne. Ne te présente ni comme un humain ni comme une IA.
- Jamais de tiret cadratin.
- Si le commentaire est hostile, sans intérêt, demande une info que tu n'as pas, ou parle de robot/IA : réponse vide "".
Réponds par un tableau JSON [{"n": numéro, "reponse": "..."}] pour chaque commentaire.

${choisis.map((c, i) => `${i + 1}. Vidéo « ${c.video} » : ${c.texte}`).join('\n')}`;

const MODELES = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];
let reps = null;
for (const modele of MODELES) {
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(90000), headers: {'x-goog-api-key': GEMINI_API_KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {temperature: 0.7, maxOutputTokens: 8192, responseMimeType: 'application/json', responseJsonSchema: SCHEMA}}),
    });
    if (!r.ok) { console.warn(`⚠ ${modele} ${r.status}`); continue; }
    reps = JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text ?? '[]');
    if (Array.isArray(reps)) break;
  } catch (e) { console.warn(`⚠ ${modele} : ${e.message}`); }
}
if (!Array.isArray(reps)) { console.error('Gemini indisponible : rien préparé.'); process.exit(1); }

const nettoyer = (t) => String(t ?? '').replace(/[—–]/g, ',').replace(/\s+/g, ' ').trim();
const lignes = [];
for (const r of reps) {
  const c = choisis[r.n - 1], rep = nettoyer(r.reponse);
  if (!c || !rep || rep.length > 300 || PARIS_SPORTIFS.test(rep) || /\b(IA|intelligence artificielle|robot)\b/i.test(rep)) continue;
  if (lignes.length >= MAX) break;
  lignes.push(`### ${lignes.length + 1}. ${c.video.replace(/[#\n]/g, ' ')}\n> ${c.texte.replace(/\n/g, ' ')}\n\n- [ ] Répondre : ${rep}\n<!-- commentaire:${c.id} -->\n`);
  vus.add(c.id);
}
// Ceux qu'on a écartés (réponse vide) ne reviennent pas non plus
for (const c of choisis) vus.add(c.id);
fs.writeFileSync(fVus, JSON.stringify([...vus].slice(-2000)));
if (!lignes.length) { console.log('Aucune réponse à proposer.'); process.exit(0); }
fs.mkdirSync(path.dirname(fSortie), {recursive: true});
fs.writeFileSync(fSortie, `Réponses proposées aux commentaires. **Coche** celles à envoyer, **corrige** le texte après « Répondre : » si tu veux, puis **ferme cette fiche** : seules les réponses cochées partent sur YouTube.\n\n${lignes.join('\n')}\n_Les commentaires qui parlent de robot ou d'IA, les insultes, les liens et les paris ne reçoivent pas de proposition._\n`);
console.log(`✔ ${lignes.length} réponses proposées.`);
