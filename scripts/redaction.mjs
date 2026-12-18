// Écrit le script du jour avec Gemini (offre gratuite) à partir des titres récupérés.
// Usage : GEMINI_API_KEY=… node scripts/redaction.mjs [AAAA-MM-JJ]   → data/AAAA-MM-JJ.json (statut « a_valider »)
import fs from 'node:fs';
import path from 'node:path';

import {blocCommentaires} from './avis.mjs';
const racine = path.resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const date = id.slice(0, 10);
const edition = id.slice(11) || 'matin'; // matin | midi | soir
const cle = process.env.GEMINI_API_KEY;
if (!cle) { console.error('GEMINI_API_KEY manquante (secret du dépôt).'); process.exit(2); }
const sortie = path.join(racine, 'data', `${id}.json`);
if (fs.existsSync(sortie) && JSON.parse(fs.readFileSync(sortie, 'utf8')).statut === 'valide' && !process.env.REFAIRE) { console.log('Script déjà validé : rien à faire.'); process.exit(0); }
const matchsFichier = path.join(racine, 'data', `matchs-${id}.json`);
// Détails pour creuser : stade, classement, écart, forme sur 5 matchs (V/N/D), bilan victoires-nuls-défaites, buteurs
const ctxTexte = (nom, c) => c && Object.keys(c).length ? `${nom} : ${[c.rang ? `${c.rang}e avec ${c.points} points en ${c.joues} matchs` : null, c.ecart, c.forme ? `5 derniers matchs ${c.forme}` : null, c.bilan ? `bilan ${c.bilan} (V-N-D)` : null].filter(Boolean).join(', ')}` : null;
const detailsMatch = (m) => { const d = [m.stade ? `stade ${m.stade}` : null, ctxTexte(m.domicile, m.contexteD), ctxTexte(m.exterieur, m.contexteE), m.buteurs?.length ? `buteurs : ${m.buteurs.join(', ')}` : null, m.tour ? `info ESPN : ${m.tour}` : null, m.surprise ? `SURPRISE : ${m.surprise}` : null, m.decisifs?.length ? `joueurs décisifs : ${m.decisifs.join(', ')}` : null, m.rouges?.length ? `cartons rouges : ${m.rouges.join(' / ')}` : null, m.stats?.length ? `stats : ${m.stats.join(' / ')}` : null, m.spectateurs ? `${m.spectateurs} spectateurs` : null].filter(Boolean); return d.length ? String.fromCharCode(10) + '    ' + d.join(' ; ') : ''; };
let matchs = fs.existsSync(matchsFichier) ? JSON.parse(fs.readFileSync(matchsFichier, 'utf8')) : [];
// Vidéo à la demande (« le Barça de ce soir ») : tout le Short porte sur ce sujet, avec le dossier ESPN complet
const SUJET = process.env.SUJET ? JSON.parse(fs.readFileSync(path.join(racine, 'data', `sujet-${id}.json`), 'utf8')) : null;
const candidats = JSON.parse(fs.readFileSync(path.join(racine, 'data', `candidats-${id}.json`), 'utf8'));
// Mémoire : ce qui a déjà été dit dans les vidéos des 3 derniers jours (éditions plus anciennes que celle-ci).
// Une info passée ne revient que s'il y a du nouveau.
const ordreEd = (x) => x.slice(0, 10) + ({matin: 0, midi: 1, soir: 2}[x.slice(11)] ?? (/^flash-(\d\d)/.test(x.slice(11)) ? (+x.slice(17, 19) < 9 ? 0.5 : +x.slice(17, 19) < 17 ? 1.5 : 2.5) : 0));
const dejaDit = [];
const dejaMatchs = new Set();
for (const f of fs.readdirSync(path.join(racine, 'data'))) {
  if (SUJET || !/^\d{4}-\d{2}-\d{2}(-midi|-soir|-flash-\d{4})?\.json$/.test(f)) continue;
  const autre = f.replace('.json', '');
  if (ordreEd(autre) >= ordreEd(id)) continue;
  if (new Date(`${date}T12:00:00Z`) - new Date(`${autre.slice(0, 10)}T12:00:00Z`) > 3 * 86400000) continue;
  let vieux; try { vieux = JSON.parse(fs.readFileSync(path.join(racine, 'data', f), 'utf8')); } catch { continue; }
  for (const sc of vieux.scenes ?? []) {
    if (['info', 'chiffre', 'affiche', 'trio'].includes(sc.type) && sc.voix) dejaDit.push(sc.voix);
    if (sc.type === 'affiche') dejaMatchs.add(`${sc.domicile}|${sc.exterieur}|${sc.quand === 'Terminé' ? 'resultat' : 'affiche'}`);
  }
}
matchs = SUJET ? SUJET.matchs : matchs.filter((m) => !dejaMatchs.has(`${m.domicile}|${m.exterieur}|${m.genre}`));
const mots = (t) => new Set(t.toLowerCase().normalize('NFD').replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 3));
const motsVieux = dejaDit.map(mots);
const repete = (voix) => {
  if (/nouveau|mise à jour|officiel|désormais|confirm/i.test(voix)) return false;
  const a = mots(voix);
  return motsVieux.some((b) => { const m = Math.min(a.size, b.size); return m >= 4 && [...a].filter((w) => b.has(w)).length / m > 0.55; });
};
const jour = new Date(`${date}T12:00:00Z`).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'});
const jourSemaine = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 dimanche … 6 samedi
const angle = SUJET ? "" : edition === 'midi' ? `PÉRIMÈTRE STRICT : on ne parle QUE des matchs qui se jouent aujourd'hui (${jour}), ceux de la liste MATCHS. Aucun résultat d'hier ni match des jours suivants.`
  : edition === 'soir' ? `PÉRIMÈTRE STRICT : c'est le RÉCAP des matchs joués AUJOURD'HUI (${jour}), ceux de la liste MATCHS : scores, buteurs, passeurs, cartons rouges, joueurs décisifs, faits et records du jour. Aucun match d'hier ou d'avant, aucun match à venir. Si la liste MATCHS est vide, parle des grandes infos foot de la journée.`
  : jourSemaine === 5 ? "C'est vendredi : la vidéo est l'AFFICHE DU WEEK-END (le gros match du week-end, avec jour et heure)."
  : jourSemaine === 6 || jourSemaine === 0 ? "C'est le week-end : parle des matchs du jour ou du lendemain et des résultats de la veille."
  : "Ouvre sur LE grand résultat ou l'info principale de la veille.";

const SCENE = {
  type: 'object',
  properties: {
    type: {type: 'string', enum: ['intro', 'affiche', 'chiffre', 'info', 'trio', 'question', 'fin']},
    voix: {type: 'string'}, source: {type: 'string'}, etiquette: {type: 'string'}, badge: {type: 'string'},
    titre: {type: 'array', items: {type: 'string'}}, surligne: {type: 'integer'}, detail: {type: 'string'}, afrique: {type: 'boolean'},
    surtitre: {type: 'string'}, lignes: {type: 'array', items: {type: 'string'}},
    competition: {type: 'string'}, domicile: {type: 'string'}, exterieur: {type: 'string'}, codeD: {type: 'string'}, codeE: {type: 'string'},
    couleurD: {type: 'string'}, couleurE: {type: 'string'}, quand: {type: 'string'}, contexte: {type: 'string'},
    elements: {type: 'array', items: {type: 'object', properties: {valeur: {type: 'number'}, texte: {type: 'string'}}, required: ['valeur', 'texte']}},
    question: {type: 'string'}, options: {type: 'array', items: {type: 'string'}},
    valeur: {type: 'number'}, texte: {type: 'string'}, scoreD: {type: 'integer'}, scoreE: {type: 'integer'},
  },
  required: ['type', 'voix'],
};
const SCHEMA = {type: 'object', properties: {titreYoutube: {type: 'string'}, scenes: {type: 'array', items: SCENE}}, required: ['titreYoutube', 'scenes']};

const STRUCTURES = {
  matin: `Durée visée : 45 à 55 secondes, 8 scènes. Structure (dans cet ordre) :
1. intro : surtitre (ex. « Ton foot du matin » ou « Ton foot du week-end »), lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche n°1 = LE GRAND RÉSULTAT : le plus gros match TERMINÉ de la liste MATCHS (grandes équipes, grande compétition, le plus récent en priorité). Recopie EXACTEMENT noms, codes, couleurs, scoreD, scoreE ; quand = « Terminé » ; etiquette « Le résultat » ; source = « ESPN ». La voix donne le score et ce qu'il signifie (qui gagne, où, avec combien de buts). Si aucun résultat dans la liste, prends l'info principale des textes en scène « info ».
3. affiche n°2 = LE GROS MATCH À VENIR : la plus grosse affiche À VENIR de la liste MATCHS ; quand = quandTexte tel quel (il contient déjà « GMT ») ; etiquette « Le gros match » ; source « ESPN » ; contexte court (la compétition suffit). Dans la voix, dis « heure GMT » (jamais « heure de Lomé »). Le vendredi et le week-end, ce match est la star de la vidéo.
4. chiffre : un chiffre marquant TIRÉ DES MATCHS OU DES TEXTES (ex. total de buts d'une soirée, écart de buts, nombre de sélections, victoires de suite) : valeur entière, texte court en minuscules (ex. « buts en un match »), detail court, etiquette « Le chiffre », source exacte. Pas un chiffre sans intérêt (pas un âge, pas un numéro de journée).
5. info Afrique : afrique=true, etiquette « Afrique », badge (compétition ou club), titre : 2 à 3 lignes courtes (max 14 caractères par ligne), surligne = numéro de la ligne à mettre en couleur, detail court. Préfère un joueur africain en Europe, les Éperviers du Togo, la CAN.
6. info 2 = UNE AUTRE GROSSE INFO FOOT des grands championnats (hors rumeur) : afrique=false, etiquette « À la une », même format.
7. info insolite ou fun : etiquette « L'insolite », même format.
8. fin : titre « À demain ! » (ou « Bon week-end ! » le vendredi), voix : appel à s'abonner.`,
  midi: `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION DE MIDI « Le gros match » : tout tourne autour de l'affiche à venir. Structure (dans cet ordre) :
1. intro : surtitre « Le gros match », lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche n°1 = LA PLUS GROSSE AFFICHE À VENIR de la liste MATCHS (grandes équipes, grande compétition, la plus proche dans le temps en priorité) : recopie EXACTEMENT noms, codes, couleurs ; quand = quandTexte tel quel (contient « GMT ») ; etiquette « Le gros match » ; source « ESPN » ; dans la voix dis « heure GMT » (jamais « heure de Lomé »).
3. info : l'enjeu de ce match (classement, forme, blessés, historique) UNIQUEMENT s'il figure dans les textes fournis ; sinon une info foot forte sur l'une des deux équipes. etiquette « L'enjeu ».
4. affiche n°2 = LA DEUXIÈME AFFICHE À VENIR de la liste (autre match) : mêmes règles, etiquette « À suivre ».
5. chiffre : un chiffre marquant TIRÉ DES MATCHS OU DES TEXTES (valeur entière, texte court en minuscules, detail court, etiquette « Le chiffre », source exacte).
6. info Afrique ou grosse info foot du moment : etiquette « Afrique » (afrique=true) si les textes parlent d'un joueur africain ou du Togo, sinon « À la une ».
7. fin : titre « À ce soir ! » ; voix : appel à s'abonner.`,
  soir: `Durée visée : 40 à 50 secondes, 7 scènes. ÉDITION DU SOIR « Les résultats » : le bilan de la journée. Structure (dans cet ordre) :
1. intro : surtitre « Les résultats », lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche n°1 = LE PLUS GROS RÉSULTAT TERMINÉ de la liste MATCHS (le plus récent et le plus important) : recopie EXACTEMENT noms, codes, couleurs, scoreD, scoreE ; quand = « Terminé » ; etiquette « Le résultat » ; source « ESPN ».
3. affiche n°2 = UN AUTRE GROS RÉSULTAT TERMINÉ (autre match, autre compétition si possible) : mêmes règles, etiquette « Le résultat ».
4. chiffre : un chiffre marquant TIRÉ DES RÉSULTATS OU DES TEXTES (total de buts, écart, série) : valeur entière, texte court en minuscules, detail court, etiquette « Le chiffre », source exacte.
5. info : la grosse info foot de la journée (hors rumeur) : etiquette « À la une ».
6. info Afrique ou insolite : etiquette « Afrique » (afrique=true) si possible, sinon « L'insolite ».
7. fin : titre « À demain ! » ; voix : appel à s'abonner.`,
};

// Rotation des formats : le même format ne revient pas deux jours de suite pour une même édition, et les 3 éditions du jour diffèrent.
const numJour = Math.floor(new Date(`${date}T12:00:00Z`).getTime() / 86400000);
const numEd = {matin: 0, midi: 1, soir: 2}[edition] ?? 0;
const FORMATS = {
  matin: [
    ['classique', STRUCTURES.matin],
    ['trio', `Durée visée : 45 à 55 secondes, 7 scènes. FORMAT « 3 CHIFFRES DU JOUR ». Structure (dans cet ordre) :
1. intro : surtitre « Les 3 chiffres du jour », lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche = LE GRAND RÉSULTAT : le plus gros match TERMINÉ de la liste MATCHS ; recopie EXACTEMENT noms, codes, couleurs, scores ; quand = « Terminé » ; etiquette « Le résultat » ; source « ESPN ».
3. trio : etiquette « 3 chiffres », elements = EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des MATCHS ou des TEXTES (buts, écart, série, âge…), source exacte ; voix : tu commentes les trois chiffres et expliques POURQUOI ils comptent (en 2 phrases courtes).
4. info Afrique : afrique=true, etiquette « Afrique », badge, titre 2 à 3 lignes courtes (max 14 caractères par ligne), surligne.
5. info « À la une » : une grosse info foot des grands championnats (hors rumeur), même format.
6. question : etiquette « Ton avis », question courte et neutre pour les commentaires (max 60 caractères), options = 2 ou 3 réponses courtes (max 18 caractères) ; aucun argent, aucun pari.
7. fin : titre « À demain ! » (ou « Bon week-end ! » le vendredi), voix : appel à s'abonner.`],
    ['duo', `Durée visée : 45 à 55 secondes, 8 scènes. FORMAT « HIER / CE SOIR ». Structure (dans cet ordre) :
1. intro : surtitre « Hier et ce soir », lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche n°1 = LE GRAND RÉSULTAT (match TERMINÉ le plus important de la liste MATCHS) : recopie EXACTEMENT noms, codes, couleurs, scores ; quand = « Terminé » ; etiquette « Hier » ; source « ESPN ».
3. info : ce que ce résultat change (classement, série, enjeu) UNIQUEMENT s'il figure dans les textes ; sinon une info forte sur l'une des équipes. etiquette « Ce que ça change ».
4. affiche n°2 = LE GROS MATCH À VENIR (liste MATCHS) : quand = quandTexte tel quel ; etiquette « À venir » ; source « ESPN ».
5. chiffre : un chiffre marquant TIRÉ DES MATCHS OU DES TEXTES (valeur entière, texte court en minuscules, detail court, etiquette « Le chiffre », source exacte).
6. info Afrique : afrique=true, etiquette « Afrique », badge, titre 2 à 3 lignes courtes, surligne.
7. question : etiquette « À toi de jouer », question courte et neutre sur le match à venir (max 60 caractères), options = 2 ou 3 réponses courtes (max 18 caractères) ; aucun argent, aucun pari.
8. fin : titre « À demain ! » (ou « Bon week-end ! » le vendredi), voix : appel à s'abonner.`],
  ],
  midi: [
    ['classique', STRUCTURES.midi],
    ['enjeu', `Durée visée : 40 à 50 secondes, 7 scènes. FORMAT « L'ENJEU ». ÉDITION DE MIDI « Le gros match » : tout tourne autour de l'affiche à venir. Structure (dans cet ordre) :
1. intro : surtitre « Le gros match », lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche = LA PLUS GROSSE AFFICHE À VENIR de la liste MATCHS : recopie EXACTEMENT noms, codes, couleurs ; quand = quandTexte tel quel (contient « GMT ») ; etiquette « Le gros match » ; source « ESPN » ; dis « heure GMT ».
3. trio : etiquette « Avant le coup d'envoi », elements = EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des MATCHS ou des TEXTES concernant ces équipes ou ce championnat, source exacte ; voix : commente les trois chiffres.
4. info : l'enjeu (classement, forme, blessés) UNIQUEMENT s'il figure dans les textes ; sinon une info foot forte. etiquette « L'enjeu ».
5. affiche n°2 = UNE AUTRE AFFICHE À VENIR (autre match, autre championnat si possible) ; etiquette « À suivre ».
6. question : etiquette « Ton avis », question courte et neutre (max 60 caractères), options = 2 ou 3 réponses courtes (max 18 caractères) ; aucun argent, aucun pari.
7. fin : titre « À ce soir ! » ; voix : appel à s'abonner.`],
  ],
  soir: [
    ['classique', STRUCTURES.soir],
    ['bilan', `Durée visée : 40 à 50 secondes, 7 scènes. FORMAT « LE BILAN ». ÉDITION DU SOIR « Les résultats ». Structure (dans cet ordre) :
1. intro : surtitre « Le bilan du jour », lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique).
2. affiche n°1 = LE PLUS GROS RÉSULTAT TERMINÉ de la liste MATCHS : recopie EXACTEMENT noms, codes, couleurs, scores ; quand = « Terminé » ; etiquette « Le résultat » ; source « ESPN ».
3. trio : etiquette « Le bilan en chiffres », elements = EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des RÉSULTATS ou des TEXTES (total de buts, écart, série), source exacte ; voix : commente les trois chiffres.
4. affiche n°2 = UN AUTRE GROS RÉSULTAT TERMINÉ (autre compétition si possible) : mêmes règles.
5. info : la grosse info foot de la journée (hors rumeur) : etiquette « À la une ».
6. question : etiquette « Ton avis », question courte et neutre sur la journée (max 60 caractères), options = 2 ou 3 réponses courtes (max 18 caractères) ; aucun pari.
7. fin : titre « À demain ! » ; voix : appel à s'abonner.`],
  ],
};
// Soir riche : un grand club a joué ou une surprise a eu lieu dans les dernières 30 h → version longue (75 à 90 s), qui creuse les gros matchs
const REF = date === new Date().toISOString().slice(0, 10) ? Date.now() : Date.parse(date + 'T22:30:00Z');
const recents = matchs.filter((m) => m.genre === 'resultat' && REF - new Date(m.quand).getTime() < 24 * 3600e3 && (m.gros || m.surprise));
const SOIR_RICHE = !SUJET && edition === 'soir' && recents.length >= 2;
const TITRE_INTRO = `lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : entre DIRECTEMENT dans le vif avec ce fait fort (1 phrase, pas de « Salut » systématique)`;
if (SOIR_RICHE) FORMATS.soir = [['soiree', `Durée visée : 75 à 88 secondes, 10 scènes, soit 1300 à 1500 caractères de voix AU TOTAL (jamais plus de 1500). ÉDITION DU SOIR LONGUE « La soirée foot » : plusieurs grands clubs ont joué${recents.some((m) => m.surprise) ? ' et il y a eu au moins une SURPRISE' : ''}. On CREUSE les gros matchs de la journée. Structure (dans cet ordre) :
1. intro : surtitre « La soirée foot », ${TITRE_INTRO}. Si une SURPRISE figure dans les MATCHS, le titre et la voix partent d'elle.
2. affiche n°1 = LE RÉSULTAT LE PLUS FORT des dernières heures (une SURPRISE en priorité, sinon le plus grand club) : recopie EXACTEMENT noms, codes, couleurs, scoreD, scoreE ; quand = « Terminé » ; etiquette « La surprise » s'il y en a une, sinon « Le résultat » ; source « ESPN ». La voix dit le score, la compétition (et le tour de coupe s'il est fourni), et pourquoi c'est fort.
3. info : LE FILM DE CE MATCH : les buteurs avec leur minute (champ « buteurs »), les tirs au but s'il y en a eu. etiquette « Le film du match » ; source « ESPN ».
4. affiche n°2 = UN AUTRE GRAND CLUB qui a joué (autre compétition si possible) : mêmes règles, etiquette « Le résultat ».
5. info : L'ANALYSE de ces deux matchs, dite NATURELLEMENT, comme un consultant à la télé qui affirme ce qu'il voit (ex. « Le Barça a gagné ce match dans les airs : trois buts de la tête sur centre. »). JAMAIS de formule d'opinion (« pour moi », « selon moi », « à mon avis », « je pense », « je trouve », « je retiens », « ce que je retiens ») ; 2 phrases argumentées (pourquoi ce résultat, ce que ça dit de l'équipe). Aucun fait nouveau. etiquette « L'analyse ».
6. affiche n°3 = UN TROISIÈME RÉSULTAT d'un grand club ou une autre SURPRISE : mêmes règles. Sinon un chiffre tiré des MATCHS.
7. info : CE QUE ÇA CHANGE : classement, écart avec le leader, qualification en coupe, avec les chiffres des MATCHS. etiquette « Ce que ça change ».
8. trio : etiquette « La soirée en chiffres », EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des RÉSULTATS (total de buts, écart, tirs au but, série) ; source « ESPN » ; voix : commente les trois chiffres.
9. info : LE FAIT DU JOUR : le joueur le plus décisif de la journée (champ « joueurs décisifs » : doublé, triplé, plusieurs passes décisives), un carton rouge marquant, ou un record ou une première cité dans un ARTICLE du jour (avec sa source exacte). Rien d'inventé. etiquette « Le fait du jour » ou « Record ».
10. fin : titre « À demain ! » ; voix : appel à s'abonner puis une question courte aux commentaires sur la soirée (aucun pari).
Chaque scène info a un « titre » de 2 ou 3 lignes courtes (max 14 caractères par ligne) et « surligne ».`]];
const fini = SUJET?.etat === 'fini';
// Vidéo à la demande : les articles qui parlent du club passent en premier (c'est là que sont les records et les détails)
const articlesClub = () => {
  const plat = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const SURNOMS = {Barcelona: ['barca', 'barcelone', 'barcelona'], 'Real Madrid': ['real madrid', 'madrid'], 'Paris Saint-Germain': ['psg', 'paris'], Marseille: ['om', 'marseille'], 'Bayern Munich': ['bayern'], Internazionale: ['inter'], 'Manchester City': ['city', 'manchester city'], 'Manchester United': ['manchester united', 'united']};
  const m = SUJET.matchs[0];
  const noms = [m.domicile, m.exterieur].flatMap((n) => [plat(n), ...(SURNOMS[n] ?? [])]);
  const joueurs = [...SUJET.dossier.matchAll(/^- ([^()]+?) \(/gm)].map((x) => plat(x[1]).split(' ').at(-1)).filter((w) => w.length > 3);
  const score = (c) => { const t = plat(`${c.titre} ${c.resume}`); return noms.filter((n) => new RegExp(`\\b${n}\\b`).test(t)).length * 3 + joueurs.filter((j) => t.includes(j)).length; };
  const tries = candidats.map((c) => ({c, n: score(c)})).sort((a, b) => b.n - a.n);
  return [...tries.filter((x) => x.n > 0).slice(0, 30), ...tries.filter((x) => x.n === 0).slice(0, 15)].map((x) => x.c);
};
FORMATS.flash = [['flash', `Durée visée : 75 à 88 secondes, 11 scènes, soit 1300 à 1500 caractères de voix AU TOTAL (jamais plus de 1500). VIDÉO SPÉCIALE « ${SUJET?.sujet} » : TOUTE la vidéo porte sur ce club et ce match, rien d’autre. Appuie-toi sur le DOSSIER (données ESPN) : c’est ta matière principale, va dans le détail. Structure (dans cet ordre) :
1. intro : surtitre court sur le club (ex. « Spécial Barça »), lignes = LE TITRE CHOC de la vidéo en 2 ou 3 lignes très courtes (max 9 caractères par ligne), tiré du fait le plus fort (ex. ["Barça","3-0","Jesus x2"], ["Mbappé","encore"], ["Choc","au sommet"]). JAMAIS « Coup d'envoi » (la marque est déjà à l'écran) ; voix : une phrase qui accroche avec ${fini ? 'le score' : "l’enjeu"}.
2. affiche = LE MATCH PRINCIPAL du DOSSIER : recopie EXACTEMENT noms, codes, couleurs de la liste MATCHS ; ${fini ? 'quand = « Terminé », scoreD et scoreE ; la voix donne le score, la compétition et le stade' : 'quand = quandTexte tel quel ; la voix donne le jour, l’heure GMT, la compétition et le stade'} ; etiquette « Le match » ; source « ESPN ».
3. ${fini ? 'info : LES BUTS, dans l’ordre, avec la minute, le buteur et le passeur s’il est donné ; un carton rouge s’il y en a. etiquette « Le film du match »' : 'info : la forme des deux équipes (victoires sur les cinq derniers matchs) et le dernier résultat du club. etiquette « La forme »'} ; source « ESPN ».
4. info : ${fini ? 'LE TOURNANT : le moment qui a fait basculer le match (un but, un carton rouge, un changement), avec la minute exacte tirée du DOSSIER, et pourquoi il a tout changé' : 'LES ABSENTS ET LE GROUPE : un joueur clé, un retour ou une absence, UNIQUEMENT si le DOSSIER ou les ARTICLES en parlent, sinon le dernier match des deux équipes'}. etiquette « ${fini ? 'Le tournant' : 'Le groupe'} » ; source « ESPN » ou le nom exact de l’article.
5. trio : etiquette « ${fini ? 'Les stats' : 'Avant le match'} », elements = EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés du DOSSIER (${fini ? 'possession, tirs cadrés, corners, arrêts…' : 'points, rang, victoires récentes…'}) ; voix : explique ce que ces chiffres disent du match ; source « ESPN ».
6. info : LE PLAN DE JEU : les compositions (système de jeu) du DOSSIER et ce que les chiffres montrent du style (qui a eu le ballon, qui a tiré le plus), puis ce que ça explique du résultat, dit naturellement. etiquette « Le plan de jeu » ; source « ESPN ».
7. info : ce que ça change au CLASSEMENT (place, points, écart avec le leader ou le poursuivant), seulement avec les chiffres du DOSSIER ; si pas de classement (coupe), la suite dans la compétition ou un joueur clé du DOSSIER. etiquette « Ce que ça change » ; source « ESPN ».
8. affiche = LE PROCHAIN MATCH DU CLUB (s’il est dans le DOSSIER) : quand = quandTexte tel quel ; etiquette « Prochain rendez-vous » ; la voix dit le jour, l’heure GMT et la compétition ; source « ESPN ». Sinon un chiffre tiré du DOSSIER.
9. info : L'HOMME DU MATCH ET LES RECORDS. Le joueur le plus décisif selon « JOUEURS DÉCISIFS » (ex. trois passes décisives, un doublé), et TOUT record, première ou chiffre historique (« premier joueur à… », « jamais depuis… », « record ») cité dans les ARTICLES SUR LE CLUB, avec sa source exacte. Rien d'inventé : si aucun article ne parle de record, n'en parle pas. etiquette « L'homme du match » ou « Record » ; source = le nom exact de l'article utilisé, sinon « ESPN ».
10. info : L'ANALYSE, dite NATURELLEMENT, comme un consultant à la télé qui affirme ce qu'il voit (ex. « Le Barça a gagné ce match dans les airs : trois buts de la tête sur centre. »). JAMAIS de formule d'opinion (« pour moi », « selon moi », « à mon avis », « je pense », « je trouve », « je retiens », « ce que je retiens »), en 2 phrases : POURQUOI ce résultat (lis les stats et le film du match : possession, buts de la tête sur centres, gardien sollicité, expulsion…) et ce que ça dit du club pour la suite. Aucun fait nouveau. etiquette « L'analyse » ; titre : 2 ou 3 lignes courtes qui résument cette lecture ; source « ESPN ».
11. fin : titre « À très vite ! » ; voix : appel à s’abonner puis une question courte aux commentaires sur le club (aucun pari).
Les textes du DOSSIER sont en anglais : traduis en français. Noms de joueurs tels quels.
INTERDIT d'inventer : pas de tour de coupe, de qualification, de série, de record ou de blessure si ce n'est pas ÉCRIT dans le DOSSIER ou les TEXTES. Relis chaque minute et chaque score : « doubler la mise » veut dire passer à deux buts d'écart.
Cherche le DÉTAIL qui raconte le match (un joueur décisif sur plusieurs buts, un passeur, un carton rouge, un gardien très sollicité) et mets-le en avant.
Chaque scène info a un « titre » de 2 ou 3 lignes courtes (max 14 caractères par ligne) qui résume le fait, ex. ["Jesus","doublé","de la tête"], et « surligne ».`]];
const liste = SUJET ? FORMATS.flash : FORMATS[edition] ?? FORMATS.matin;
const [format, STRUCTURE] = liste[(numJour + numEd) % liste.length];
const THEME = ['stade', 'nuit', 'braise', 'tribune', 'aube'][(numJour * 2 + numEd * 3) % 5];
const OUVERTURES = ["commence par une question qui accroche", "commence par le chiffre le plus fou de la vidéo", "commence par « Alors, … » comme si tu parlais à un ami", "commence par le résultat qui a fait le plus de bruit", "commence par une petite phrase d'ambiance sur la journée foot", "commence directement par le nom du grand club du jour"];
const CONCLUSIONS = ["termine par une question ouverte aux commentaires", "termine par une petite phrase drôle puis l'appel à s'abonner", "termine en annonçant ce qui arrive demain ou ce soir", "termine par un « à ton avis ? » puis l'appel à s'abonner", "termine par une phrase d'encouragement aux supporters, puis l'appel à s'abonner"];
const OUVERTURE = OUVERTURES[(numJour * 5 + numEd * 2) % OUVERTURES.length];
const CONCLUSION = edition === 'soir' ? CONCLUSIONS.filter((c) => !/demain/.test(c))[(numJour * 3) % 4] : CONCLUSIONS[(numJour * 3 + numEd) % CONCLUSIONS.length];
console.log(`Format du jour : ${format} · thème : ${THEME}`);
const SUFFIXE = SUJET ? "Coup d'Envoi" : {matin: jourSemaine === 5 || jourSemaine === 6 || jourSemaine === 0 ? 'Ton foot du week-end' : 'Ton foot du matin', midi: 'Le gros match', soir: 'Les résultats'}[edition] ?? 'Ton foot du matin';

// Pronostic ludique seulement de temps en temps : l'édition de midi du vendredi, samedi et dimanche
const FIN_PRONO = edition === 'midi' && [5, 6, 0].includes(jourSemaine);
const consigne = `Tu écris le script d'une vidéo verticale d'environ ${SUJET || SOIR_RICHE ? '80' : '45'} secondes pour « Coup d'Envoi », une chaîne de foot en français pour un public d'Afrique de l'Ouest (Togo) et de France. Ton : énergique, simple, mots courts, comme un grand frère qui raconte le foot. Date : ${jour}. ${angle}${blocCommentaires()}

${STRUCTURE}

VARIÉTÉ ET VALEUR AJOUTÉE (exigées : la chaîne ne doit pas se répéter d'un jour à l'autre) :
- Scène intro : la voix ${OUVERTURE}.
- Scène fin : la voix ${CONCLUSION}.
- Dans au moins deux scènes, ajoute UNE phrase d'analyse « pourquoi ça compte » (ce que ça change au classement, à une série, à la suite) en t'appuyant UNIQUEMENT sur les MATCHS et les TEXTES fournis.
- ANALYSE (obligatoire, c'est la valeur de la chaîne) : dans au moins deux scènes, une vraie lecture du jeu dite NATURELLEMENT, comme un consultant à la télé qui affirme ce qu'il voit (ex. « Le Barça a gagné ce match dans les airs : trois buts de la tête sur centre. »). JAMAIS de formule d'opinion (« pour moi », « selon moi », « à mon avis », « je pense », « je trouve », « je retiens », « ce que je retiens »). Un vrai point de vue argumenté, pas une banalité : pourquoi ce résultat, quel joueur fait la différence, ce que ça dit de l'équipe pour la suite. L'avis s'appuie sur les faits fournis ; il n'ajoute AUCUN fait nouveau (ni chiffre, ni blessure, ni rumeur). Respectueux envers les joueurs et les clubs, jamais de pronostic chiffré ni de pari.
- Évite les formules toutes faites répétées d'une vidéo à l'autre.

Règles STRICTES :
- Scène fin : ${FIN_PRONO ? "un appel à s'abonner puis UNE question de pronostic pour les commentaires, ludique et sans pari (ex. « Ton score pour ce match ? », « Qui gagne selon toi ? »). Aucun argent, aucune cote." : "un appel à s'abonner puis une QUESTION NEUTRE pour les commentaires (ex. « Quel match tu attends le plus ? », « Ton joueur du week-end ? »). PAS de pronostic cette fois."}
${edition !== 'matin' && !SUJET ? '- PÉRIMÈTRE : respecte STRICTEMENT le périmètre de l’édition donné plus haut.' + String.fromCharCode(10) : ''}- PROXIMITÉ D'ABORD : la liste MATCHS est triée du plus proche et du plus important au moins important. Parle d'abord de ce qui vient de se jouer et de ce qui se joue AUJOURD'HUI ou DEMAIN, grands clubs en tête (coupes comprises : Coupe du Roi, FA Cup, Coupe de la Ligue, Coupe de France, Coupe d'Italie, Coupe d'Allemagne). Un match dans plusieurs jours ne passe JAMAIS devant un match proche d'un grand club.
- SURPRISES : un match marqué SURPRISE (grand club battu, petit club qui élimine un club de première division) est une info forte : mets-le en avant et explique pourquoi c'est une surprise, avec les chiffres fournis.
- Couvre TOUS les grands championnats, pas seulement la France : Liga (Real Madrid, FC Barcelone, Atlético), Premier League, Serie A, Bundesliga, Ligue des champions. Si la liste MATCHS contient un match du Real Madrid ou du Barça, il passe en priorité. Deux affiches ou résultats d'une même vidéo viennent de championnats DIFFÉRENTS si possible.
- Plusieurs textes sont en espagnol (Marca, AS, Mundo Deportivo) : traduis-les en français, cite la source telle quelle.
- Deux scènes d'une même vidéo ne parlent JAMAIS du même sujet.
- Chaque scène affiche, chiffre ET info a OBLIGATOIREMENT le champ « source » (« ESPN » pour un match de la liste MATCHS, sinon le nom exact d'une source des TEXTES). Respecte le nombre de scènes demandé.
- PRÉCISION OBLIGATOIRE : chaque fois que tu parles d'un match À VENIR (affiche ou simple mention), dis dans la voix le JOUR, l'HEURE GMT et la COMPÉTITION (ex. « samedi à vingt heures GMT en Liga »). Un match passé : le score exact et qui a marqué si c'est fourni.
- CREUSE, surtout pour les grands clubs (Real, Barça, PSG, City, Liverpool, Arsenal, Bayern, Inter, Juventus, Milan, OM…) : au lieu d'une généralité, donne un fait concret tiré des détails des MATCHS. Sa place et ses points, l'écart avec le leader ou son avance, ses victoires sur les cinq derniers matchs, le buteur du dernier match. Exemple : pas « le Barça est en forme », mais « le Barça, leader avec quarante-huit points, compte huit d'avance sur le Real ».
- Dans les 5 derniers matchs (V = victoire, N = nul, D = défaite), compte seulement les victoires ou les défaites (« quatre victoires sur les cinq derniers matchs ») : ne parle pas d'ordre ni de série.
- N'utilise QUE des faits présents dans les textes fournis. Jamais de score, d'heure, de nom ou de chiffre inventé. En cas de doute, saute l'info.
- Rumeurs de transfert : toujours au conditionnel (« serait », « selon ») et dis « selon la presse ». Jamais présentées comme certaines. Évite les rumeurs si possible.
- Chaque scène info/affiche/chiffre a « source » = EXACTEMENT un nom de source de la liste fournie (ex. « RMC Sport »).
- « voix » : 1 à 2 phrases courtes (max 200 caractères), nombres écrits en toutes lettres (« dix-sept heures quinze »), sigles lisibles (PSG, CAN), pas d'emoji, pas de paris sportifs.
- titreYoutube : accrocheur, max 90 caractères, termine par « | ${SUFFIXE} ».
- Pas de contenu sur les décès, drames ou accusations graves.
- JAMAIS de tiret cadratin (« — » ou « – ») dans aucun texte : utilise une virgule, un point ou deux-points.
Réponds uniquement en JSON.

MATCHS (grands championnats, source ESPN ; heures en GMT) :
${matchs.length ? matchs.map((m) => `- ${m.genre} | ${m.competition} | ${m.quandTexte} | ${m.domicile} (${m.codeD}, ${m.couleurD}) ${m.scoreD != null ? `${m.scoreD}-${m.scoreE}` : 'contre'} ${m.exterieur} (${m.codeE}, ${m.couleurE})${detailsMatch(m)}`).join(String.fromCharCode(10)) : '(aucun)'}

DÉJÀ TRAITÉ dans les vidéos précédentes (NE REPRENDS PAS ces sujets. Seule exception : un fait NOUVEAU présent dans les TEXTES — nouveau score, décision, officialisation, évolution de la situation. Dans ce cas la voix commence par « Du nouveau : » et ne dit QUE ce qui est nouveau) :
${dejaDit.length ? dejaDit.map((v) => `- ${v}`).join(String.fromCharCode(10)) : '(rien : première vidéo)'}

${SUJET ? `DOSSIER ESPN (sujet demandé : « ${SUJET.sujet} ») :${String.fromCharCode(10)}${SUJET.dossier}${String.fromCharCode(10)}${String.fromCharCode(10)}` : ''}${SUJET ? 'ARTICLES SUR LE CLUB, puis autres TEXTES' : 'TEXTES'} (source | titre | résumé) :
${(SUJET ? articlesClub() : (edition === 'soir' ? candidats.filter((c) => c.date >= `${date}T06:00`) : candidats).slice(0, 60)).map((c) => `- ${c.source} | ${c.titre} | ${c.resume}`).join('\n')}`;

const MODELES = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
const appeler = async (modele) => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': cle},
    body: JSON.stringify({contents: [{parts: [{text: consigne}]}], generationConfig: {temperature: 0.4, maxOutputTokens: 8192, responseMimeType: 'application/json', responseJsonSchema: SCHEMA}}),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${modele} ${r.status} : ${j.error?.message?.slice(0, 160) ?? ''}`);
  return JSON.parse(j.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
};

const tousMatchs = matchs;
const SOURCES = new Set([...candidats.map((c) => c.source), 'ESPN']);
const norm = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Répare au lieu de rejeter : une source mal écrite est corrigée, une scène inutilisable est retirée.
const reparer = (s) => {
  const notes = [];
  const garde = [];
  (s.scenes ?? []).forEach((sc, i) => {
    const n = i + 1;
    // Champs obligatoires pour l'animation : valeurs par défaut, sinon la scène est retirée
    if (sc.type === 'intro') { sc.surtitre ||= 'Ton foot du jour'; if (!Array.isArray(sc.lignes) || !sc.lignes.length) sc.lignes = ['Coup', "d'envoi"]; }
    if (sc.type === 'affiche') {
      // Les modèles légers oublient des champs : on les retrouve dans la liste ESPN (même équipe) plutôt que de perdre la scène
      const nomA = norm(sc.domicile || sc.exterieur || '');
      const m = nomA ? matchs.concat(tousMatchs).find((x) => norm(x.domicile) === nomA || norm(x.exterieur) === nomA || norm(x.domicile) === norm(sc.exterieur) || norm(x.exterieur) === norm(sc.domicile)) : null;
      if (m) {
        for (const k of ['domicile', 'exterieur', 'codeD', 'codeE', 'couleurD', 'couleurE', 'competition']) sc[k] ||= m[k];
        if (!sc.quand) sc.quand = m.genre === 'resultat' ? 'Terminé' : m.quandTexte;
        if (m.genre === 'resultat' && sc.quand === 'Terminé') { sc.scoreD ??= m.scoreD; sc.scoreE ??= m.scoreE; }
      }
      if (!sc.quand && sc.scoreD != null) sc.quand = 'Terminé';
      sc.etiquette ||= 'Le gros match'; sc.competition ||= 'Football';
      for (const [nom, code, coul] of [['domicile', 'codeD', 'couleurD'], ['exterieur', 'codeE', 'couleurE']]) {
        if (sc[nom]) { sc[code] ||= sc[nom].replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase(); sc[coul] ||= '#2a6f4a'; }
      }
    }
    if (sc.type === 'chiffre') {
      sc.etiquette ||= 'Le chiffre';
      if (!(typeof sc.valeur === 'number') || !sc.texte) { notes.push(`scène ${n} retirée (chiffre incomplet)`); return; }
    }
    if (sc.type === 'trio') {
      sc.etiquette ||= '3 chiffres';
      sc.elements = (sc.elements ?? []).filter((e) => typeof e?.valeur === 'number' && e.texte).map((e) => ({valeur: Math.round(e.valeur), texte: e.texte}));
      if (sc.elements.length < 2) { notes.push(`scène ${n} retirée (trio incomplet)`); return; }
      sc.elements = sc.elements.slice(0, 3);
    }
    if (sc.type === 'question') {
      sc.etiquette ||= 'Ton avis';
      if (!sc.question) { notes.push(`scène ${n} retirée (question vide)`); return; }
      if (/\b(pari|parier|cote|mise|argent|euros?)\b/i.test(`${sc.question} ${(sc.options ?? []).join(' ')} ${sc.voix}`)) { notes.push(`scène ${n} retirée (question liée aux paris)`); return; }
      if (!Array.isArray(sc.options)) delete sc.options;
    }
    // « Afrique » seulement si le sujet est vraiment africain (pays, sélection, CAN, joueur cité avec son pays africain)
    const AFRIQUE = /afri|CAN\b|Togo|Sénégal|Senegal|Maroc|Côte d'Ivoire|Ivoir|Cameroun|Nigeria|Ghana|Algérie|Tunisie|Égypte|Egypte|Mali\b|Burkina|Bénin|Guinée|Gabon|Congo|RDC|Afrique du Sud|Lions|Éléphants|Éperviers|Super Eagles|Black Stars|Fennecs|Pharaons/i;
    if (sc.type === 'info' && (sc.afrique || /afrique/i.test(sc.etiquette ?? '')) && !AFRIQUE.test(`${sc.voix} ${(sc.titre ?? []).join(' ')} ${sc.badge ?? ''}`)) {
      sc.afrique = false; sc.etiquette = 'À la une'; notes.push(`scène ${n} : étiquette Afrique retirée (sujet non africain)`);
    }
    if (sc.type === 'info') sc.etiquette ||= sc.afrique ? 'Afrique' : 'À la une';
    if (sc.type === 'fin' && !sc.titre) sc.titre = 'À bientôt !';
    if (['affiche', 'chiffre', 'info', 'trio'].includes(sc.type) && !SOURCES.has(sc.source)) {
      const proche = [...SOURCES].find((x) => norm(x) === norm(sc.source) || (norm(sc.source).length >= 2 && (norm(x).startsWith(norm(sc.source)) || norm(sc.source).startsWith(norm(x)))));
      if (proche) sc.source = proche;
      else if (sc.type === 'affiche' && sc.domicile) sc.source = 'ESPN';
      else { notes.push(`scène ${n} retirée (source inconnue « ${sc.source} »)`); return; }
    }
    if (sc.type === 'info' && !(sc.titre?.length >= 1) && sc.voix) { // titre de secours : les premiers mots de la voix, en lignes courtes
      const mots = sc.voix.replace(/[.!?,;:].*$/, '').split(' ').slice(0, 6); const lignes = []; let l = '';
      for (const w of mots) { if ((l + ' ' + w).trim().length > 14 && l) { lignes.push(l); l = w; } else l = (l + ' ' + w).trim(); }
      if (l) lignes.push(l); sc.titre = lignes.slice(0, 3); sc.titre[sc.titre.length - 1] = sc.titre.at(-1).replace(/\s+(l'|d'|de|du|des|la|le|les|en|à|au|aux|et|un|une)$/i, '').replace(/\s+\S+'$/, '');
    }
    if (sc.type === 'info' && !(sc.titre?.length >= 1)) { notes.push(`scène ${n} retirée (titre manquant)`); return; }
    if (sc.type === 'affiche' && !(sc.domicile && sc.exterieur && sc.quand)) { notes.push(`scène ${n} retirée (affiche incomplète)`); return; }
    if (['info', 'chiffre', 'affiche', 'trio'].includes(sc.type) && sc.voix && repete(sc.voix)) { notes.push(`scène ${n} retirée (sujet déjà traité)`); return; }
    if (sc.type !== 'intro' && sc.type !== 'fin' && (!sc.voix || sc.voix.length > 260)) { notes.push(`scène ${n} retirée (voix absente ou trop longue)`); return; }
    garde.push(sc);
  });
  const vus = [];
  s.scenes = garde.filter((sc, i) => {
    if (!['info', 'chiffre', 'trio'].includes(sc.type) || !sc.voix) return true;
    const a = mots(sc.voix);
    const j = vus.findIndex((b) => { const m = Math.min(a.size, b.size); return m >= 4 && [...a].filter((w) => b.has(w)).length / m > 0.5; });
    if (j >= 0) { notes.push(`scène « ${sc.type} » retirée (répète une autre scène)`); return false; }
    vus.push(a); return true;
  });
  return notes;
};
const verifier = (s, minScenes, strict = true) => {
  const pb = [];
  if (!s.scenes?.length || s.scenes[0].type !== 'intro' || s.scenes.at(-1).type !== 'fin') pb.push('début ou fin manquants');
  if ((s.scenes?.length ?? 0) < minScenes) pb.push(`trop court (${s.scenes?.length ?? 0} scènes, il en faut ${minScenes})`);
  if (s.scenes?.some((x) => x.type === 'fin' && !x.titre)) s.scenes.find((x) => x.type === 'fin').titre = 'À bientôt !';
  // Un match à venir : la voix dit le jour ET l'heure (les textes à l'écran ne suffisent pas, beaucoup écoutent sans regarder)
  for (const x of s.scenes ?? []) {
    if (!strict || x.type !== 'affiche' || !x.quand || x.quand === 'Terminé') continue;
    const v = String(x.voix ?? '').toLowerCase();
    if (!/heure|\bh\d|\d+ ?h\b|midi|minuit/.test(v)) pb.push(`affiche ${x.domicile ?? ''}-${x.exterieur ?? ''} : la voix ne dit pas l'heure`);
    if (!/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd|ce soir|demain|cet après-midi|ce midi/.test(v)) pb.push(`affiche ${x.domicile ?? ''}-${x.exterieur ?? ''} : la voix ne dit pas le jour`);
  }
  // L'analyse se dit naturellement : pas de « pour moi », « selon moi », « à mon avis »…
  const AVIS = /pour moi|à mon avis|selon moi|je pense|je trouve|je retiens|j'ai aimé|ce qui me frappe|je crois/i;
  if (strict && (s.scenes ?? []).some((x) => AVIS.test(x.voix ?? ''))) pb.push('formule d’opinion interdite (« pour moi », « à mon avis », « je pense »…) : dis l’analyse directement, comme un consultant');
  // « record » seulement avec un article qui le dit (pas avec les données ESPN seules)
  for (const x of s.scenes ?? []) if (strict && /record/i.test(x.voix ?? '') && (!x.source || x.source === 'ESPN')) pb.push('« record » sans article qui le confirme : retire-le ou cite l’article');
  // « doubler la mise » est souvent mal employé (un 3-0 n'est pas doubler la mise) : on fait dire le score à la place
  if ((s.scenes ?? []).some((x) => /(doubl|tripl)\w* la mise/i.test(x.voix ?? ''))) pb.push('« doubler la mise » interdit : dis le score (« trois à zéro »)');
  // Garde-fou durée : mesuré sur les vidéos publiées, environ 18 caractères de voix par seconde, transitions comprises ; au-delà de 88 s Facebook refuserait
  const car = (s.scenes ?? []).reduce((n, x) => n + String(x.voix ?? '').length, 0);
  const sec = car / 17.5 + 1;
  if (sec > 88) pb.push(`trop long (environ ${Math.round(sec)} s, maximum 88) : raccourcis les voix`);
  return pb;
};

let script, derniere;
for (let essai = 0; essai < 14 && !script; essai++) {
  const modele = MODELES[essai % MODELES.length];
  try {
    const s = await appeler(modele);
    const notes = reparer(s);
    const pb = verifier(s, SUJET || SOIR_RICHE ? (essai < 6 ? 9 : 7) : essai < 6 ? 6 : 5, essai < 11); // les 3 derniers essais : sans ce contrôle, pour ne jamais rester sans vidéo
    if (notes.length) console.log(`  réparé (${modele}) : ${notes.join(' ; ')}`);
    if (pb.length) { console.warn(`⚠ ${modele} : ${pb.join(' ; ')}`); derniere = s; continue; }
    script = s; console.log(`✔ Script écrit par ${modele}`);
  } catch (e) { console.warn(`⚠ ${e.message}`); await new Promise((r) => setTimeout(r, 6000 + essai * 2000)); }
}
if (!script) { console.error('Impossible d\'obtenir un script correct.'); if (derniere) fs.writeFileSync(sortie.replace('.json', '-refuse.json'), JSON.stringify(derniere, null, 2)); process.exit(1); }
for (const sc of script.scenes) { // nettoyage : champs vides
  for (const k of Object.keys(sc)) if (sc[k] === '' || sc[k] == null) delete sc[k];
  if (sc.type === 'chiffre') sc.valeur = Math.round(sc.valeur);
  if (sc.type !== 'affiche') { delete sc.scoreD; delete sc.scoreE; }
  if (sc.type === 'affiche' && sc.quand !== 'Terminé') { delete sc.scoreD; delete sc.scoreE; }
  if (sc.type === 'fin' && Array.isArray(sc.titre)) sc.titre = sc.titre.join(' ');
  if (sc.type === 'info' && typeof sc.titre === 'string') sc.titre = sc.titre.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean);
  if (sc.type === 'info' && sc.surligne != null && !(sc.surligne >= 0 && sc.surligne < sc.titre.length)) delete sc.surligne;
}
// L'intro ne se ressemble pas d'une vidéo à l'autre : 4 mises en scène qui tournent, aux couleurs du match principal
{
  const intro = script.scenes.find((x) => x.type === 'intro');
  const aff = script.scenes.find((x) => x.type === 'affiche');
  if (intro) {
    if (intro.lignes?.some((l) => /coup|envoi/i.test(l)) && aff) intro.lignes = [aff.codeD || aff.domicile.split(' ')[0], aff.scoreD != null ? `${aff.scoreD}-${aff.scoreE}` : 'vs', aff.codeE || aff.exterieur.split(' ')[0]];
    const minute = Number(id.match(/flash-(\d{4})/)?.[1] ?? 0);
    intro.variante = (numJour * 3 + numEd + minute) % 4;
    if (aff?.couleurD && aff?.couleurE) intro.couleurs = [aff.couleurD, aff.couleurE];
  }
}
const sources = [...new Set(script.scenes.map((s) => s.source).filter(Boolean))];
// Pas de tiret cadratin : remplacé par une virgule dans tous les textes
const sansTiret = (v) => typeof v === 'string' ? v.replace(/\s*—\s*/g, ', ').replace(/\s+–\s+/g, ', ') : Array.isArray(v) ? v.map(sansTiret) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansTiret(x)])) : v;
fs.writeFileSync(sortie, JSON.stringify(sansTiret({date, edition, format, theme: THEME, statut: 'a_valider', ...script, sourcesUtilisees: sources}), null, 2));
console.log(`→ ${sortie}`);
