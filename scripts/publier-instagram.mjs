// Publie la vidéo en Reel sur le compte Instagram professionnel relié à la page Facebook de la chaîne.
// Secrets : IG_USER_ID et FB_PAGE_TOKEN (rangés par studio-videos/outils/connecter-meta.mjs). Sans eux : rien n'est fait.
// Usage : node scripts/publier-instagram.mjs <fichier.json de la vidéo dans out/>   (sinon : tous les out/*.json)
// Instagram ne permet pas de programmer par l'API : si la vidéo est prévue plus tard (enLigneA), rien ne part ici,
// et le workflow instagram.yml publie le Reel à l'heure prévue.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const {IG_USER_ID, FB_PAGE_TOKEN} = process.env;
if (!IG_USER_ID || !FB_PAGE_TOKEN) { console.log('Instagram non relié : rien publié sur Instagram.'); process.exit(0); }
const V = 'v21.0';
const dossier = path.resolve(import.meta.dirname, '..', 'out');
const cibles = process.argv[2] ? [path.resolve(process.argv[2])]
  : fs.readdirSync(dossier).filter((f) => f.endsWith('.json')).map((f) => path.join(dossier, f));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const graph = async (chemin, corps = null) => {
  const url = `https://graph.facebook.com/${V}/${chemin}${corps ? '' : `${chemin.includes('?') ? '&' : '?'}access_token=${FB_PAGE_TOKEN}`}`;
  const r = await fetch(url, corps ? {method: 'POST', body: new URLSearchParams({...corps, access_token: FB_PAGE_TOKEN})} : {});
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error?.error_user_msg ?? j.error?.message ?? `Erreur ${r.status}`);
  return j;
};

for (const fichierMeta of cibles) {
  const meta = JSON.parse(fs.readFileSync(fichierMeta, 'utf8'));
  if (!meta.fichier || meta.instagram) continue;
  if (meta.enLigneA && new Date(meta.enLigneA) - Date.now() > 60_000) { console.log(`Instagram : ${path.basename(fichierMeta)} partira à son heure (${meta.enLigneA}).`); continue; }
  const video = path.join(path.dirname(fichierMeta), meta.fichier);
  if (!fs.existsSync(video)) continue;
  if (meta.format === 'image') {
    // jour « image » : publication photo, à partir de l'adresse de l'image déjà envoyée sur Facebook
    if (!meta.imageUrl) { console.warn('⚠ Instagram : pas d’adresse d’image (la publication Facebook a échoué ?) : image non publiée'); continue; }
    try {
      const {id} = await graph(`${IG_USER_ID}/media`, {image_url: meta.imageUrl, caption: `${meta.titre}\n\n${meta.description ?? ''}`.slice(0, 2200)});
      for (let k = 0; k < 12; k++) {
        const st = (await graph(`${id}?fields=status_code`)).status_code;
        if (st === 'FINISHED') break;
        if (st === 'ERROR') throw new Error('traitement Instagram : ERROR');
        await attendre(5_000);
      }
      const pub = await graph(`${IG_USER_ID}/media_publish`, {creation_id: id});
      const lien = await graph(`${pub.id}?fields=permalink`).catch(() => ({}));
      meta.instagram = lien.permalink ?? `https://www.instagram.com/p/${pub.id}`;
      fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
      console.log(`✔ Instagram (image) : ${meta.instagram}`);
    } catch (e) {
      console.warn(`⚠ Instagram : image non publiée (${e.message})`);
    }
    continue;
  }
  // Instagram refuse parfois l'envoi sans raison (« Request processing failed ») : jusqu'à 3 essais, avec un nouveau conteneur
  for (let essai = 1; essai <= 3 && !meta.instagram; essai++) {
  try {
    if (essai > 1) { console.log(`  ↻ Instagram : nouvel essai (${essai}/3)`); await attendre(30_000); }
    // 1. conteneur Reel (envoi « resumable » : pas besoin d'adresse publique pour la vidéo)
    const legende = `${meta.titre}\n\n${meta.description ?? ''}`.slice(0, 2200);
    const commun = {media_type: 'REELS', caption: legende, share_to_feed: 'true', ...(meta.apercuSec != null ? {thumb_offset: String(Math.round(meta.apercuSec * 1000))} : {})};
    // 2e essai : la vidéo réencodée dans un format très classique (AAC 44,1 kHz, H.264 Main, « faststart »).
    // 3e essai : Instagram va chercher lui-même la même vidéo, déjà publiée sur la page Facebook
    const fbId = /\/reel\/(\d+)/.exec(meta.facebook ?? '')?.[1];
    const adresseFb = essai > 2 && fbId ? (await graph(`${fbId}?fields=source`).catch((e) => { console.warn(`  (adresse Facebook introuvable : ${e.message})`); return {}; })).source : null;
    let id;
    if (adresseFb) {
      console.log('  → Instagram va chercher la vidéo publiée sur Facebook');
      ({id} = await graph(`${IG_USER_ID}/media`, {...commun, video_url: adresseFb}));
    } else {
      const c = await graph(`${IG_USER_ID}/media`, {...commun, upload_type: 'resumable'});
      id = c.id;
      // 2. envoi du fichier
      let fichier = video;
      if (essai === 2) {
        fichier = video.replace(/[.]mp4$/, '-ig.mp4');
        try {
          execFileSync('npx', ['remotion', 'ffmpeg', '-v', 'error', '-y', '-i', video, '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'veryfast', '-crf', '21', '-r', '30', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2', '-movflags', '+faststart', fichier]);
          console.log('  → vidéo réencodée pour Instagram');
        } catch (e) { console.warn(`  (réencodage impossible : ${e.message.slice(0, 80)})`); fichier = video; }
      }
      const octets = fs.readFileSync(fichier);
      const r = await fetch(c.uri ?? `https://rupload.facebook.com/ig-api-upload/${V}/${id}`, {
        method: 'POST', headers: {Authorization: `OAuth ${FB_PAGE_TOKEN}`, offset: '0', file_size: String(octets.length)}, body: octets,
      });
      if (!r.ok) throw new Error(`envoi refusé (${r.status}) ${await r.text()}`);
    }
    // 3. Instagram traite la vidéo (quelques secondes à quelques minutes)
    let statut = '';
    for (let k = 0; k < 40 && statut !== 'FINISHED'; k++) {
      await attendre(10_000);
      const etat = await graph(`${id}?fields=status_code,status`);
      statut = etat.status_code;
      if (statut === 'ERROR' || statut === 'EXPIRED') throw new Error(`traitement Instagram : ${statut} (${etat.status ?? 'sans détail'})`);
    }
    if (statut !== 'FINISHED') throw new Error('traitement Instagram trop long');
    // 4. publication
    const pub = await graph(`${IG_USER_ID}/media_publish`, {creation_id: id});
    const lien = await graph(`${pub.id}?fields=permalink`).catch(() => ({}));
    meta.instagram = lien.permalink ?? `https://www.instagram.com/reel/${pub.id}`;
    fs.writeFileSync(fichierMeta, JSON.stringify(meta, null, 2));
    console.log(`✔ Instagram : ${meta.instagram}`);
  } catch (e) {
    console.warn(`⚠ Instagram : ${path.basename(fichierMeta)} non publié, essai ${essai}/3 (${e.message})`);
  }
  }
}
// un échec Instagram ne doit jamais bloquer YouTube : on termine toujours sans erreur
process.exit(0);
