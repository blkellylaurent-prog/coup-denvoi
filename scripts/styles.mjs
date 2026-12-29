// Les 30 styles des Shorts (marque/catalogue-styles.md) : chaque style a son angle, sa manière de commencer,
// son ordre de scènes, sa famille de titre et sa manière de finir. Le tirage ne garde que les styles qui
// conviennent à l'actualité du moment (pas de « surprise » sans surprise), et évite ceux des 7 derniers jours.
// Les règles de fiabilité ne changent pas : elles sont dans redaction.mjs et s'appliquent à tous les styles.

// ---------- Les 12 manières de commencer (l'accroche de l'intro, première phrase de 3 à 7 mots) ----------
export const DEBUTS = {
  D1: "LE CHIFFRE CHOC : la première phrase est un chiffre tiré des données et ce qu'il a d'étonnant (ex. « Soixante-sept pour cent. Et zéro victoire. »)",
  D2: "LA QUESTION : la première phrase est une question courte que tout le monde se pose (ex. « Comment Palace a-t-il tenu ? »)",
  D3: "LA SCÈNE RACONTÉE : la première phrase plante un moment précis du match, avec sa minute (ex. « Quatre-vingt-huitième minute. Rouge. »)",
  D4: "LE PARADOXE : la première phrase pose une contradiction (ex. « Il n'a pas marqué. Il a tout changé. »)",
  D5: "LA CITATION : la première phrase reprend en quelques mots une déclaration écrite dans un TEXTE, attribuée (ex. « On n’a pas mérité, lâche Arteta. »). Seulement si un TEXTE la donne, sinon commence par une question",
  D6: "LE COMPTE À REBOURS : la première phrase annonce une liste (ex. « Trois choses à retenir ce soir. »)",
  D7: "LE VISAGE : la première phrase nomme la personne au centre de la vidéo et ce qu'elle vient de faire (ex. « Mbappé, encore lui. »)",
  D8: "LE SCORE SEC : la première phrase est le score, puis une phrase qui dit pourquoi il compte (ex. « Un partout. Et tout change en haut. »)",
  D9: "L'AVANT/APRÈS : la première phrase oppose hier et aujourd'hui, avec des faits des données (ex. « Dixième il y a un mois. Cinquième ce soir. »)",
  D10: "L'INTERPELLATION : la première phrase parle directement au fan concerné (ex. « Fans de United, asseyez-vous. »)",
  D11: "LE RECORD : la première phrase annonce une première ou un record, UNIQUEMENT s'il est écrit dans un TEXTE (ex. « Personne n'avait fait ça. »), sinon commence par le chiffre le plus fort",
  D12: "LE FAUX SUSPENSE : la première phrase promet une révélation (ex. « Un seul joueur a tout changé. Devine qui. »)",
};

// ---------- Les 12 familles de titres (après le nom du grand club, qui reste en tête pour le référencement) ----------
export const TITRES = {
  T1: ['une question précise qui a une vraie réponse dans la vidéo', '« Arsenal : le titre s’est-il joué à Selhurst Park ? »'],
  T2: ['un chiffre fort tiré des données, puis ce qu’il cache', '« Arsenal : 67 % de possession et un seul point »'],
  T3: ['une révélation : le détail ou le moment que la vidéo explique', '« Palace : le changement qui a sauvé le nul contre Arsenal »'],
  T4: ['un duel de deux noms', '« Arsenal : Havertz contre Disasi, le duel qui a fait 1-1 »'],
  T5: ['une citation courte entre guillemets, écrite dans un TEXTE, attribuée (sinon une révélation)', '« Arsenal : "On n’a pas mérité", Arteta ne cache rien »'],
  T6: ['un avant/après avec deux faits des données', '« Chelsea : de dixième à cinquième en un mois »'],
  T7: ['une liste chiffrée', '« Arsenal : trois choses à retenir du nul à Palace »'],
  T8: ['un verdict court sur le résultat', '« Arsenal : le nul qui fait mal »'],
  T9: ['le portrait d’un joueur ou d’un entraîneur en quelques mots', '« Arsenal : Ødegaard, le chef d’orchestre qui n’a pas suffi »'],
  T10: ['l’enjeu : ce que ça peut changer', '« Arsenal : ce nul peut coûter le titre »'],
  T11: ['une rumeur attribuée à sa source et au conditionnel', '« PSG : selon L’Équipe, Paris pousserait pour ce milieu »'],
  T12: ['une interpellation des fans', '« United : fans mancuniens, ce match va vous énerver »'],
};

// ---------- Les 10 manières de finir (la fin pose toujours UNE question de débat qui nomme quelqu'un) ----------
export const FINS = {
  F1: 'LE DÉBAT : une question où les avis se partagent sur une décision ou un choix (ex. « Arteta doit-il changer son milieu ? »)',
  F2: 'LE PRONOSTIC DU PUBLIC, SANS PARI : demander de répondre en un mot, sans score ni pari (ex. « Le titre pour Arsenal ou pour City ? Un mot en commentaire. »)',
  F3: 'LE RENDEZ-VOUS : rappeler le prochain match (date tirée des données), puis la question (ex. « Prochain test mercredi à Fulham. Arsenal y arrivera-t-il sans Saka ? »)',
  F4: 'LA PHRASE QUI RESTE : une phrase courte qui résume la vidéo, puis la question (ex. « Parfois, un point vaut une victoire. Celui-ci en vaut-il une pour Palace ? »)',
  F5: 'LE CHIFFRE FINAL : redire le chiffre clé, puis la question (ex. « Trente-sept points, toujours en tête. Arsenal tiendra-t-il jusqu’en mai ? »)',
  F6: 'LA QUESTION AU JOUEUR : s’adresser au joueur ou à l’entraîneur de la vidéo (ex. « Ødegaard, que te manque-t-il pour marquer ? »)',
  F7: 'LE CHOIX À DEUX : deux noms, un seul choix (ex. « Havertz ou Disasi, qui a été le plus décisif ? »)',
  F8: 'LE SUSPENSE : annoncer ce qui arrive, puis la question (ex. « Demain, Liverpool reçoit City. Qui en profitera ? »)',
  F9: 'LE RETOUR AU DÉBUT : reprendre la question ou le chiffre de l’accroche et y répondre, puis une question de débat sur ce même sujet',
  F10: 'LE DÉFI : un défi aux fans, toujours en question (ex. « Cite un joueur qui a fait mieux ce mois-ci, si tu peux ? »)',
};

// ---------- Ce que les données permettent (pour ne tirer que des styles possibles) ----------
export const contexte = ({edition, matchs, candidats, date, actuSeule}) => {
  const jour = matchs.filter((m) => m.genre === 'resultat' && String(m.quand).slice(0, 10) === date);
  const venir = matchs.filter((m) => m.genre !== 'resultat');
  const textes = candidats.map((c) => `${c.titre} ${c.resume ?? ''}`).join(' ');
  const forme = (m) => [m.contexteD?.forme, m.contexteE?.forme].filter(Boolean);
  return {
    edition, actuSeule,
    resultats: jour.length, aVenir: venir.length,
    surprise: jour.some((m) => m.surprise),
    buts: jour.reduce((n, m) => n + (m.evenements ?? []).filter((e) => e.type === 'but').length, 0),
    butTardif: jour.some((m) => (m.evenements ?? []).some((e) => e.type === 'but' && e.minute >= 75)),
    decisif: jour.some((m) => (m.decisifsNum ?? []).length),
    stats: jour.some((m) => m.statsNum?.possession),
    compos: jour.some((m) => m.compos?.D?.systeme && m.compos?.E?.systeme && m.compos.D.systeme !== m.compos.E.systeme),
    competitions: new Set((actuSeule ? [] : edition === 'soir' ? jour : venir).map((m) => m.competition)).size,
    serie: venir.concat(jour).some((m) => forme(m).some((f) => /^(VVV|DDD)/.test(f) || /(VVV|DDD)$/.test(f))),
    afrique: candidats.some((c) => c.afrique),
    rumeur: candidats.some((c) => c.rumeurs) || /\b(selon|pourrait|aurait|serait|rumeur|transfert|mercato|offre|piste)\b/i.test(textes),
    record: /\b(record|historique|premier joueur|première fois|jamais vu|depuis 19\d\d|depuis 20\d\d)\b/i.test(textes),
    polemique: /\b(arbitr|var\b|penalty|polémique|colère|critique|sifflé|clash|tensions?|excuses?|sanction)/i.test(textes),
    coach: /\b(entraîneur|coach|technicien|tacticien|Mourinho|Guardiola|Arteta|Flick|Ancelotti|Simeone|Slot|Enrique|Kompany|Xabi|Alonso)\b/i.test(textes),
  };
};

// ---------- Les briques de scènes (une ligne de la structure) ----------
const briques = (B) => ({
  // soir : résultats du jour
  resultat: `affiche = LE RÉSULTAT LE PLUS FORT du jour (une SURPRISE en priorité, sinon le plus grand club) : ${B.AFF_FINI} ; etiquette « Le résultat » ou « La surprise »`,
  resultat2: `affiche = un autre grand résultat du jour (autre compétition si possible) : ${B.AFF_FINI} ; etiquette « Le résultat »`,
  resultat3: `affiche = un troisième résultat du jour : ${B.AFF_FINI} ; etiquette « Le résultat »`,
  surprise: `affiche = LA SURPRISE du jour (champ « surprise » des MATCHS) : ${B.AFF_FINI} ; etiquette « La surprise » ; la voix dit l'écart au classement entre les deux équipes (rangs des détails)`,
  frise: `frise : domicile et exterieur = ce même match ; la voix raconte les buts dans l'ordre (minute, buteur, passeur s'il est donné), et un carton rouge s'il y en a. etiquette « Le film du match »`,
  minute: `frise : domicile et exterieur = ce même match ; la voix décortique UNE SEULE action, la plus décisive (minute, ce qui s'est passé juste avant, ce que ça a changé). etiquette « La minute clé »`,
  tardif: `frise : domicile et exterieur = le match où un but est tombé après la soixante-quinzième minute ; la voix insiste sur les buts du dernier quart d'heure. etiquette « Le dernier quart d'heure »`,
  tournant: `info : LE TOURNANT, le moment qui a fait basculer ce match (but, carton rouge, changement), avec sa minute, et POURQUOI. etiquette « Le tournant »`,
  duel: `duel : domicile et exterieur = ce même match ; la voix dit ce que les stats racontent (qui a eu le ballon, qui a tiré, qui a cadré). etiquette « Les stats »`,
  compo: `compo : equipe = une des deux équipes de ce match ; la voix compare son système de jeu à celui de l'adversaire et dit lequel a eu raison. etiquette « Le plan de jeu »`,
  classement: `classement : equipe = l'équipe concernée (si c'est un championnat) ; la voix dit ce que ça change (place, points, écart). etiquette « Ce que ça change ». Si c'est une coupe : une info « La suite », seulement si un TEXTE le dit`,
  joueur: `joueur : nom = LE joueur le plus décisif du jour (champ « joueurs décisifs »), club = son club ; la voix dit ce qu'il a fait, avec les minutes. etiquette « L'homme du match »`,
  joueur2: `joueur : nom = le joueur le plus décisif de l'AUTRE camp ou d'un autre match du jour, club = son club ; la voix dit ce qu'il a fait. etiquette « En face »`,
  chiffreMatch: `chiffre : LE chiffre le plus parlant du jour tiré des détails des MATCHS (possession, tirs, buts, écart au classement), valeur entière, texte court ; source « ESPN » ; la voix dit ce qu'il cache. etiquette « Le chiffre »`,
  trioMatch: `trio : etiquette « En trois chiffres », EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des détails de CE match ; source « ESPN » ; la voix les relie entre eux`,
  analyse: `info : L'ANALYSE, avec nuance (voir ÉCRITURE HUMAINE). etiquette « L'analyse »`,
  paradoxe: `info : LE PARADOXE expliqué : pourquoi les chiffres et le résultat ne racontent pas la même chose, avec les données. etiquette « L'explication »`,
  lecon1: `info : CHOSE NUMÉRO UN à retenir, un fait du jour et ce qu'il veut dire. etiquette « Un »`,
  lecon2: `info : CHOSE NUMÉRO DEUX, un autre fait, d'un autre match si possible. etiquette « Deux »`,
  lecon3: `info : CHOSE NUMÉRO TROIS, la plus forte, gardée pour la fin. etiquette « Trois »`,
  scores: `info : les AUTRES scores du jour en une phrase rapide (matchs de la liste MATCHS pas encore cités, avec le score, noms recopiés EXACTEMENT) ; source « ESPN ». etiquette « Les autres scores »`,
  afriqueSoir: `info Afrique : afrique=true, etiquette « Afrique », badge ; un joueur africain qui a compté aujourd'hui, tiré des MATCHS ou des TEXTES`,
  record: `info : LE RECORD ou la première, tel qu'il est écrit dans un TEXTE (avec sa source exacte) : qui le détenait avant, comment il est tombé. etiquette « Le record »`,
  styles: `info : LE CHOC DES STYLES : ce que chaque équipe a voulu faire (système, possession, tirs) et qui a eu raison, tiré des détails. etiquette « Deux visions »`,
  // matin et midi : matchs à venir
  venir: `affiche = LE GROS MATCH à venir (aujourd'hui d'abord) : ${B.AFF_VENIR} ; etiquette « Le gros match »`,
  venir2: `affiche n°2 = un autre match important à venir (autre compétition si possible) : ${B.AFF_VENIR} ; etiquette « À suivre »`,
  venir3: `affiche n°3 = un troisième match à venir (autre championnat) : ${B.AFF_VENIR} ; etiquette « Ce week-end » ou « À suivre »`,
  enjeuClassement: `classement : equipe = une des deux équipes du gros match, competition = son championnat ; la voix explique ce qui se joue (places, points, écart). etiquette « L'enjeu ». (Si c'est une coupe : une info sur l'enjeu tirée des TEXTES)`,
  forme: `trio : etiquette « La forme », EXACTEMENT 3 objets {valeur entière, texte court en minuscules} tirés des détails des MATCHS (rang, points, victoires sur les cinq derniers) ; source « ESPN »`,
  cle: `info : LA CLÉ DU MATCH, ce qui va décider, dit comme un consultant, avec humilité (personne ne connaît le score). etiquette « La clé du match »`,
  serie: `info : LA SÉRIE : une équipe qui enchaîne les victoires ou les défaites (forme des détails des MATCHS), et pourquoi, avec les TEXTES. etiquette « La série »`,
  aSuivre: `joueur : nom = un joueur à suivre, cité dans un TEXTE ou dans les détails, club = son club ; la voix dit pourquoi, SANS chiffre de saison inventé. etiquette « L'homme à suivre »`,
  pays1: `affiche = le match phare d'un premier championnat : ${B.AFF_VENIR} ; etiquette = le pays (« Angleterre », « Espagne »…)`,
  pays2: `affiche = le match phare d'un deuxième championnat : ${B.AFF_VENIR} ; etiquette = le pays`,
  pays3: `affiche = le match phare d'un troisième championnat : ${B.AFF_VENIR} ; etiquette = le pays`,
  // toutes éditions : actualité des TEXTES
  nouveau: `info : DU NOUVEAU, une vraie nouveauté récente des TEXTES (blessure, retour, officialisation, déclaration) absente de DÉJÀ DIT, avec son POURQUOI. etiquette « Du nouveau »`,
  afrique: `info Afrique : afrique=true, etiquette « Afrique », badge (compétition ou club). Préfère un joueur africain en Europe, les Éperviers du Togo, la CAN`,
  sondage: `question : un sondage sur le sujet principal (question courte, 2 ou 3 options courtes) où les avis se partagent vraiment, jamais une réponse évidente ; aucun pari. etiquette « Ton avis »`,
  infoForte: `info : LA nouvelle la plus forte des TEXTES, celle du titre et de l'accroche, avec son POURQUOI ; source = la source EXACTE. etiquette « L'info du jour »`,
  chiffreTexte: `chiffre : un chiffre écrit dans un TEXTE sur ce même sujet (valeur entière, texte court), source = ce texte. etiquette « Le chiffre »`,
  polemique: `info : LA POLÉMIQUE, le fait discuté (arbitrage, choix, déclaration) tel que les TEXTES le racontent, avec la source. etiquette « La polémique »`,
  pour: `info : LE POUR, le meilleur argument d'un camp, tiré des TEXTES. etiquette « Pour »`,
  contre: `info : LE CONTRE, le meilleur argument de l'autre camp, tiré des TEXTES. etiquette « Contre »`,
  rumeur: `info : LA RUMEUR, au CONDITIONNEL et attribuée à sa source exacte (« selon … ») : qui, quel club, à quelles conditions si c'est écrit. etiquette « Mercato »`,
  pourquoiLui: `info : POURQUOI LUI : ce que ce joueur apporterait, avec des faits des TEXTES, au conditionnel. etiquette « Pourquoi lui »`,
  coach: `info : LA DÉCISION DE L'ENTRAÎNEUR (choix, système, déclaration) telle que les TEXTES la racontent, avec la source. etiquette « Le coach »`,
  effet: `info : L'EFFET de cette décision, ce qu'elle a donné ou peut donner, avec nuance. etiquette « L'effet »`,
  portrait: `info : LE PORTRAIT : d'où vient ce joueur, son poste, son rôle, UNIQUEMENT avec les TEXTES. etiquette « Qui est-il »`,
  histoire: `info : LE CONTEXTE : ce qui s'est passé avant pour ce club (série, crise, changement), tiré des TEXTES. etiquette « Le contexte »`,
  vf1: `info : VRAI OU FAUX numéro un : une affirmation qu'on entend, puis la réponse avec la source (« Vrai : … » ou « Faux : … »). etiquette « Vrai ou faux »`,
  vf2: `info : VRAI OU FAUX numéro deux, sur un autre sujet, avec la source. etiquette « Vrai ou faux »`,
  vf3: `info : VRAI OU FAUX numéro trois, le plus surprenant, avec la source. etiquette « Vrai ou faux »`,
});

// ---------- Les 30 styles ----------
// e : éditions possibles ; si : conditions sur les données ; plan : l'ordre des scènes (après l'intro, avant la fin)
const S = (id, nom, angle, e, si, debut, titre, fin, plan) => ({id, nom, angle, e, si, debut, titre, fin, plan});
export const STYLES = [
  S('match-raconte', 'Le match raconté', 'le plus gros match du jour, raconté dans l’ordre', ['soir'], (c) => c.resultats >= 1, 'D8', 'T8', 'F1', ['resultat', 'frise', 'tournant', 'duel', 'resultat2', 'joueur']),
  S('heros', 'Le héros', 'le joueur décisif du jour d’abord, le score ensuite', ['soir'], (c) => c.decisif, 'D7', 'T9', 'F6', ['joueur', 'resultat', 'frise', 'duel', 'resultat2', 'analyse']),
  S('tournant', 'Le tournant', 'le moment qui a fait basculer le match du jour', ['soir'], (c) => c.buts >= 1, 'D3', 'T3', 'F9', ['tournant', 'resultat', 'frise', 'joueur', 'resultat2', 'classement']),
  S('classement', 'Le classement', 'ce que les résultats du jour changent au classement', ['soir'], (c) => c.resultats >= 2, 'D9', 'T10', 'F2', ['classement', 'resultat', 'frise', 'resultat2', 'duel', 'analyse']),
  S('trois-choses', 'Les trois choses à retenir', 'trois leçons de la journée, la plus forte en dernier', ['soir'], (c) => c.resultats >= 2, 'D6', 'T7', 'F1', ['resultat', 'lecon1', 'resultat2', 'lecon2', 'joueur', 'lecon3']),
  S('duel-joueurs', 'Le duel', 'deux joueurs du jour face à face', ['soir'], (c) => c.decisif && c.resultats >= 2, 'D12', 'T4', 'F7', ['joueur', 'resultat', 'joueur2', 'resultat2', 'duel', 'analyse']),
  S('chiffre', 'Le chiffre qui étonne', 'un seul chiffre du jour, expliqué', ['soir'], (c) => c.stats, 'D1', 'T2', 'F5', ['chiffreMatch', 'resultat', 'duel', 'paradoxe', 'resultat2', 'joueur']),
  S('paradoxe', 'Le paradoxe', 'ce qui ne colle pas entre les chiffres et le résultat', ['soir'], (c) => c.stats, 'D4', 'T3', 'F4', ['resultat', 'duel', 'paradoxe', 'frise', 'resultat2', 'joueur']),
  S('soiree-express', 'La soirée en trente secondes', 'tous les scores du jour, très vite, le plus fou en dernier', ['soir'], (c) => c.resultats >= 4, 'D8', 'T8', 'F8', ['resultat3', 'duel', 'resultat2', 'scores', 'resultat', 'frise']),
  S('surprise', 'La surprise', 'le petit qui a fait tomber le gros', ['soir'], (c) => c.surprise, 'D12', 'T12', 'F1', ['surprise', 'frise', 'classement', 'joueur', 'resultat2', 'analyse']),
  S('record', 'Le record', 'un record ou une première écrite dans la presse', ['soir'], (c) => c.record && c.resultats >= 1, 'D11', 'T2', 'F10', ['record', 'resultat', 'frise', 'joueur', 'resultat2', 'analyse']),
  S('stats', 'Le face-à-face des stats', 'ce que les statistiques racontent vraiment', ['soir'], (c) => c.stats && c.resultats >= 2, 'D1', 'T2', 'F7', ['resultat', 'duel', 'trioMatch', 'resultat2', 'frise', 'analyse']),
  S('minute-cle', 'La minute clé', 'une seule action décortiquée', ['soir'], (c) => c.buts >= 1, 'D3', 'T3', 'F9', ['resultat', 'minute', 'joueur', 'duel', 'resultat2', 'classement']),
  S('afrique-soir', "L'Afrique ce soir", 'les joueurs africains qui ont compté aujourd’hui', ['soir'], (c) => c.afrique && c.resultats >= 1, 'D7', 'T9', 'F7', ['afriqueSoir', 'resultat', 'frise', 'joueur', 'resultat2', 'analyse']),
  S('choc-styles', 'Le choc des styles', 'deux manières de jouer, laquelle a eu raison', ['soir'], (c) => c.compos, 'D4', 'T4', 'F1', ['resultat', 'compo', 'styles', 'duel', 'resultat2', 'joueur']),
  S('dernier-quart', "Le dernier quart d'heure", 'tout ce qui s’est passé après la soixante-quinzième minute', ['soir'], (c) => c.butTardif, 'D3', 'T2', 'F8', ['tardif', 'resultat', 'joueur', 'resultat2', 'classement', 'analyse']),
  S('bilan-express', 'Le bilan express', 'la journée de championnat résumée', ['soir'], (c) => c.resultats >= 3, 'D8', 'T8', 'F5', ['resultat', 'classement', 'resultat2', 'joueur', 'resultat3', 'scores']),
  // matin et midi
  S('avant-choc', 'Avant le choc', 'le gros match à venir, sa forme, sa clé, son homme à suivre', ['matin', 'midi'], (c) => c.aVenir >= 2, 'D2', 'T10', 'F2', ['venir', 'enjeuClassement', 'cle', 'aSuivre', 'venir2', 'afrique']),
  S('carte-du-jour', 'La carte du jour', 'un match phare par championnat', ['matin', 'midi'], (c) => c.competitions >= 3, 'D6', 'T7', 'F8', ['pays1', 'nouveau', 'pays2', 'forme', 'pays3', 'afrique']),
  S('remontee', 'La série', 'une équipe en série avant son prochain match', ['matin', 'midi'], (c) => c.serie && c.aVenir >= 2, 'D9', 'T6', 'F3', ['serie', 'venir', 'forme', 'enjeuClassement', 'venir2', 'nouveau']),
  S('enjeu', "L'enjeu", 'ce qui se joue vraiment au classement', ['matin', 'midi'], (c) => c.aVenir >= 2, 'D1', 'T10', 'F2', ['venir', 'enjeuClassement', 'forme', 'venir2', 'afrique', 'sondage']),
  S('homme-a-suivre', "L'homme à suivre", 'un joueur à regarder dans le gros match', ['matin', 'midi'], (c) => c.aVenir >= 2, 'D7', 'T9', 'F6', ['aSuivre', 'venir', 'cle', 'venir2', 'forme', 'nouveau']),
  S('vrai-faux-programme', 'Le vrai ou faux', 'trois idées reçues vérifiées avant les matchs', ['matin', 'midi'], (c) => c.aVenir >= 2, 'D2', 'T1', 'F10', ['venir', 'vf1', 'venir2', 'vf2', 'forme', 'vf3']),
  S('polemique-programme', 'La polémique', 'le sujet qui divise, puis les matchs du jour', ['matin', 'midi'], (c) => c.polemique && c.aVenir >= 2, 'D10', 'T1', 'F1', ['polemique', 'venir', 'pour', 'venir2', 'contre', 'sondage']),
  S('mercato-programme', 'Le mercato expliqué', 'une rumeur attribuée, puis les matchs du jour', ['matin', 'midi'], (c) => c.rumeur && c.aVenir >= 2, 'D10', 'T11', 'F7', ['rumeur', 'venir', 'pourquoiLui', 'venir2', 'forme', 'afrique']),
  // actualité seule (pas de matchs) : les TEXTES
  S('polemique', 'La polémique', 'un fait discuté, les deux avis', ['actu'], (c) => c.polemique, 'D2', 'T1', 'F1', ['polemique', 'chiffreTexte', 'pour', 'sondage', 'contre']),
  S('mercato', 'Le mercato expliqué', 'une rumeur attribuée, au conditionnel', ['actu'], (c) => c.rumeur, 'D10', 'T11', 'F7', ['rumeur', 'chiffreTexte', 'pourquoiLui', 'sondage', 'nouveau']),
  S('coach', 'Le coach', 'la décision d’un entraîneur et ce qu’elle change', ['actu'], (c) => c.coach, 'D5', 'T5', 'F6', ['coach', 'chiffreTexte', 'effet', 'sondage', 'nouveau']),
  S('loupe', 'Le joueur à la loupe', 'un joueur dont on parle, expliqué', ['actu'], () => true, 'D7', 'T9', 'F6', ['infoForte', 'chiffreTexte', 'portrait', 'sondage', 'afrique']),
  S('histoire-club', "L'histoire d'un club", 'le contexte d’un club au cœur de l’actualité', ['actu'], () => true, 'D9', 'T6', 'F4', ['infoForte', 'chiffreTexte', 'histoire', 'sondage', 'afrique']),
  S('pour-contre', 'Le pour et le contre', 'une décision discutée, les arguments des deux camps', ['actu'], () => true, 'D2', 'T1', 'F7', ['infoForte', 'chiffreTexte', 'pour', 'sondage', 'contre']),
  S('vrai-faux', 'Le vrai ou faux', 'trois affirmations de l’actualité vérifiées', ['actu'], () => true, 'D2', 'T1', 'F10', ['vf1', 'chiffreTexte', 'vf2', 'sondage', 'vf3']),
];

// Variantes quand la manière prévue a servi à la vidéo d'avant (jamais deux fois de suite)
const AUTRES = {debut: Object.keys(DEBUTS), titre: Object.keys(TITRES), fin: Object.keys(FINS)};
const hacher = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Choisit le style : possible avec les données, pas utilisé ces 7 derniers jours, tiré selon l'édition
// recents : [{format, debut, titre, fin}] des vidéos précédentes, de la plus récente à la plus ancienne
export const choisirStyle = ({ctx, id, recents}) => {
  const ed = ctx.actuSeule ? 'actu' : ctx.edition;
  const possibles = STYLES.filter((s) => s.e.includes(ed) && s.si(ctx));
  if (!possibles.length) return null;
  const deja = new Set(recents.map((r) => r.format));
  const frais = possibles.filter((s) => !deja.has(s.id));
  // tout a servi cette semaine : le style utilisé il y a le plus longtemps
  const age = (s) => { const k = recents.findIndex((r) => r.format === s.id); return k < 0 ? 1e9 : k; };
  const plusVieux = Math.max(...possibles.map(age));
  const pool = frais.length ? frais : possibles.filter((s) => age(s) === plusVieux);
  const style = pool[hacher(id) % pool.length];
  const dernier = recents[0] ?? {};
  const varier = (cle, prevu) => {
    if (dernier[cle] !== prevu) return prevu;
    const liste = AUTRES[cle].filter((k) => k !== prevu && k !== dernier[cle]);
    return liste[hacher(id + cle) % liste.length];
  };
  return {...style, debut: varier('debut', style.debut), titre: varier('titre', style.titre), fin: varier('fin', style.fin)};
};

// Écrit la structure envoyée à Gemini pour ce style
export const structureDuStyle = (style, B) => {
  const br = briques(B);
  const n = style.plan.length + 2;
  const duree = n >= 8 ? '45 à 55 secondes' : '40 à 50 secondes';
  const lignes = style.plan.map((k, i) => `${i + 2}. ${br[k]}.`);
  const [famille, exemple] = TITRES[style.titre];
  return `Durée visée : ${duree}, ${n} scènes. STYLE DE LA VIDÉO : « ${style.nom} », ${style.angle}. Ce style décide de l'ordre des scènes, de l'accroche, du titre et de la fin : respecte-le.
Structure (dans cet ordre) :
1. intro : surtitre « ${style.nom} », ${B.TITRE_INTRO} MANIÈRE DE COMMENCER : ${DEBUTS[style.debut]}.
${lignes.join(String.fromCharCode(10))}
${n}. ${B.FIN} MANIÈRE DE FINIR : ${FINS[style.fin]}.
TITRE YOUTUBE de ce style : après le nom du grand club, ${famille} (exemple de forme seulement, les faits viennent des données : ${exemple}).`;
};
