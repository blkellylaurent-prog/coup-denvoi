// Publie la vidéo en Reel sur la page Facebook de la chaîne (API Graph gratuite).
// Secrets : FB_PAGE_ID, FB_PAGE_TOKEN (rangés par studio-videos/outils/connecter-meta.mjs). Sans eux : rien n'est fait.
// Usage : node scripts/publier-facebook.mjs <fichier.json de la vidéo dans out/>   (sinon : tous les out/*.json publiés sur YouTube)
// Si la vidéo est programmée sur YouTube (enLigneA), le Reel est programmé à la même heure.
import fs from 'node:fs';
import path from 'node:path';

const {FB_PAGE_ID, FB_PAGE_TOKEN} = process.env;
if (!FB_PAGE_ID || !FB_PAGE_TOKEN) { console.log('Page Facebook non reliée : rien publié sur Facebook.'); process.exit(0); }
const V = 'v21.0';
const dossier = path.resolve(import.meta.dirname, '..', 'out');
const cibles = process.argv[2] ? [path.resolve(process.argv[2])]
  : fs.readdirSync(dossier).filter((f) => f.endsWith('.json')).map((f) => path.join(dossier, f));

const api = async (chemin, corps) => {
  const r = await fetch(`https://graph.facebook.com/${V}/${chemin}`, {method: 'POST', body: new URLSearchParams({...corps, access_token: FB_PAGE_TOKEN})});
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error?.message ?? `Erreur ${r.status}`);
  return j;
};

let erreurs = 0;
for (const fichierMeta of cibles) {
  const meta = JSON.parse(fs.readFileSync(fichierMeta, 'utf8'));
  if (!meta.fichier || meta.facebook) continue;
  const video = path.join(path.dirname(fichierMeta), meta.fichier);
  if (!fs.existsSync(video)) continue;
  const quandImage = meta.enLigneA ? Math.floor(new Date(meta.enLigneA).getTime() / 1000) : 0;
  if (meta.format === 'image') {
    // jour « image » : une publication photo (programmée à l'heure prévue si elle est fabriquée en avance)
    try {
      const programme = quandImage - Date.now() / 1000 > 15 * 60;
      const form = new FormData();
      form.append('source', new Blob([fs.readFileSync(video)], {type: 'image/jpeg'}), meta.fichier);
      form.append('caption', `${meta.titre}\n\n${meta.description ?? ''}`.slice(0, 2200));
      form.append('access_token', FB_PAGE_TOKEN);
      if (programme) { form.append('published', 'false'); form.append('scheduled_publish_time', String(quandImage)); }
      const r = await fetch(`https://graph.facebook.com/${V}/${FB_PAGE_ID}/photos`, {method: 'POST', body: form});
      const j = await r.json();
      if (!r.ok || j.error) throw new Error(j.error?.message ?? `Erreur ${r.status}`);
      // adresse publique de l'image chez Facebook : Instagram en a besoin pour publier la même image
      const infos = await (await fetch(`https://graph.facebook.com/${V}/${j.id}?fields=images&access_token=${FB_PAGE_TOKEN}`)).json();
      meta.imageUrl = infos.images?.[0]?.source;
      meta.facebook = j.post_id ? `https://www.facebook.com/${j.post_id}` : `https://www.facebook.com/photo/?fbid=${j.id}`;
      fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
      console.log(`✔ Facebook (photo${programme ? `, programmée pour ${meta.enLigneA}` : ''}) : ${meta.facebook}`);
    } catch (e) {
      erreurs++;
      console.warn(`⚠ Facebook : ${path.basename(fichierMeta)} non publié (${e.message})`);
    }
    continue;
  }
  try {
    // 1. ouverture de l'envoi
    const {video_id: id, upload_url: adresse} = await api(`${FB_PAGE_ID}/video_reels`, {upload_phase: 'start'});
    // 2. envoi du fichier
    const octets = fs.readFileSync(video);
    const r = await fetch(adresse ?? `https://rupload.facebook.com/video-upload/${V}/${id}`, {
      method: 'POST', headers: {Authorization: `OAuth ${FB_PAGE_TOKEN}`, offset: '0', file_size: String(octets.length)}, body: octets,
    });
    if (!r.ok) throw new Error(`envoi refusé (${r.status}) ${await r.text()}`);
    // 3. publication (ou programmation à l'heure de YouTube)
    const quand = meta.enLigneA ? Math.floor(new Date(meta.enLigneA).getTime() / 1000) : 0;
    const programme = quand - Date.now() / 1000 > 15 * 60;
    const texte = `${meta.titre}\n\n${meta.description ?? ''}`.slice(0, 2200);
    await api(`${FB_PAGE_ID}/video_reels`, {
      upload_phase: 'finish', video_id: id, description: texte,
      ...(programme ? {video_state: 'SCHEDULED', scheduled_publish_time: String(quand)} : {video_state: 'PUBLISHED'}),
    });
    meta.facebook = `https://www.facebook.com/reel/${id}`;
    fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
    console.log(`✔ Facebook ${programme ? `(programmé pour ${meta.enLigneA})` : ''} : ${meta.facebook}`);
  } catch (e) {
    erreurs++;
    console.warn(`⚠ Facebook : ${path.basename(fichierMeta)} non publié (${e.message})`);
  }
}
// un échec Facebook ne doit jamais bloquer YouTube : on termine toujours sans erreur
process.exit(0);
