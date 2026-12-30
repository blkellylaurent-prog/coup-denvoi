// Photos réelles LIBRES DE DROITS (Wikimedia Commons via Wikidata, Openverse en secours) pour illustrer les scènes :
// ville du match, stade, portrait du joueur, trophée de la compétition, supporters du club.
// Seules les licences libres sont gardées (domaine public, CC0, CC BY, CC BY-SA), jamais NC ou ND,
// et chaque photo garde son auteur et sa licence pour le crédit à l'écran et dans la description.
import fs from 'node:fs';
import path from 'node:path';

const UA = {'User-Agent': 'video-render-bot/1.0 (free-licensed images only)'};
const LIBRE = /^(CC0|Public domain|PD|CC BY(-SA)? \d(\.\d)?|CC BY(-SA)?)/i;
const INTERDIT = /\b(NC|ND)\b|non-?commercial|no ?deriv/i;
const SANS_HTML = (t) => String(t ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// Wikimedia limite les robots : une requête à la fois, espacées, et on patiente si le serveur demande de ralentir
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let derniere = 0;
const json = async (url) => {
  for (let essai = 0; essai < 5; essai++) {
    const attente = derniere + 700 - Date.now();
    if (attente > 0) await pause(attente);
    derniere = Date.now();
    const r = await fetch(url, {headers: UA});
    if (r.status === 429 || r.status >= 500) { await pause(3000 * (essai + 1)); continue; }
    if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 80)}`);
    return r.json();
  }
  throw new Error(`trop de refus ${url.slice(0, 80)}`);
};

// Ce qu'on attend dans la description Wikidata, selon le genre de sujet
const GENRES = {
  ville: /city|town|commune|comune|municipality|capital|ville|ciudad|stadt|metropol|borough/i,
  stade: /stadium|stade|stadio|estadio|arena|ground|park/i,
  joueur: /footballer|football player|soccer player|footballeur|calciatore|futbolista/i,
  club: /football club|association football|soccer club|club de football|calcio|fútbol|fußball/i,
  competition: /football (competition|tournament|league|cup)|association football|soccer/i,
};

const chercherEntite = async (texte, genre) => {
  for (const langue of ['fr', 'en']) {
    const j = await json(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&limit=8&language=${langue}&uselang=en&search=${encodeURIComponent(texte)}`);
    const e = (j.search ?? []).find((x) => GENRES[genre].test(x.description ?? ''));
    if (e) return e.id;
  }
  return null;
};

const infosFichier = async (fichier) => {
  const j = await json(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1080&titles=${encodeURIComponent('File:' + fichier)}`);
  const p = Object.values(j.query?.pages ?? {})[0];
  const ii = p?.imageinfo?.[0];
  if (!ii) return null;
  const m = ii.extmetadata ?? {};
  const licence = SANS_HTML(m.LicenseShortName?.value);
  if (!LIBRE.test(licence) || INTERDIT.test(licence) || INTERDIT.test(SANS_HTML(m.UsageTerms?.value))) return null;
  if (ii.width < 600) return null;
  const auteur = SANS_HTML(m.Artist?.value).slice(0, 60) || 'Wikimedia Commons';
  return {url: ii.thumburl ?? ii.url, page: ii.descriptionurl, licence, auteur, largeur: ii.thumbwidth, hauteur: ii.thumbheight};
};

// Image principale (P18) d'une entité Wikidata
const imageEntite = async (texte, genre) => {
  const id = await chercherEntite(texte, genre);
  if (!id) return null;
  const j = await json(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&property=P18&entity=${id}`);
  for (const c of j.claims?.P18 ?? []) {
    const info = await infosFichier(c.mainsnak?.datavalue?.value);
    if (info) return {...info, wikidata: id};
  }
  return null;
};

// Une photo trouvée par recherche libre doit parler de football : sinon « Wesley Fofana » ramène le joueur de rugby
// du même nom, et « Chelsea supporters » une photo de Chelsea Clinton.
const FOOT = /(^|[^a-z])(fc|f c|cf|afc|ac|as|football|footballer|futbol|futebol|fussball|soccer|calcio|stadium|stade|stadion|estadio|stadio|ultras|tifo|tifosi|curva|kop|premier league|la liga|ligue 1|serie a|bundesliga|champions league|europa league|selecao|national team)([^a-z]|$)/;
const parleDeFoot = (t) => FOOT.test(String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_.\-]+/g, ' '));
// Recherche libre dans Commons (supporters, ambiance), en écartant les photos d'action de match
const imageRecherche = async (requete, portrait = false) => {
  const mots = requete.split(' ').filter((m) => m.length > 3 && !/^(supporters|fans|tifosi|ultras|museum|stadium|trophy|skyline|panorama)$/i.test(m)).map((m) => m.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  const j = await json(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=15&srsearch=${encodeURIComponent(requete + ' filetype:bitmap')}`);
  for (const r of j.query?.search ?? []) {
    const titre = r.title.replace(/^File:/, '');
    if (/\b(vs?|versus|match|game|derby|final|goal|tackle)\b|\d+[-–]\d+/i.test(titre)) continue;
    const tn = titre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (mots.length && !mots.every((m) => tn.includes(m))) continue; // tous les mots du sujet (« Inter Milan » ne doit pas ramener le musée de l'AC Milan)
    if (!parleDeFoot(portrait ? titre : `${titre} ${r.snippet ?? ''}`)) continue; // une personne : le mot de football doit être dans le nom du fichier
    const info = await infosFichier(titre);
    if (info && info.largeur >= info.hauteur * 0.6) return info;
  }
  return null;
};

// sujet : {genre: 'ville'|'stade'|'joueur'|'club'|'competition'|'supporters', texte}
// Noms ESPN → noms courants sur Commons (les fichiers y sont nommés en anglais ou dans la langue du club)
const ALIAS = {Internazionale: 'Inter Milan', 'Bayern Munich': 'FC Bayern', Barcelona: 'FC Barcelona', 'Paris Saint-Germain': 'PSG', 'AC Milan': 'AC Milan', 'Atletico Madrid': 'Atlético Madrid', Juventus: 'Juventus', 'Olympique de Marseille': 'Olympique de Marseille', 'Olympique Lyonnais': 'Olympique Lyonnais'};
const RECHERCHES = {
  supporters: (t) => [`${t} supporters`, `${t} fans`, `${t} tifosi`, `${t} ultras`],
  club: (t) => [`${t} supporters`, `${t} fans`, `${t} choreography`],
  stade: (t) => [t, `${t} stadium`],
  competition: (t) => [t, `${t} trophy`],
  ville: (t) => [`${t} skyline`, `${t} panorama`],
  joueur: (t) => [t],
};
// Secours Openverse (photos libres de Flickr et d'autres banques) quand Wikimedia ne trouve rien ou refuse.
// Seules les licences qui permettent un usage commercial et la modification : CC0, domaine public, CC BY, CC BY-SA.
// Sans compte, Openverse n'accorde qu'une dizaine de recherches par jour : on garde ce peu pour les personnes,
// et on s'arrête au premier refus. Avec OPENVERSE_CLIENT_ID et OPENVERSE_CLIENT_SECRET (inscription gratuite), la limite monte.
const OV = 'https://api.openverse.org/v1';
let ovCoupe = false, ovJeton = null, ovRecherches = 0;
const ovMax = () => (process.env.OPENVERSE_CLIENT_ID ? 40 : 8);
const jetonOpenverse = async () => {
  const id = process.env.OPENVERSE_CLIENT_ID, secret = process.env.OPENVERSE_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (ovJeton) return ovJeton;
  const r = await fetch(`${OV}/auth_tokens/token/`, {method: 'POST', headers: {...UA, 'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({grant_type: 'client_credentials', client_id: id, client_secret: secret})});
  if (!r.ok) return null;
  ovJeton = (await r.json()).access_token ?? null;
  return ovJeton;
};
const OV_LICENCES = {cc0: 'CC0', pdm: 'Domaine public', by: 'CC BY', 'by-sa': 'CC BY-SA'};
const sansAccent = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const imageOpenverse = async (requete, genre) => {
  if (ovCoupe || ovRecherches >= ovMax()) return null;
  ovRecherches++;
  const jeton = await jetonOpenverse().catch(() => null);
  const r = await fetch(`${OV}/images/?q=${encodeURIComponent(requete)}&license=cc0,pdm,by,by-sa&mature=false&page_size=20`, {headers: {...UA, ...(jeton ? {Authorization: `Bearer ${jeton}`} : {})}});
  if (r.status === 429 || r.status === 401 || r.status === 403) { ovCoupe = true; console.warn(`⚠ Openverse limite atteinte (${r.status}), plus de recherche Openverse pour ce rendu`); return null; }
  if (!r.ok) return null;
  const mots = sansAccent(requete).split(' ').filter((m) => m.length > 3 && !/^(supporters|fans|stadium|trophy|skyline|panorama)$/.test(m));
  for (const x of (await r.json()).results ?? []) {
    const licence = OV_LICENCES[String(x.license).toLowerCase()];
    if (!licence || !x.url) continue;
    if (x.width && x.width < 600) continue;
    if (x.width && x.height && x.width < x.height * 0.6) continue;
    const titre = sansAccent(`${x.title ?? ''} ${(x.tags ?? []).map((t) => t.name).join(' ')}`);
    // le sujet doit être nommé : pour une personne, au moins son nom de famille
    // une personne : son nom complet dans le TITRE de la photo (les mots-clés Flickr sont souvent faux)
    if (genre === 'joueur' ? !mots.every((m) => sansAccent(x.title).includes(m)) : mots.length && !mots.every((m) => titre.includes(m))) continue;
    if (!parleDeFoot(titre)) continue;
    const version = x.license_version && licence.startsWith('CC BY') ? ` ${x.license_version}` : '';
    const auteur = SANS_HTML(x.creator).slice(0, 60) || 'auteur inconnu';
    return {url: x.url, page: x.foreign_landing_url ?? x.url, licence: licence + version, auteur, source: x.source && x.source !== 'openverse' ? `${x.source[0].toUpperCase()}${x.source.slice(1)} via Openverse` : 'Openverse', largeur: x.width, hauteur: x.height};
  }
  return null;
};

export const trouverPhoto = async (sujet) => {
  const texte = ALIAS[sujet.texte] ?? sujet.texte;
  try {
    if (sujet.genre !== 'supporters') {
      const p = await imageEntite(texte, sujet.genre);
      if (p) return p;
    }
    for (const q of RECHERCHES[sujet.genre](texte)) {
      const p = await imageRecherche(q, sujet.genre === 'joueur');
      if (p) return p;
    }
  } catch (e) {
    console.warn(`⚠ photo « ${sujet.texte} » sur Wikimedia : ${e.message}`);
  }
  // Wikimedia n'a rien donné : Openverse, d'abord pour les personnes (les photos qui comptent le plus)
  // jamais pour une personne : sur Openverse, le nom dans le titre ne garantit pas la bonne personne (une photo d'Alex Ferguson titrée « Mourinho »)
  if (!['supporters', 'club', 'stade'].includes(sujet.genre)) return null;
  try {
    return await imageOpenverse(RECHERCHES[sujet.genre](texte)[0], sujet.genre);
  } catch (e) {
    console.warn(`⚠ photo « ${sujet.texte} » sur Openverse : ${e.message}`);
    return null;
  }
};

const NOMS_COMPETITIONS = {'Ligue des champions': 'UEFA Champions League trophy', 'Ligue Europa': 'UEFA Europa League trophy', 'Ligue Europa Conférence': 'UEFA Conference League', 'Coupe de France': 'Coupe de France', 'Coupe du Roi': 'Copa del Rey', 'FA Cup': 'FA Cup', 'Ligue 1': 'Ligue 1', 'Premier League': 'Premier League', 'Liga': 'La Liga', 'Serie A': 'Serie A', 'Bundesliga': 'Meisterschale'};

// Choisit le sujet de photo de chaque scène (au plus 6 photos, jamais deux fois la même)
export const sujetsScenes = (script) => {
  const affiches = script.scenes.filter((s) => s.type === 'affiche' || s.type === 'frise' || s.type === 'duel');
  const principal = affiches[0];
  const clubs = [...new Set(affiches.flatMap((a) => [a.domicile, a.exterieur]).filter(Boolean))];
  let nInfo = 0;
  const joueurs = script.scenes.filter((s) => s.type === 'joueur' && s.nom).map((s) => s.nom);
  return script.scenes.map((s, i) => {
    if (s.type === 'intro') {
      // L'image qui saisit : le joueur ou l'entraîneur nommé dans l'accroche, sinon les supporters du club de la scène 2
      const v = String(s.voix ?? '');
      const noms = [...joueurs.filter((j) => v.includes(j.split(' ').at(-1))), ...(v.match(/[A-ZÉ][a-zéèëïç]+ [A-ZÉ][a-zéèëïç]+/gu) ?? []), ...(v.match(/\b(Mbappé|Vinicius|Raphinha|Yamal|Mourinho|Haaland|Salah|Kane|Dembélé|Bellingham|Lewandowski|Guardiola|Flick|Slot|Arteta)(?![a-zé])/g) ?? [])];
      const suite = script.scenes[i + 1];
      const club = suite?.domicile ?? suite?.equipe ?? suite?.club;
      return [...new Set(noms)].map((n) => ({genre: 'joueur', texte: n})).concat(club ? [{genre: 'supporters', texte: club}, {genre: 'club', texte: club}] : [], suite?.stade ? [{genre: 'stade', texte: suite.stade}] : [], joueurs.map((n) => ({genre: 'joueur', texte: n})));
    }
    if (s.type === 'affiche' && s.stade) return {genre: 'stade', texte: s.stade};
    if (s.type === 'affiche' && s.ville) return {genre: 'ville', texte: s.ville};
    if (s.type === 'joueur' && s.nom) return {genre: 'joueur', texte: s.nom};
    if (s.type === 'classement' && s.competition) return {genre: 'competition', texte: NOMS_COMPETITIONS[s.competition] ?? s.competition};
    if (s.type === 'info' && nInfo === 0 && principal?.ville) { nInfo++; return {genre: 'ville', texte: principal.ville}; }
    if (s.type === 'info' && clubs.length) { const c = clubs[nInfo++ % clubs.length]; return nInfo % 2 ? {genre: 'supporters', texte: c} : {genre: 'club', texte: c}; }
    if (s.type === 'question' && clubs.length) return {genre: 'supporters', texte: clubs[0]};
    return null;
  });
};

// Télécharge les photos dans public/photos/<cle>/ et les accroche aux scènes (s.photo = {src, credit})
export const ajouterPhotos = async (script, cle, dossierPublic, max = 6) => {
  const sujets = sujetsScenes(script);
  const vues = new Set();
  const credits = [];
  let n = 0;
  for (let i = 0; i < script.scenes.length && n < max; i++) {
    if (!sujets[i]) continue;
    let p = null;
    for (const su of [].concat(sujets[i])) { p = await trouverPhoto(su); if (p) break; }
    if (!p || vues.has(p.url)) continue;
    if (script.scenes[i].type !== 'intro') vues.add(p.url); // la photo de l'accroche peut revenir sur l'écran du joueur
    const r = await fetch(p.url, {headers: UA});
    if (!r.ok) continue;
    const rel = `photos/${cle}/${String(i + 1).padStart(2, '0')}.jpg`;
    fs.mkdirSync(path.join(dossierPublic, 'photos', cle), {recursive: true});
    fs.writeFileSync(path.join(dossierPublic, rel), Buffer.from(await r.arrayBuffer()));
    const credit = `Photo : ${p.auteur} · ${p.licence} · ${p.source ?? 'Wikimedia Commons'}`;
    script.scenes[i].photo = {src: rel, credit};
    credits.push(`${credit} (${p.page})`);
    n++;
  }
  return credits;
};

// Vidéos paysage : plusieurs photos libres par chapitre (elles défilent pour que l'image change souvent)
const COMPETITION_CODE = {'esp.1': 'La Liga', 'eng.1': 'Premier League', 'fra.1': 'Ligue 1', 'ita.1': 'Serie A', 'ger.1': 'Meisterschale', 'uefa.champions': 'UEFA Champions League trophy'};
// Personnes nommées dans une voix (« Hansi Flick », « Kylian Mbappé ») : leur photo d'abord, c'est ce qui retient
const PAS_PERSONNE = /^(Real|Manchester|Aston|Crystal|Nottingham|Paris|Saint|Atl[ée]tico|Athletic|Borussia|Bayer|Eintracht|Coup|Premier|Ligue|Serie|Coupe|Foot|Mundo|Le|La|Les|Au|Aux|Du|Des|De|En|Et|Pour|Par|Sur|Sous|Dans|Chez|Face|Contre|Avec|Sans|Vers|Depuis|Après|Avant|Quand|Comme|Mais|Selon|Sporting|Inter|West|Leeds|Coventry)$/;
const personnes = (voix = '') => [...new Set(((voix.match(/(?<!\p{L})\p{Lu}[\p{Ll}-]+ \p{Lu}[\p{L}-]{2,}(?!\p{L})/gu) ?? []).filter((n) => !PAS_PERSONNE.test(n.split(' ')[0]))))].slice(0, 3).map((x) => ({genre: 'joueur', texte: x}));
const sujetsChapitre = (ch) => {
  const d = ch.donnees ?? {};
  const club = (x) => ({genre: 'supporters', texte: x});
  const joueur = (x) => ({genre: 'joueur', texte: x});
  const comp = ch.comp && COMPETITION_CODE[ch.comp] ? [{genre: 'competition', texte: COMPETITION_CODE[ch.comp]}] : [];
  const r = d.resultats ?? [];
  switch (ch.type) {
    case 'intro': return (d.aLaUne ?? r).slice(0, 3).flatMap((m) => [club(m.scoreE > m.scoreD ? m.exterieur : m.domicile)]);
    case 'resultats': return r.slice(0, 4).flatMap((m) => [...[...new Set((m.buts ?? []).filter((b) => !b.csc).map((b) => b.joueur))].slice(0, r.length === 1 ? 4 : 1).map(joueur), club(m.scoreE > m.scoreD ? m.exterieur : m.domicile)]); // un seul match (le match raconté) : tous ses buteurs
    case 'bref': case 'classement': return [...comp, ...(d.haut ?? []).slice(0, 2).map((t) => club(t.equipe))];
    case 'tops': return (d.leaders ?? []).map((l) => l.top?.[0]?.equipe ?? l.leader?.equipe).filter(Boolean).slice(0, 5).map(club);
    case 'chiffres': return ['La Liga', 'Premier League', 'Ligue 1'].map((t) => ({genre: 'competition', texte: t}));
    case 'buteurs': return (d.buteurs ?? []).slice(0, 5).map((b) => joueur(b.joueur));
    case 'prochaines': return (d.prochaines ?? []).slice(0, 6).map((x) => club(x.club));
    case 'agenda': return (d.affiches ?? []).slice(0, 4).map((a) => club(a.domicile));
    case 'histoire': return [...personnes(ch.voix), ...[...new Set((ch.voix ?? '').match(/Real Madrid|Barça|Barcelone|PSG|Paris Saint-Germain|Bayern|Liverpool|Arsenal|Chelsea|Manchester City|Manchester United|Juventus|Inter|Milan|Dortmund|Marseille|Atlético/g) ?? [])].slice(0, 3).map((x) => club({'Barça': 'Barcelona', Barcelone: 'Barcelona', PSG: 'Paris Saint-Germain'}[x] ?? x))];
    case 'fin': return (d.affiches ?? []).slice(0, 2).map((a) => club(a.domicile)).concat((d.leaders ?? []).slice(0, 2).map((l) => club(String(l).split(' : ')[1] ?? l)));
    default: return [];
  }
};
// Seuls les grands clubs ont de bonnes photos libres de supporters : les autres coûtent des requêtes pour rien
const GRANDS_PHOTO = /Real Madrid|Barcelona|Atl[ée]tico|Paris Saint-Germain|Marseille|Lyon|Monaco|Lille|Lens|Manchester|Liverpool|Arsenal|Chelsea|Tottenham|Newcastle|Bayern|Dortmund|Leverkusen|Internazionale|Inter|Milan|Juventus|Napoli|Roma|Lazio|Sevilla|Valencia|Benfica|Porto|Ajax/;
// Les visages d'un club : ses joueurs actuels les plus connus (nombre d'articles Wikipédia) et son entraîneur,
// avec leur photo principale Wikidata. Une seule requête par club ; licences vérifiées fichier par fichier comme le reste.
const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
const visagesCache = new Map();
const sansAcc = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Effectif actuel du club selon ESPN (noms), pour écarter les joueurs partis que Wikidata garderait au club
const effectifEspn = async (espn) => {
  if (!espn?.id || !espn?.ligue) return null;
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${espn.ligue}/teams/${espn.id}/roster`, {signal: AbortSignal.timeout(20000)});
    if (!r.ok) return null;
    const noms = ((await r.json()).athletes ?? []).map((a) => sansAcc(a.displayName));
    return noms.length ? noms : null;
  } catch { return null; }
};
export const visagesClub = async (club, n = 6, espn = null) => {
  if (visagesCache.has(club)) return visagesCache.get(club);
  const liste = [];
  try {
    const id = await chercherEntite(ALIAS[club] ?? club, 'club');
    if (id) {
      // requête volontairement légère (sans noms ni filtres coûteux) : les lourdes sont coupées par le serveur
      const q = `SELECT ?p ?img ?liens WHERE { ?p p:P54 ?st. ?st ps:P54 wd:${id}. FILTER NOT EXISTS { ?st pq:P582 ?fin } ?p wdt:P18 ?img; wikibase:sitelinks ?liens. } ORDER BY DESC(?liens) LIMIT ${n * 5}`;
      const j = await json(SPARQL + encodeURIComponent(q));
      const lignes = (j.results?.bindings ?? []).filter((b, k, t) => t.findIndex((x) => x.p.value === b.p.value) === k);
      // l'entraîneur (P286 du club), en deuxième position : deux petites requêtes à part (dans la requête SPARQL, il la ferait couper)
      const cj = await json(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&property=P286&entity=${id}`);
      const coach = (cj.claims?.P286 ?? []).find((c) => !c.qualifiers?.P582)?.mainsnak?.datavalue?.value?.id;
      if (coach) {
        const ij = await json(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&property=P18&entity=${coach}`);
        const fichierC = ij.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
        if (fichierC) lignes.splice(Math.min(1, lignes.length), 0, {p: {value: `http://www.wikidata.org/entity/${coach}`}, img: {value: `/${encodeURIComponent(fichierC)}`}, coach: true});
      }
      const ids = lignes.map((b) => b.p.value.split('/').pop());
      const noms = {};
      for (let k = 0; k < ids.length; k += 45) {
        const e = await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=fr|en&ids=${ids.slice(k, k + 45).join('|')}`);
        for (const [q2, x] of Object.entries(e.entities ?? {})) noms[q2] = x.labels?.fr?.value ?? x.labels?.en?.value ?? '';
      }
      const effectif = await effectifEspn(espn);
      for (const b of lignes) {
        if (liste.length >= n) break;
        const nom = noms[b.p.value.split('/').pop()] ?? '';
        // joueur : il doit être dans l'effectif ESPN (nom de famille), quand on l'a ; l'entraîneur vient de Wikidata
        const mots = sansAcc(nom).split(/[\s-]+/).filter(Boolean);
        // tous les mots du nom Wikidata doivent être des mots entiers d'un même nom ESPN (« Rodri » n'est pas « Rodrigo »),
        // sauf les prénoms intermédiaires : premier et dernier mot suffisent (« Erling Braut Haaland » = « Erling Haaland »)
        const cles = mots.length > 2 ? [mots[0], mots.at(-1)] : mots;
        if (!b.coach && effectif && !effectif.some((x) => { const m = x.split(/[\s-]+/); return cles.every((k) => m.includes(k)); })) continue;
        b.nom = {value: nom};
        const fichier = decodeURIComponent(b.img.value.split('/').pop());
        const info = await infosFichier(fichier).catch(() => null);
        if (info && info.largeur >= info.hauteur * 0.5) liste.push({...info, nom: b.nom.value});
      }
    }
  } catch (e) {
    console.warn(`⚠ visages de « ${club} » : ${e.message}`);
  }
  visagesCache.set(club, liste);
  return liste;
};
// Clubs dont parle un chapitre (matchs, affiches, classement, prochaines rencontres)
const GRANDS_NOMMES = {'Real Madrid': 'Real Madrid', 'Barça': 'Barcelona', Barcelone: 'Barcelona', Barcelona: 'Barcelona', PSG: 'Paris Saint-Germain', 'Paris Saint-Germain': 'Paris Saint-Germain', Bayern: 'Bayern Munich', Liverpool: 'Liverpool', Arsenal: 'Arsenal', Chelsea: 'Chelsea', 'Manchester City': 'Manchester City', 'Manchester United': 'Manchester United', Juventus: 'Juventus', Inter: 'Internazionale', Milan: 'AC Milan', Dortmund: 'Borussia Dortmund', Marseille: 'Marseille', 'Atlético': 'Atletico Madrid', Tottenham: 'Tottenham Hotspur', Napoli: 'Napoli', Naples: 'Napoli'};
const clubsChapitre = (ch, equipes = {}) => {
  const d = ch.donnees ?? {};
  // clubs nommés dans la voix ou le titre (chapitres « dossier », « histoire », sans liste de matchs)
  const texte = `${ch.titre ?? ''} ${ch.voix ?? ''}`;
  // du plus cité au moins cité (le titre compte triple) : le premier est le club du sujet
  const compte = (k) => (texte.match(new RegExp(`(^|[^\\p{L}])${k}([^\\p{L}]|$)`, 'gu')) ?? []).length + 2 * (String(ch.titre ?? '').includes(k) ? 1 : 0);
  const nommes = [...Object.keys(GRANDS_NOMMES).filter((k) => compte(k) > 0).sort((a, b) => compte(b) - compte(a)).map((k) => GRANDS_NOMMES[k]),
    ...Object.keys(equipes).filter((k) => k.length > 4 && texte.includes(k))];
  const matchs = [...(d.aLaUne ?? []), ...(d.resultats ?? []), ...(d.affiches ?? [])];
  return [...new Set([...nommes, ...matchs.flatMap((m) => [m.domicile, m.exterieur]), ...(d.prochaines ?? []).map((x) => x.club), ...(d.haut ?? []).slice(0, 3).map((t) => t.equipe)].filter(Boolean))];
};

// Le club du sujet de toute la vidéo : le plus cité dans les voix et les titres (titres comptés triple)
// Les façons de nommer un club dans une phrase (« Barça », « Barcelone », « FC Barcelone »…), pour l'écran
const motsDuClub = (c) => [...new Set([c, ...Object.keys(GRANDS_NOMMES).filter((k) => GRANDS_NOMMES[k] === c), c.replace(/^(FC|AFC|AC|AS|RC|SC)\s+|\s+(FC|AFC|CF)$/g, '')])].filter((x) => x.length > 2);
const clubDuSujet = (chapitres) => {
  const n = new Map();
  for (const ch of chapitres) for (const [k, c] of Object.entries(GRANDS_NOMMES)) {
    const fois = (`${ch.voix ?? ''}`.match(new RegExp(`(^|[^\\p{L}])${k}([^\\p{L}]|$)`, 'gu')) ?? []).length + 3 * (String(ch.titre ?? '').includes(k) ? 1 : 0);
    if (fois) n.set(c, (n.get(c) ?? 0) + fois);
  }
  const [premier, second] = [...n.entries()].sort((a, b) => b[1] - a[1]);
  return premier && (!second || premier[1] >= second[1] * 1.5) ? premier[0] : null; // un vrai sujet, pas deux clubs à égalité
};
// Chapitres racontés (dossier, histoire, en bref, intro, fin) : seulement les visages du club du sujet.
// Les autres clubs ne s'affichent que dans les chapitres de matchs, où les deux équipes jouent.
const RACONTES = new Set(['histoire', 'bref', 'intro', 'fin']);
export const imagesDeFond = async (chapitres, dossierPublic, cle, max = 48, equipes = {}) => {
  const sujetClub = clubDuSujet(chapitres);
  if (sujetClub) console.log(`🖼  club du sujet : ${sujetClub}`);
  let echecs = 0;
  const trouvees = new Map(); // un même sujet n'est cherché qu'une fois
  const vues = new Set();
  const credits = [];
  let n = 0;
  const fonds = [];
  for (const [i, ch] of chapitres.entries()) {
    const liste = [];
    const raconte = RACONTES.has(ch.type) && sujetClub;
    // un dossier passe d'un sujet à l'autre (City, puis Endrick au Real, puis le Paris FC) : plus de photos, chacune
    // marquée de son club, pour que chaque phrase montre le club ou le joueur dont elle parle (voir Hebdo.tsx)
    const PAR_CH = ch.type === 'histoire' ? 12 : 6;
    // chapitre raconté : pas de photos de supporters d'un autre club que celui du sujet
    const sujets = [...personnes(ch.voix), ...sujetsChapitre(ch)].filter((x) => !raconte || x.genre !== 'supporters' || (GRANDS_NOMMES[x.texte] ?? x.texte) === sujetClub);
    for (const su of sujets.filter((x) => x.genre !== 'supporters' || GRANDS_PHOTO.test(x.texte))) {
      if (n >= max || liste.length >= PAR_CH || echecs >= 6) break; // 6 échecs de suite : Wikimedia nous freine, on s'arrête là
      const k = `${su.genre}|${su.texte}`;
      if (!trouvees.has(k)) { const t = await trouverPhoto(su); trouvees.set(k, t); echecs = t ? 0 : echecs + 1; }
      const p = trouvees.get(k);
      if (!p || vues.has(p.url)) continue;
      vues.add(p.url);
      const r = await fetch(p.url, {headers: UA}).catch(() => null);
      if (!r?.ok) continue;
      const rel = `photos/${cle}/${String(i + 1).padStart(2, '0')}-${liste.length + 1}.jpg`;
      fs.mkdirSync(path.join(dossierPublic, 'photos', cle), {recursive: true});
      fs.writeFileSync(path.join(dossierPublic, rel), Buffer.from(await r.arrayBuffer()));
      const credit = `Photo : ${p.auteur} · ${p.licence} · ${p.source ?? 'Wikimedia Commons'}`;
      // une personne trouvée par son nom ne s'affiche que sur les phrases qui la nomment
      liste.push({src: rel, credit, ...(su.genre === 'personne' ? {nom: su.texte, seul: true} : {})});
      credits.push(`${credit} (${p.page})`);
      n++;
    }
    // Pas assez de photos : les visages des clubs du chapitre (joueurs vedettes, entraîneur), en alternant les clubs
    // chapitre raconté : le club du sujet d'abord, puis les autres clubs nommés dans la voix (jamais ceux d'un simple classement)
    const nommesVoix = clubsChapitre({titre: ch.titre, voix: ch.voix}, equipes);
    const clubs = raconte ? [sujetClub, ...nommesVoix.filter((c) => c !== sujetClub)] : clubsChapitre(ch, equipes);
    const parClub = [];
    const voixPlate = sansAcc(`${ch.titre ?? ''} ${ch.voix ?? ''}`);
    // les joueurs nommés dans le chapitre (« Endrick ») passent devant les autres visages de leur club
    const nommeIci = (x) => { const nf = sansAcc(x.nom).split(' ').at(-1); return nf.length > 3 && voixPlate.includes(nf); };
    for (const c of clubs.slice(0, 4)) if (n + liste.length < max && liste.length < PAR_CH) { const v = await visagesClub(c, 8, equipes[c]); parClub.push([...v.filter(nommeIci), ...v.filter((x) => !nommeIci(x))]); }
    for (let r = 0; liste.length < PAR_CH && n < max && parClub.some((v) => v.length > r); r++) {
      for (const [ci, v] of parClub.entries()) {
        const p = v[r];
        if (!p || vues.has(p.url) || liste.length >= PAR_CH || n >= max) continue;
        vues.add(p.url);
        const rep = await fetch(p.url, {headers: UA}).catch(() => null);
        if (!rep?.ok) continue;
        const rel = `photos/${cle}/${String(i + 1).padStart(2, '0')}-${liste.length + 1}.jpg`;
        fs.mkdirSync(path.join(dossierPublic, 'photos', cle), {recursive: true});
        fs.writeFileSync(path.join(dossierPublic, rel), Buffer.from(await rep.arrayBuffer()));
        const credit = `Photo : ${p.auteur} · ${p.licence} · Wikimedia Commons`;
        liste.push({src: rel, credit, nom: p.nom, club: clubs[ci], mots: motsDuClub(clubs[ci])});
        credits.push(`${credit} (${p.page})`);
        n++;
      }
    }
    fonds.push(liste.length ? liste : null);
  }
  console.log(`🖼  ${n} photos libres pour ${fonds.filter(Boolean).length} chapitres sur ${chapitres.length}`);
  return {fonds, credits};
};

// Essai : node scripts/images.mjs data/AAAA-MM-JJ.json → liste les photos trouvées, sans rien télécharger
if (process.argv[1]?.endsWith('images.mjs')) {
  const script = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const sujets = sujetsScenes(script);
  const res = [];
  for (const [i, s] of sujets.entries()) if (s) { let photo = null, su = null; for (su of [].concat(s)) { photo = await trouverPhoto(su); if (photo) break; } res.push({scene: i + 1, type: script.scenes[i].type, ...su, photo}); }
  console.log(JSON.stringify(res, null, 2));
}
