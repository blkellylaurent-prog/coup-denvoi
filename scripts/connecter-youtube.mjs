// Relie une chaîne YouTube à un dépôt GitHub, une seule fois, pour la publication automatique.
// Ce script :
//  1. ouvre la page de connexion Google, où TU choisis la chaîne (Coup d'Envoi) et acceptes ;
//  2. reçoit l'autorisation sur ton PC (adresse locale 127.0.0.1, rien ne passe ailleurs que chez Google) ;
//  3. range les 3 secrets directement dans le dépôt GitHub (gh secret set), sans les afficher.
//
// Usage :
//   node scripts/connecter-youtube.mjs --client chemin/vers/client_secret.json --depot blkellylaurent-prog/coup-denvoi
//   (le fichier JSON se télécharge dans Google Cloud Console → Identifiants → ton ID client OAuth « Application de bureau »)
import {spawn, spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';

const args = process.argv.slice(2);
const opt = (nom) => (args.includes(nom) ? args[args.indexOf(nom) + 1] : undefined);
const depot = opt('--depot') ?? 'blkellylaurent-prog/coup-denvoi';
const fichierClient = opt('--client');
if (!fichierClient || !fs.existsSync(fichierClient)) {
  console.error('✖ Indique le fichier JSON de ton ID client OAuth : --client chemin/vers/client_secret_....json');
  process.exit(1);
}
const brut = JSON.parse(fs.readFileSync(fichierClient, 'utf8'));
const client = brut.installed ?? brut.web ?? brut;
if (!client.client_id || !client.client_secret) { console.error('✖ Fichier client OAuth invalide.'); process.exit(1); }

const verifieur = crypto.randomBytes(48).toString('base64url');
const defi = crypto.createHash('sha256').update(verifieur).digest('base64url');
const etat = crypto.randomBytes(16).toString('hex');

const serveur = http.createServer();
await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
const redirection = `http://127.0.0.1:${serveur.address().port}`;
const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
  client_id: client.client_id, redirect_uri: redirection, response_type: 'code', access_type: 'offline', prompt: 'consent select_account',
  scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.force-ssl', state: etat,
  code_challenge: defi, code_challenge_method: 'S256',
})}`;

console.log(`\n1. Une page Google s'ouvre. Choisis la chaîne à relier à ${depot}, puis accepte.`);
console.log('   (Si Google affiche « Application non validée », clique sur « Paramètres avancés » puis « Accéder à… » : c\'est ta propre application.)\n');
const ouvrir = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
if (!args.includes('--sans-ouvrir')) spawn(ouvrir[0], ouvrir[1], {stdio: 'ignore', detached: true}).unref();
console.log(`   Si rien ne s'ouvre, copie cette adresse dans ton navigateur :\n   ${url}\n`);

const code = await new Promise((ok, ko) => {
  serveur.on('request', (req, res) => {
    const q = new URL(req.url, redirection).searchParams;
    if (!q.get('code') && !q.get('error')) { res.end(); return; }
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
    if (q.get('state') !== etat || q.get('error')) {
      res.end('<h2>Connexion annulée.</h2>');
      ko(new Error(q.get('error') ?? 'état invalide'));
    } else {
      res.end('<h2 style="font-family:sans-serif">✔ C\'est fait, tu peux fermer cet onglet et revenir au terminal.</h2>');
      ok(q.get('code'));
    }
    serveur.close();
  });
});

const jeton = await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: {'Content-Type': 'application/x-www-form-urlencoded'},
  body: new URLSearchParams({code, client_id: client.client_id, client_secret: client.client_secret, redirect_uri: redirection,
    grant_type: 'authorization_code', code_verifier: verifieur}),
})).json();
if (!jeton.refresh_token) { console.error(`✖ Google n'a pas donné d'autorisation durable : ${jeton.error_description ?? jeton.error ?? 'inconnu'}`); process.exit(1); }

// Nom de la chaîne autorisée, pour vérifier qu'on a choisi la bonne
const chaine = await (await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
  headers: {Authorization: `Bearer ${jeton.access_token}`},
})).json();
const nom = chaine.items?.[0]?.snippet?.title ?? '(nom inconnu)';
console.log(`2. Chaîne autorisée : « ${nom} »`);

const secret = (nomSecret, valeur) => {
  const r = spawnSync('gh', ['secret', 'set', nomSecret, '-R', depot], {input: valeur, encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`gh secret set ${nomSecret} : ${r.stderr}`);
};
secret('YT_CLIENT_ID', client.client_id);
secret('YT_CLIENT_SECRET', client.client_secret);
secret('YT_REFRESH_TOKEN', jeton.refresh_token);
console.log(`3. ✔ Secrets enregistrés dans ${depot}. La publication YouTube est active pour « ${nom} ».`);
