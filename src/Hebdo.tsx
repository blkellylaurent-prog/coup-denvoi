import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import ICONES from './icones.json';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow/500.css';
import '@fontsource/playfair-display/800-italic.css';
import {K} from './Sport';
import {MARGE_VOIX, Piste} from './timing';

// « Le grand tour de la semaine » : vidéo paysage 1920x1080. Visuels animés, un décor différent par chapitre,
// et un « focus » qui suit la voix (le match ou l'équipe dont on parle est mis en avant).
const T = '"Anton", sans-serif', S = '"Barlow Condensed", sans-serif', B = '"Barlow", sans-serif';
const FIN_CH = 20;
const rs = (f: number, d = 0, stiff = 120) => spring({frame: f - d, fps: 30, config: {damping: 15, stiffness: stiff, mass: 0.8}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
const sin = (f: number, periode: number, dec = 0) => Math.sin(((f + dec) / periode) * Math.PI * 2);
const alea = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

type Match = {jour: string; competition: string; domicile: string; exterieur: string; codeD: string; codeE: string; couleurD: string | null; couleurE: string | null; scoreD: number; scoreE: number; buts: {minute: string; joueur: string; equipe: string; penalty: boolean; csc: boolean}[]; rouges: {minute: string; joueur: string; equipe: string}[]};
type Ligne = {rang: number; equipe: string; code: string; couleur: string | null; joues: number; diff: number; points: number};
type Affiche = {jour: string; date: string; heureGMT: string; competition: string; domicile: string; exterieur: string; codeD?: string; codeE?: string; couleurD?: string | null; couleurE?: string | null};
export type Chapitre = {id: string; type: string; comp?: string; badge?: string; titre: string; puces: string[]; voix: string; source: string; donnees: any};
export type HebdoProps = {style?: 'A' | 'B' | 'C'; date: string; debut: string; fin: string; titreYoutube: string; chapitres: Chapitre[]; partie?: string; emission?: string[]; finLignes?: string[];
  nom: string; compte: string; voix: (Piste | null)[] | null; musique: string | null};

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dateFr = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return `${d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`; };
const ABR: Record<string, string> = {'Liga': 'LIGA', 'Premier League': 'PL', 'Ligue 1': 'L1', 'Serie A': 'SERIE A', 'Bundesliga': 'BUNDES', 'Ligue des champions': 'LDC'};
const BADGES: Record<string, string> = {'esp.1': 'LIGA', 'eng.1': 'PREMIER LEAGUE', 'fra.1': 'LIGUE 1', 'ita.1': 'SERIE A', 'ger.1': 'BUNDESLIGA'};
const LIBELLES: Record<string, string> = {bref: 'EN BREF', resultats: 'LES RÉSULTATS', classement: 'LE CLASSEMENT', histoire: '', agenda: '', prochaines: '', chiffres: '', buteurs: '', tops: '', intro: '', fin: ''};

export const dureesHebdo = (chapitres: Chapitre[], voix?: (Piste | null)[] | null) => {
  const durees = chapitres.map((_, i) => (voix?.[i] ? MARGE_VOIX + Math.ceil(voix[i]!.duree * 30) + FIN_CH : 150));
  const debuts: number[] = []; let t = 0;
  for (const d of durees) { debuts.push(t); t += d; }
  return {durees, debuts, total: t};
};

// ---------- Focus : suit ce que dit la voix ----------
const norm = (t: string) => ` ${t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const GENERIQUES = new Set(['real', 'club', 'city', 'united', 'hove', 'albion', 'town', 'athletic', 'sporting', 'racing', 'stade', 'olympique', 'football', 'saint', 'borussia', 'bayer', 'paris', 'madrid', 'munich', 'germain']);
const ALIAS: Record<string, string[]> = {'paris saint germain': ['psg', 'parisiens', 'paris'], 'barcelona': ['barca', 'barcelone', 'blaugrana'], 'bayern munich': ['bayern', 'bavarois'], 'internazionale': ['inter'],
  'atletico madrid': ['atletico', 'colchoneros', 'rojiblancos'], 'real madrid': ['real madrid', 'merengues', 'madrilenes'], 'manchester city': ['manchester city', 'citizens'], 'manchester united': ['manchester united', 'red devils'],
  'tottenham hotspur': ['tottenham', 'spurs'], 'newcastle united': ['newcastle'], 'ac milan': ['milan'], 'borussia dortmund': ['dortmund'], 'bayer leverkusen': ['leverkusen'], 'marseille': ['om', 'olympique de marseille'],
  'athletic club': ['athletic'], 'real sociedad': ['sociedad'], 'real betis': ['betis'], 'arsenal': ['gunners'], 'liverpool': ['reds']};
const mentionne = (phrase: string, equipe: string) => {
  const p = norm(phrase), n = norm(equipe);
  if (p.includes(n)) return 3;
  const al = ALIAS[n.trim()] ?? [];
  if (al.some((a) => p.includes(norm(a)))) return 3;
  const mots = n.trim().split(' ').filter((w) => w.length >= 5 && !GENERIQUES.has(w));
  return mots.some((w) => p.includes(` ${w} `)) ? 2 : 0;
};
// Dernière équipe/élément cité par la voix jusqu'à l'instant courant : renvoie {indice, depuis (image)}
const focus = (piste: Piste | null, f: number, scores: (phrase: string) => number[], n: number, parDefaut: number) => {
  let idx = parDefaut, depuis = 0;
  const t = (f - MARGE_VOIX) / 30;
  for (const seg of piste?.segments ?? []) {
    if (seg.debut > t + 0.05) break;
    const sc = scores(seg.texte);
    const max = Math.max(...sc, 0);
    if (max > 0) { const k = sc.indexOf(max); if (k !== idx) depuis = MARGE_VOIX + Math.round(seg.debut * 30); idx = Math.min(n - 1, k); }
  }
  return {idx, depuis};
};

// ---------- Décor animé ----------
// Photos libres qui défilent (une toutes les ~7 s, fondu enchaîné, zoom lent dans un sens puis l'autre)
type PhotoH = {src: string; credit: string; nom?: string; club?: string; mots?: string[]; seul?: boolean};
const PAR_PHOTO = 150, FONDU = 20; // une photo de fond ne reste pas plus de 5 s
const Fond: React.FC<{f: number; teinte?: string; photos?: PhotoH[]}> = ({f, teinte = K.gazon, photos}) => {
  const image = photos?.length ? photos : null;
  const k = image ? Math.floor(f / PAR_PHOTO) % image.length : 0;
  return (
  <AbsoluteFill style={{background: teinte, isolation: 'isolate', zIndex: 0}}>
    {image ? (<>
      {image.map((p, j) => {
        const debut = Math.floor(f / PAR_PHOTO) * PAR_PHOTO, local = f - debut;
        const actif = j === k, precedent = j === (k - 1 + image.length) % image.length && image.length > 1 && f >= PAR_PHOTO;
        if (!actif && !(precedent && local < FONDU)) return null;
        const op = actif ? (f < PAR_PHOTO || image.length === 1 ? 1 : interpolate(local, [0, FONDU], [0, 1], {extrapolateRight: 'clamp'})) : 1;
        const t = (actif ? local : local + PAR_PHOTO) / PAR_PHOTO, sens = (Math.floor(f / PAR_PHOTO) + (actif ? 0 : 1)) % 2 ? -1 : 1;
        return <Img key={p.src} src={staticFile(p.src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 22%', opacity: op, zIndex: actif ? 2 : 1, transform: `scale(${1.06 + 0.08 * t}) translateX(${sens * (-1.5 + 3 * t)}%)`}} />;
      })}
      <AbsoluteFill style={{zIndex: 3, background: `linear-gradient(180deg, ${teinte}a6 0%, rgba(5,10,8,.6) 55%, rgba(5,10,8,.84) 100%)`}} />
      <div style={{position: 'absolute', zIndex: 4, right: 24, top: 12, fontFamily: 'sans-serif', fontSize: 18, color: 'rgba(255,255,255,.7)', whiteSpace: 'nowrap'}}>{image[k].credit.length > 100 ? image[k].credit.slice(0, 99) + '…' : image[k].credit}</div>
    </>) : null}
    <AbsoluteFill style={{background: `repeating-linear-gradient(90deg, ${K.gazon2} 0 220px, ${teinte} 220px 440px)`, opacity: image ? 0.1 : 0.5, transform: `translateX(${(f * 0.9) % 440}px)`}} />
    <svg width={1920} height={1080} style={{position: 'absolute', opacity: 0.1}}>
      <circle cx={960} cy={540} r={300} stroke="#fff" strokeWidth={6} fill="none" strokeDasharray={1900} strokeDashoffset={1900 * (1 - pr(f, 0, 50))} transform={`rotate(${f * 0.15} 960 540)`} />
      <line x1={960} y1={0} x2={960} y2={1080} stroke="#fff" strokeWidth={6} strokeDasharray={1080} strokeDashoffset={1080 * (1 - pr(f, 6, 40))} />
      <circle cx={960} cy={540} r={14} fill="#fff" />
    </svg>
    <AbsoluteFill style={{background: `linear-gradient(105deg, transparent ${(f * 0.35) % 160 - 40}%, rgba(255,255,255,.07) ${(f * 0.35) % 160 - 30}%, transparent ${(f * 0.35) % 160 - 15}%)`}} />
    {Array.from({length: 26}, (_, i) => {
      const x = alea(i) * 1920, vit = 0.3 + alea(i + 9) * 0.7, y = 1180 - ((f * vit * 1.2 + alea(i + 4) * 1300) % 1300);
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 6 + alea(i + 2) * 10, height: 6 + alea(i + 2) * 10, borderRadius: 20, background: K.lime, opacity: 0.12 + 0.18 * Math.abs(sin(f, 60 + i * 5, i * 9))}} />;
    })}
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, transparent 35%, rgba(0,0,0,.7) 100%)'}} />
  </AbsoluteFill>
  );
};
// Dessins au trait (icônes Tabler, licence MIT) : ils se dessinent trait par trait puis flottent doucement en décor
const DESSINS_POS = [[1500, 640, 360, -8], [1720, 160, 190, 10], [120, 760, 230, 6]];
const Dessins: React.FC<{f: number; type: string; graine: number}> = ({f, type, graine}) => {
  const noms: string[] = (ICONES as any).parType[type] ?? (ICONES as any).parType.resultats;
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    {noms.map((nom, i) => {
      const [x, y, t, rot] = DESSINS_POS[(i + graine) % DESSINS_POS.length];
      const p = pr(f, 4 + i * 10, 50 + i * 10);
      const traits: [string, Record<string, string>][] = (ICONES as any).traits[nom] ?? [];
      return (<svg key={nom + i} width={t} height={t} viewBox="0 0 24 24" style={{position: 'absolute', left: x - t / 2, top: y - t / 2 + Math.sin((f + i * 40) / 45) * 14, transform: `rotate(${rot + Math.sin((f + i * 30) / 70) * 4}deg)`, opacity: i === 0 ? 0.16 : 0.11}}
        fill="none" stroke={K.lime} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round">
        {traits.map(([balise, attrs], k) => React.createElement(balise, {...attrs, key: k, pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p}))}
      </svg>);
    })}
  </AbsoluteFill>);
};
const Entete: React.FC<{f: number; ch: Chapitre}> = ({f, ch}) => {
  const etiquette = ch.badge ?? (ch.comp ? BADGES[ch.comp] : '') ?? '';
  const sous = LIBELLES[ch.type];
  return (
    <div style={{position: 'absolute', top: 50, left: 0, transform: `translateX(${(1 - rs(f, 4)) * -800}px)`, display: 'flex', alignItems: 'center'}}>
      <div style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 52, padding: '8px 44px 8px 60px', clipPath: 'polygon(0 0, 100% 0, 95% 100%, 0 100%)', letterSpacing: 2}}>{etiquette || 'COUP D’ENVOI'}</div>
      {sous ? <div style={{color: K.blanc, fontFamily: S, fontWeight: 800, fontSize: 46, marginLeft: 26, letterSpacing: 4}}>{sous}</div> : null}
    </div>
  );
};
const Pied: React.FC<{source: string; compte: string}> = ({source, compte}) => (
  <div style={{position: 'absolute', bottom: 28, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 600, fontSize: 28, color: K.gris, letterSpacing: 2}}>
    <span>SOURCE : {source.toUpperCase()}</span><span style={{color: K.lime}}>{compte}</span>
  </div>
);
const SousTitres: React.FC<{piste: Piste | null; f: number}> = ({piste, f}) => {
  const t = (f - MARGE_VOIX) / 30;
  const seg = piste?.segments?.find((s) => t >= s.debut - 0.05 && t <= s.fin + 0.25);
  if (!seg) return null;
  return (
    <div style={{position: 'absolute', left: 140, right: 140, bottom: 78, textAlign: 'center'}}>
      <span style={{display: 'inline-block', background: 'rgba(0,0,0,.66)', color: K.blanc, fontFamily: B, fontWeight: 500, fontSize: 38, lineHeight: 1.25, padding: '10px 24px', borderRadius: 10}}>{seg.texte}</span>
    </div>
  );
};
// Couleur claire (Real, Tottenham…) : texte sombre, sinon blanc
const clair = (c: string | null) => { const h = (c ?? '').replace('#', ''); if (h.length !== 6) return false; const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 170; };
const Pastille: React.FC<{code: string; couleur: string | null; taille?: number}> = ({code, couleur, taille = 84}) => (
  <div style={{width: taille, height: taille, borderRadius: taille / 2, background: couleur ?? '#2a6f4a', border: `4px solid ${clair(couleur) ? K.lime : '#fff'}`, color: clair(couleur) ? '#0b1f14' : '#fff', fontFamily: S, fontWeight: 800, fontSize: taille * 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: 1, textShadow: clair(couleur) ? 'none' : '0 2px 6px rgba(0,0,0,.6)', flexShrink: 0}}>{code}</div>
);
const Ballon: React.FC<{taille?: number; rot?: number}> = ({taille = 80, rot = 0}) => (
  <svg width={taille} height={taille} viewBox="-50 -50 100 100" style={{transform: `rotate(${rot}deg)`}}>
    <circle r={46} fill="#fff" stroke="#111" strokeWidth={4} />
    <polygon points="0,-18 17,-6 10,14 -10,14 -17,-6" fill="#111" />
    {[0, 72, 144, 216, 288].map((a) => <line key={a} x1={0} y1={-18} x2={0} y2={-44} stroke="#111" strokeWidth={4} transform={`rotate(${a})`} />)}
  </svg>
);
const Compteur: React.FC<{valeur: number; f: number; d?: number; dur?: number}> = ({valeur, f, d = 0, dur = 30}) => <>{Math.round(valeur * pr(f, d, d + dur))}</>;

// ---------- Chapitres ----------
const Titre: React.FC<{f: number; p: HebdoProps}> = ({f, p}) => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
    <div style={{position: 'absolute', top: 0, bottom: 0, left: `${-30 + (f * 1.1) % 160}%`, width: '14%', background: 'linear-gradient(90deg, transparent, rgba(198,255,0,.16), transparent)', transform: 'skewX(-14deg)'}} />
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 50, color: K.lime, letterSpacing: 12, opacity: pr(f, 0, 12)}}>{p.emission ? `${p.partie === 'programme' ? 'POUR DEMAIN · ' : ''}${dateFr(p.fin).toUpperCase()}` : `SEMAINE DU ${dateFr(p.debut).toUpperCase()} AU ${dateFr(p.fin).toUpperCase()}`}</div>
    {(p.emission ?? (p.partie === 'avant' ? ['LA SEMAINE', 'QUI ARRIVE'] : ['LE GRAND', 'TOUR'])).map((l, i) => (<div key={i} style={{fontFamily: T, fontSize: 250, lineHeight: 0.95, color: i ? K.lime : K.blanc, transform: `translateX(${(1 - rs(f, 6 + i * 8)) * (i ? 1400 : -1400)}px) scale(${1 + 0.02 * sin(f, 80, i * 20)})`}}>{l}</div>))}
    <div style={{display: 'flex', gap: 20, marginTop: 40}}>
      {['LIGA', 'PREMIER LEAGUE', 'LIGUE 1', 'SERIE A', 'BUNDESLIGA'].map((c, i) => (<div key={c} style={{background: K.blanc, color: K.noir, fontFamily: T, fontSize: 44, padding: '6px 26px', opacity: rs(f, 34 + i * 5), transform: `translateY(${(1 - rs(f, 34 + i * 5)) * 60}px)`}}>{c}</div>))}
    </div>
    <div style={{position: 'absolute', bottom: 90, left: `${-10 + pr(f, 0, 170) * 120}%`}}><Ballon taille={110} rot={f * 9} /></div>
  </AbsoluteFill>
);

// Ouverture : le titre seulement 3 secondes, puis les gros faits en grand (score ou affiche), qui changent avec la voix
const Intro: React.FC<{f: number; p: HebdoProps; ch: Chapitre; piste: Piste | null}> = ({f, p, ch, piste}) => {
  const TITRE = 95;
  const vus = new Set<string>();
  const cartes: {dom: string; ext: string; codeD?: string; codeE?: string; couleurD?: string | null; couleurE?: string | null; haut: string; bas: string}[] = [];
  for (const m of [...(ch.donnees.aLaUne ?? []), ...(ch.donnees.grandsMatchs ?? [])] as Match[]) {
    const k = `${m.domicile}|${m.exterieur}`; if (vus.has(k)) continue; vus.add(k);
    cartes.push({dom: m.domicile, ext: m.exterieur, codeD: m.codeD, codeE: m.codeE, couleurD: m.couleurD, couleurE: m.couleurE, haut: m.competition, bas: `${m.scoreD} - ${m.scoreE}`});
  }
  for (const a of (ch.donnees.affiches ?? []) as Affiche[]) cartes.push({dom: a.domicile, ext: a.exterieur, codeD: a.codeD, codeE: a.codeE, couleurD: a.couleurD, couleurE: a.couleurE, haut: `${a.competition} · ${a.jour} ${Number(a.date.slice(8))}`, bas: a.heureGMT});
  if (f < TITRE || !cartes.length) return <AbsoluteFill style={{opacity: 1 - pr(f, TITRE - 10, TITRE)}}><Titre f={f} p={p} /></AbsoluteFill>;
  const {idx, depuis} = focus(piste, f, (ph) => cartes.map((c) => mentionne(ph, c.dom) + mentionne(ph, c.ext)), cartes.length, -1);
  const {i: k, lf} = idx >= 0 ? {i: idx, lf: f - Math.max(depuis, TITRE)} : {i: Math.floor((f - TITRE) / 120) % cartes.length, lf: (f - TITRE) % 120};
  const c = cartes[k], e = rs(lf, 0, 120), estScore = c.bas.includes(' - ');
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{position: 'absolute', top: 70, fontFamily: S, fontWeight: 800, fontSize: 44, color: K.lime, letterSpacing: 10}}>{p.emission ? p.emission.join(' ') : p.partie === 'avant' ? 'LA SEMAINE QUI ARRIVE' : 'LE GRAND TOUR'} · À LA UNE</div>
      <div key={k} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: e, transform: `scale(${0.85 + 0.15 * e})`}}>
        <div style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 46, padding: '4px 26px', borderRadius: 8, marginBottom: 40}}>{c.haut.toUpperCase()}</div>
        <div style={{display: 'flex', alignItems: 'center', gap: 70}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 520, transform: `translateX(${(1 - rs(lf, 3)) * -300}px)`}}><Pastille code={c.codeD ?? c.dom.slice(0, 3).toUpperCase()} couleur={c.couleurD ?? null} taille={230} /><div style={{fontFamily: T, fontSize: 64, color: K.blanc, marginTop: 20, textAlign: 'center'}}>{c.dom.toUpperCase()}</div></div>
          <div style={{fontFamily: T, fontSize: estScore ? 230 : 150, color: estScore ? K.blanc : K.or, transform: `scale(${0.4 + 0.6 * rs(lf, 2)})`, whiteSpace: 'nowrap'}}>{c.bas}</div>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 520, transform: `translateX(${(1 - rs(lf, 3)) * 300}px)`}}><Pastille code={c.codeE ?? c.ext.slice(0, 3).toUpperCase()} couleur={c.couleurE ?? null} taille={230} /><div style={{fontFamily: T, fontSize: 64, color: K.blanc, marginTop: 20, textAlign: 'center'}}>{c.ext.toUpperCase()}</div></div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const minuteNum = (m: string) => { const n = parseInt(m, 10); return Number.isFinite(n) ? Math.min(95, n) : 0; };

// Championnat en bref : tous les scores défilent en grille ; les matchs déjà racontés sont marqués, ceux que la voix cite s'allument
const Bref: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const matchs: (Match & {dejaRaconte?: boolean})[] = (ch.donnees.resultats ?? []).slice(0, 12);
  const t = (f - 8) / 30;
  const seg = piste?.segments?.find((s) => t >= s.debut - 0.1 && t <= s.fin + 0.3);
  const haut = (ch.donnees.haut ?? []).slice(0, 3);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 60, right: 60, top: 175, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 30px'}}>
        {matchs.map((x, i) => {
          const a = rs(f, 6 + i * 4), cite = seg ? mentionne(seg.texte, x.domicile) + mentionne(seg.texte, x.exterieur) > 0 : false;
          return (<div key={i} style={{display: 'flex', alignItems: 'center', height: 88, padding: '0 18px', borderRadius: 14, background: cite ? 'rgba(198,255,0,.18)' : 'rgba(0,0,0,.38)', border: cite ? `3px solid ${K.lime}` : '3px solid transparent', opacity: (x.dejaRaconte && !cite ? 0.55 : 1) * a, transform: `translateY(${(1 - a) * 60}px)`}}>
            <div style={{flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, fontFamily: S, fontWeight: 800, fontSize: 30, color: K.blanc, whiteSpace: 'nowrap', overflow: 'hidden'}}>{x.domicile}<Pastille code={x.codeD} couleur={x.couleurD} taille={50} /></div>
            <div style={{margin: '0 14px', background: K.blanc, color: K.noir, fontFamily: T, fontSize: 40, padding: '0 16px', borderRadius: 8, minWidth: 110, textAlign: 'center'}}><Compteur valeur={x.scoreD} f={f} d={10 + i * 4} /> - <Compteur valeur={x.scoreE} f={f} d={10 + i * 4} /></div>
            <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 12, fontFamily: S, fontWeight: 800, fontSize: 30, color: K.blanc, whiteSpace: 'nowrap', overflow: 'hidden'}}><Pastille code={x.codeE} couleur={x.couleurE} taille={50} />{x.exterieur}</div>
            {x.dejaRaconte ? <div style={{marginLeft: 10, fontFamily: S, fontWeight: 800, fontSize: 20, color: K.lime, letterSpacing: 1}}>★</div> : null}
          </div>);
        })}
      </div>
      {haut.length ? (<div style={{position: 'absolute', left: 60, right: 60, bottom: 150, display: 'flex', gap: 24, alignItems: 'center', opacity: pr(f, 30, 45)}}>
        <div style={{fontFamily: T, fontSize: 40, color: K.lime, marginRight: 10}}>EN TÊTE</div>
        {haut.map((e: any, i: number) => (<div key={i} style={{display: 'flex', alignItems: 'center', gap: 12, background: i ? 'rgba(0,0,0,.4)' : 'rgba(198,255,0,.16)', borderRadius: 12, padding: '8px 18px', fontFamily: S, fontWeight: 800, fontSize: 30, color: K.blanc}}>
          <span style={{color: K.lime}}>{e.rang}.</span><Pastille code={e.code} couleur={e.couleur} taille={44} />{e.equipe}<span style={{fontFamily: T, color: K.lime}}>{e.points} pts</span></div>))}
      </div>) : null}
    </AbsoluteFill>
  );
};

const Resultats: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const matchs: Match[] = (ch.donnees.resultats ?? []).slice(0, 8);
  const n = Math.max(1, matchs.length);
  const {idx: actif, depuis} = focus(piste, f, (ph) => matchs.map((m) => mentionne(ph, m.domicile) + mentionne(ph, m.exterieur)), n, 0);
  const m = matchs[actif];
  const lf = f - Math.max(depuis, 10); // image locale depuis le changement de match
  const melange = new Set(matchs.map((x) => x.competition)).size > 1;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 60, top: 170, width: 1000}}>
        {matchs.map((x, i) => {
          const a = rs(f, 8 + i * 5), on = i === actif;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', height: 78, marginBottom: 8, padding: '0 20px', borderRadius: 14, background: on ? 'rgba(198,255,0,.18)' : 'rgba(0,0,0,.35)', border: on ? `3px solid ${K.lime}` : '3px solid transparent', boxShadow: on ? `0 0 ${24 + 10 * sin(f, 30)}px rgba(198,255,0,.45)` : 'none', opacity: a, transform: `translateX(${(1 - a) * -300}px) scale(${on ? 1.02 : 1})`}}>
              <div style={{width: 130, fontFamily: S, fontWeight: 600, fontSize: 26, color: on ? K.lime : K.gris, textTransform: 'uppercase'}}>{melange ? ABR[x.competition] ?? x.competition : `${x.jour.slice(0, 3)}.`}</div>
              <div style={{flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 14, fontFamily: S, fontWeight: 800, fontSize: 34, color: K.blanc}}>{x.domicile}<Pastille code={x.codeD} couleur={x.couleurD} taille={58} /></div>
              <div style={{margin: '0 18px', background: K.blanc, color: K.noir, fontFamily: T, fontSize: 44, padding: '0 20px', borderRadius: 8, minWidth: 140, textAlign: 'center'}}><Compteur valeur={x.scoreD} f={f} d={14 + i * 5} /> - <Compteur valeur={x.scoreE} f={f} d={14 + i * 5} /></div>
              <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 14, fontFamily: S, fontWeight: 800, fontSize: 34, color: K.blanc}}><Pastille code={x.codeE} couleur={x.couleurE} taille={58} />{x.exterieur}</div>
            </div>
          );
        })}
      </div>
      <div key={actif} style={{position: 'absolute', right: 60, top: 170, width: 740, height: 800, background: 'rgba(0,0,0,.52)', borderRadius: 20, padding: '28px 30px', opacity: pr(f, 14, 28), overflow: 'hidden'}}>
        {m ? (<>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, transform: `scale(${0.85 + 0.15 * rs(lf, 0, 160)})`, transformOrigin: 'left center'}}>
            <Pastille code={m.codeD} couleur={m.couleurD} taille={74} />
            <div style={{fontFamily: T, fontSize: 82, color: K.lime}}><Compteur valeur={m.scoreD} f={lf} dur={22} />-<Compteur valeur={m.scoreE} f={lf} dur={22} /></div>
            <Pastille code={m.codeE} couleur={m.couleurE} taille={74} />
          </div>
          <div style={{fontFamily: S, fontWeight: 600, fontSize: 28, color: K.gris, margin: '8px 0 14px', letterSpacing: 2}}>{m.domicile.toUpperCase()} – {m.exterieur.toUpperCase()} · {ABR[m.competition] ?? m.competition}</div>
          {(m as any).contexte ? (<div style={{display: 'flex', gap: 14, margin: '0 0 6px', opacity: pr(lf, 6, 18)}}>
            {(['domicile', 'exterieur'] as const).map((cote) => { const c = (m as any).contexte[cote]; return c ? (<div key={cote} style={{flex: 1, background: 'rgba(255,255,255,.08)', borderRadius: 10, padding: '8px 12px', fontFamily: S, fontWeight: 800, fontSize: 24, color: K.blanc}}>
              {(cote === 'domicile' ? m.domicile : m.exterieur).toUpperCase()}<br /><span style={{color: K.lime, fontFamily: T, fontSize: 30}}>{c.rang}e · {c.points} pts</span>{c.ecartLeader ? <span style={{color: K.gris}}> · à {c.ecartLeader} du 1er</span> : <span style={{color: K.or}}> · LEADER</span>}</div>) : null; })}
          </div>) : null}
          {/* ligne de temps du match : la balle avance, les buts apparaissent à leur minute */}
          <svg width={680} height={170} viewBox="0 15 680 170">
            <line x1={10} y1={100} x2={670} y2={100} stroke="rgba(255,255,255,.25)" strokeWidth={6} strokeLinecap="round" />
            <line x1={10} y1={100} x2={10 + 660 * pr(lf, 0, 40)} y2={100} stroke={K.lime} strokeWidth={6} strokeLinecap="round" />
            {[0, 45, 90].map((mn) => <g key={mn}><line x1={10 + (mn / 95) * 660} y1={90} x2={10 + (mn / 95) * 660} y2={110} stroke="rgba(255,255,255,.5)" strokeWidth={3} /><text x={10 + (mn / 95) * 660} y={134} textAnchor="middle" fontFamily={S} fontWeight={600} fontSize={24} fill="#9DB3A5">{mn}'</text></g>)}
            {m.buts.map((b, i) => {
              const x = 10 + (minuteNum(b.minute) / 95) * 660, dom = b.equipe === m.domicile, a = rs(lf, 18 + i * 7, 160);
              return (<g key={i} transform={`translate(${x} ${100 - (dom ? 40 : -40) * a})`}><circle r={17 * a} fill={(dom ? m.couleurD : m.couleurE) ?? K.or} stroke="#fff" strokeWidth={4} />
                <text y={dom ? -26 : 44} textAnchor="middle" fontFamily={S} fontWeight={800} fontSize={22} fill="#fff" opacity={a}>{b.joueur.split(' ').slice(-1)[0]}</text></g>);
            })}
            <g transform={`translate(${10 + 660 * pr(lf, 0, 40)} 100)`}><circle r={0.1} /><foreignObject x={-16} y={-16} width={32} height={32}><Ballon taille={32} rot={lf * 14} /></foreignObject></g>
          </svg>
          {m.buts.length ? m.buts.map((b, i) => (<div key={i} style={{display: 'flex', gap: 18, alignItems: 'baseline', fontFamily: B, fontWeight: 500, fontSize: 30, color: K.blanc, marginBottom: 2, opacity: pr(lf, 24 + i * 5, 34 + i * 5), transform: `translateX(${(1 - pr(lf, 24 + i * 5, 34 + i * 5)) * 60}px)`}}>
            <span style={{fontFamily: T, fontSize: 32, color: K.or, width: 100}}>{b.minute}</span><span>{b.joueur}{b.penalty ? ' (pen.)' : ''}{b.csc ? ' (c.s.c.)' : ''}</span></div>))
            : <div style={{fontFamily: B, fontSize: 32, color: K.gris}}>Aucun but : score nul et vierge.</div>}
          {m.rouges.map((r, i) => (<div key={i} style={{fontFamily: B, fontSize: 30, color: K.rouge, marginTop: 8}}>🟥 {r.joueur} ({r.minute})</div>))}
        </>) : null}
      </div>
    </AbsoluteFill>
  );
};

const Classement: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const haut: Ligne[] = ch.donnees.haut ?? [], bas: Ligne[] = ch.donnees.bas ?? [];
  const toutes = [...haut, ...bas];
  const max = Math.max(...toutes.map((x) => x.points), 1);
  const {idx} = focus(piste, f, (ph) => toutes.map((x) => mentionne(ph, x.equipe)), toutes.length, -1);
  const ligne = (x: Ligne, i: number, zone: 'haut' | 'bas') => {
    const a = rs(f, 6 + i * 4), on = toutes[idx]?.equipe === x.equipe;
    return (
      <div key={x.equipe} style={{display: 'flex', alignItems: 'center', height: 60, marginBottom: 4, padding: '0 20px', borderRadius: 12, background: on ? 'rgba(198,255,0,.22)' : x.rang === 1 ? 'rgba(198,255,0,.1)' : 'rgba(0,0,0,.4)', border: on ? `3px solid ${K.lime}` : '3px solid transparent', boxShadow: on ? '0 0 28px rgba(198,255,0,.5)' : 'none', opacity: a, transform: `translateX(${(1 - a) * -250}px) scale(${on ? 1.025 : 1})`}}>
        <div style={{width: 70, fontFamily: T, fontSize: 38, color: x.rang === 1 ? K.lime : zone === 'bas' ? K.rouge : K.blanc}}>{x.rang}</div>
        <Pastille code={x.code} couleur={x.couleur} taille={46} />
        <div style={{width: 400, marginLeft: 18, fontFamily: S, fontWeight: 800, fontSize: 34, color: K.blanc}}>{x.equipe}</div>
        <div style={{width: 80, fontFamily: B, fontWeight: 500, fontSize: 30, color: K.gris, textAlign: 'center'}}>{x.joues} j.</div>
        <div style={{width: 120, fontFamily: B, fontWeight: 500, fontSize: 30, color: x.diff >= 0 ? K.lime : K.rouge, textAlign: 'center'}}>{x.diff > 0 ? '+' : ''}{x.diff}</div>
        <div style={{flex: 1, height: 26, background: 'rgba(255,255,255,.1)', borderRadius: 13, marginRight: 24}}>
          <div style={{height: '100%', width: `${(x.points / max) * 100 * pr(f, 10 + i * 4, 50 + i * 4)}%`, borderRadius: 13, background: zone === 'bas' ? K.rouge : K.lime}} />
        </div>
        <div style={{width: 90, fontFamily: T, fontSize: 40, color: K.blanc, textAlign: 'right'}}><Compteur valeur={x.points} f={f} d={10 + i * 4} dur={40} /></div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 120, top: 140, right: 120}}>
        {haut.map((x, i) => ligne(x, i, 'haut'))}
        <div style={{textAlign: 'center', fontFamily: S, fontWeight: 600, fontSize: 24, color: K.gris, letterSpacing: 8, margin: '2px 0'}}>· · · ZONE ROUGE · · ·</div>
        {bas.map((x, i) => ligne(x, i + haut.length, 'bas'))}
      </div>
    </AbsoluteFill>
  );
};

const Histoire: React.FC<{f: number; ch: Chapitre}> = ({f, ch}) => {
  const lead: {competition: string; top: {equipe: string; code: string; couleur: string | null; points: number}[]}[] = []; // plus d’encadré des leaders sous une histoire : il n’avait aucun rapport avec ce qui est raconté
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 50, top: 120, fontFamily: T, fontSize: 520, color: 'rgba(198,255,0,.07)', lineHeight: 1, transform: `translateY(${sin(f, 120) * 14}px)`}}>“</div>
      <div style={{position: 'absolute', left: 80, top: 180, width: 900}}>
        <div style={{fontFamily: T, fontSize: 112, lineHeight: 1.02, color: K.blanc, transform: `translateX(${(1 - rs(f, 4)) * -900}px)`}}>{ch.titre.toUpperCase()}</div>
        <div style={{marginTop: 30, display: 'inline-block', background: K.lime, color: K.noir, fontFamily: S, fontWeight: 800, fontSize: 34, padding: '6px 22px', letterSpacing: 3, opacity: pr(f, 20, 34)}}>D’APRÈS : {ch.source.toUpperCase()}</div>
      </div>
      <div style={{position: 'absolute', right: 80, top: 180, width: 800}}>
        {ch.puces.map((t, i) => { const a = rs(f, 24 + i * 40, 90); return (
          <div key={i} style={{background: 'rgba(0,0,0,.55)', borderLeft: `10px solid ${K.lime}`, borderRadius: 12, padding: '26px 32px', marginBottom: 24, fontFamily: B, fontWeight: 500, fontSize: 44, color: K.blanc, opacity: a, transform: `translateX(${(1 - a) * 400}px)`}}>{t}</div>); })}
      </div>
      <div style={{position: 'absolute', left: 60, right: 60, bottom: 175, display: 'flex', gap: 14, opacity: pr(f, 40, 60)}}>
        {lead.map((c, i) => (<div key={c.competition} style={{flex: 1, background: 'rgba(0,0,0,.5)', borderRadius: 14, padding: '10px 14px', transform: `translateY(${(1 - rs(f, 40 + i * 5)) * 80}px)`}}>
          <div style={{fontFamily: S, fontWeight: 800, fontSize: 24, color: K.lime, letterSpacing: 2}}>{c.competition.toUpperCase()}</div>
          <div style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: 4}}><Pastille code={c.top[0].code} couleur={c.top[0].couleur} taille={40} /><div style={{fontFamily: S, fontWeight: 800, fontSize: 28, color: K.blanc, flex: 1}}>{c.top[0].equipe}</div><div style={{fontFamily: T, fontSize: 32, color: K.blanc}}>{c.top[0].points}</div></div>
        </div>))}
      </div>
    </AbsoluteFill>
  );
};

const Tops: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const lead: {competition: string; top: {rang: number; equipe: string; code: string; couleur: string | null; points: number}[]; ecart: number}[] = ch.donnees.leaders ?? [];
  const {idx} = focus(piste, f, (ph) => lead.map((c) => (norm(ph).includes(norm(c.competition)) ? 3 : 0) + c.top.reduce((s, t) => s + (mentionne(ph, t.equipe) > 0 ? 2 : 0), 0)), lead.length, -1);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 50, right: 50, top: 150, display: 'flex', gap: 16}}>
        {lead.map((c, i) => { const a = rs(f, 8 + i * 8), on = i === idx; return (
          <div key={c.competition} style={{flex: 1, background: on ? 'rgba(198,255,0,.16)' : 'rgba(0,0,0,.5)', border: on ? `3px solid ${K.lime}` : '3px solid transparent', borderRadius: 18, padding: '14px 12px', height: 690, opacity: a, transform: `perspective(900px) rotateY(${(1 - a) * 80}deg) translateY(${on ? -10 : 0}px)`, boxShadow: on ? '0 0 30px rgba(198,255,0,.4)' : 'none'}}>
            <div style={{fontFamily: T, fontSize: 40, color: K.lime, textAlign: 'center', lineHeight: 1.05, minHeight: 70}}>{c.competition.toUpperCase()}</div>
            {c.top.map((t, k) => (<div key={t.equipe} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 12, opacity: pr(f, 20 + i * 8 + k * 6, 32 + i * 8 + k * 6)}}>
              <Pastille code={t.code} couleur={t.couleur} taille={k === 0 ? 84 : 54} />
              <div style={{fontFamily: S, fontWeight: 800, fontSize: k === 0 ? 32 : 26, color: K.blanc, marginTop: 6, textAlign: 'center'}}>{t.rang}. {t.equipe}</div>
              <div style={{fontFamily: T, fontSize: k === 0 ? 50 : 34, color: k === 0 ? K.lime : K.gris}}><Compteur valeur={t.points} f={f} d={24 + i * 8} dur={40} /> pts</div>
            </div>))}
            <div style={{textAlign: 'center', marginTop: 10, fontFamily: B, fontWeight: 500, fontSize: 26, color: K.or}}>+{c.ecart} sur le 2ᵉ</div>
          </div>); })}
      </div>
    </AbsoluteFill>
  );
};

const Carte: React.FC<{f: number; d: number; etiquette: string; valeur: number; unite: string; detail: string}> = ({f, d, etiquette, valeur, unite, detail}) => {
  const a = rs(f, d);
  return (
    <div style={{flex: 1, background: 'rgba(0,0,0,.55)', borderRadius: 18, padding: '12px 16px', textAlign: 'center', opacity: a, transform: `scale(${0.7 + 0.3 * a})`}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 26, color: K.lime, letterSpacing: 4}}>{etiquette}</div>
      <div style={{fontFamily: T, fontSize: 88, lineHeight: 1.05, color: K.blanc}}><Compteur valeur={valeur} f={f} d={d + 6} dur={40} /></div>
      <div style={{fontFamily: S, fontWeight: 600, fontSize: 26, color: K.gris}}>{unite}</div>
      <div style={{fontFamily: B, fontWeight: 500, fontSize: 28, color: K.blanc, marginTop: 4}}>{detail}</div>
    </div>
  );
};
const Chiffres: React.FC<{f: number; ch: Chapitre}> = ({f, ch}) => {
  const lignes: [string, any][] = ([['LIGA', ch.donnees.liga], ['PREMIER LEAGUE', ch.donnees.premierLeague], ['LIGUE 1', ch.donnees.ligue1]] as [string, any][]).filter(([, c]) => c);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 80, right: 80, top: 150}}>
        {lignes.map(([nom, c], r) => (
          <div key={nom} style={{marginBottom: 14}}>
            <div style={{fontFamily: T, fontSize: 40, color: K.blanc, marginBottom: 6, opacity: pr(f, r * 36, r * 36 + 12)}}>{nom} · {c.butsSemaine} BUTS EN {c.matchs} MATCHS</div>
            <div style={{display: 'flex', gap: 20}}>
              <Carte f={f} d={r * 36 + 4} etiquette="PLUS GROS ÉCART" valeur={c.plusGrosScore?.ecart ?? 0} unite="buts d’écart" detail={c.plusGrosScore?.match ?? '—'} />
              <Carte f={f} d={r * 36 + 12} etiquette="MEILLEURE ATTAQUE" valeur={c.meilleureAttaque.buts} unite="buts marqués" detail={c.meilleureAttaque.equipe} />
              <Carte f={f} d={r * 36 + 20} etiquette="MEILLEURE DÉFENSE" valeur={c.meilleureDefense.buts} unite="buts encaissés" detail={c.meilleureDefense.equipe} />
            </div>
          </div>))}
      </div>
    </AbsoluteFill>
  );
};

const Buteurs: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const l = (ch.donnees.buteurs ?? []) as {joueur: string; equipe: string; competition: string; buts: number}[];
  const max = Math.max(...l.map((x) => x.buts), 1);
  const {idx} = focus(piste, f, (ph) => l.map((x) => (norm(ph).includes(norm(x.joueur.split(' ').slice(-1)[0])) ? 3 : 0)), l.length, -1);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 120, right: 120, top: 190}}>
        {l.map((x, i) => (
          <div key={x.joueur} style={{display: 'flex', alignItems: 'center', height: 112, marginBottom: 14, borderRadius: 16, padding: '0 16px', background: i === idx ? 'rgba(198,255,0,.16)' : 'transparent', opacity: rs(f, 6 + i * 9), transform: `translateX(${(1 - rs(f, 6 + i * 9)) * -200}px)`}}>
            <div style={{width: 70, fontFamily: T, fontSize: 56, color: K.lime}}>{i + 1}</div>
            <div style={{width: 560}}><div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: K.blanc}}>{x.joueur}</div><div style={{fontFamily: B, fontWeight: 500, fontSize: 28, color: K.gris}}>{x.equipe} · {x.competition}</div></div>
            <div style={{flex: 1, height: 44, background: 'rgba(255,255,255,.1)', borderRadius: 22, position: 'relative'}}>
              <div style={{height: '100%', width: `${(x.buts / max) * 100 * pr(f, 10 + i * 9, 50 + i * 9)}%`, background: K.lime, borderRadius: 22}} />
              <div style={{position: 'absolute', top: -18, left: `calc(${(x.buts / max) * 100 * pr(f, 10 + i * 9, 50 + i * 9)}% - 40px)`}}><Ballon taille={80} rot={f * 10} /></div>
            </div>
            <div style={{width: 170, textAlign: 'right', fontFamily: T, fontSize: 64, color: K.blanc}}>{x.buts} <span style={{fontSize: 30, color: K.gris}}>but{x.buts > 1 ? 's' : ''}</span></div>
          </div>))}
      </div>
    </AbsoluteFill>
  );
};

// Quand la voix ne cite personne, l'écran avance quand même tout seul (jamais d'image figée plus de quelques secondes)
const suivant = (idx: number, depuis: number, f: number, n: number, pas: number) => idx >= 0 ? {i: idx, lf: f - depuis} : {i: Math.floor(f / pas) % Math.max(1, n), lf: f % pas};

// Aussi cette semaine : un jour à la fois, en grand ; la frise des jours en haut montre où on en est
const Agenda: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const aff: Affiche[] = ch.donnees.affiches ?? [];
  const jours = [...new Set(aff.map((a) => `${a.jour}|${a.date}`))].slice(0, 6);
  const {idx, depuis} = focus(piste, f, (ph) => aff.map((x) => mentionne(ph, x.domicile) + mentionne(ph, x.exterieur)), aff.length, -1);
  const jourFocus = idx >= 0 ? jours.findIndex((j) => j.endsWith(aff[idx].date)) : -1;
  const {i: k, lf} = suivant(jourFocus, depuis, f, jours.length, 170);
  const [nom, date] = (jours[k] ?? '|').split('|');
  const matchs = aff.filter((x) => x.date === date).slice(0, 4);
  const e = rs(lf, 0, 120);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 70, right: 70, top: 165, display: 'flex', gap: 12}}>
        {jours.map((j, n) => { const on = n === k; return (
          <div key={j} style={{flex: 1, textAlign: 'center', padding: '10px 0', borderRadius: 12, background: on ? K.lime : 'rgba(0,0,0,.45)', color: on ? K.noir : K.gris, fontFamily: T, fontSize: 34, transform: `scale(${on ? 1.04 : 1})`}}>
            {j.split('|')[0].slice(0, 3).toUpperCase()} {Number(j.split('|')[1].slice(8))}</div>); })}
      </div>
      <div key={date} style={{position: 'absolute', left: 70, right: 70, top: 270, opacity: e, transform: `translateX(${(1 - e) * 220}px)`}}>
        <div style={{fontFamily: T, fontSize: 96, color: K.blanc, textTransform: 'uppercase', marginBottom: 18}}>{nom} {Number((date ?? '').slice(8))}</div>
        {matchs.map((x, i) => { const a = rs(lf, 8 + i * 7), on = idx >= 0 && x === aff[idx]; return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, height: 118, marginBottom: 14, padding: '0 28px', borderRadius: 16, background: on ? 'rgba(198,255,0,.2)' : 'rgba(0,0,0,.5)', border: on ? `3px solid ${K.lime}` : '3px solid transparent', opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>
            <span style={{fontFamily: T, fontSize: 52, color: K.or, width: 150}}>{x.heureGMT}</span>
            <Pastille code={x.codeD ?? x.domicile.slice(0, 3).toUpperCase()} couleur={x.couleurD ?? null} taille={74} />
            <span style={{fontFamily: S, fontWeight: 800, fontSize: 46, color: K.blanc, flex: 1}}>{x.domicile} <span style={{color: K.gris}}>–</span> {x.exterieur}</span>
            <Pastille code={x.codeE ?? x.exterieur.slice(0, 3).toUpperCase()} couleur={x.couleurE ?? null} taille={74} />
            <span style={{fontFamily: S, fontWeight: 800, fontSize: 28, color: K.lime, width: 150, textAlign: 'right'}}>{ABR[x.competition] ?? x.competition}</span>
          </div>); })}
      </div>
      <div style={{position: 'absolute', left: 70, bottom: 150, fontFamily: B, fontWeight: 500, fontSize: 28, color: K.gris}}>Heures GMT</div>
    </AbsoluteFill>
  );
};

// Prochaines rencontres : une grande affiche pour le club dont parle la voix, la liste complète en petit à droite
const Prochaines: React.FC<{f: number; ch: Chapitre; piste: Piste | null}> = ({f, ch, piste}) => {
  const l = (ch.donnees.prochaines ?? []) as {club: string; code: string; couleur: string | null; adversaire: string; codeAdv?: string; couleurAdv?: string | null; aDomicile: boolean; competition: string; jour: string; date: string; heureGMT: string; aujourdhui: boolean}[];
  const {idx, depuis} = focus(piste, f, (ph) => l.map((x) => mentionne(ph, x.club) * 2 + mentionne(ph, x.adversaire)), l.length, -1);
  const {i: k, lf} = suivant(idx, depuis, f, l.length, 150);
  const x = l[k];
  const e = rs(lf, 0, 130);
  return (
    <AbsoluteFill>
      {x ? (<div key={x.club} style={{position: 'absolute', left: 70, top: 175, width: 1090, height: 720, borderRadius: 26, overflow: 'hidden', background: `linear-gradient(135deg, ${(x.couleur ?? '#1d5c3a')}cc, rgba(0,0,0,.72) 70%)`, opacity: e, transform: `scale(${0.9 + 0.1 * e}) translateX(${(1 - e) * -120}px)`, boxShadow: '0 30px 80px rgba(0,0,0,.5)'}}>
        <div style={{position: 'absolute', left: 50, top: 40, display: 'flex', gap: 14}}>
          {x.aujourdhui ? <div style={{background: K.rouge, color: K.blanc, fontFamily: T, fontSize: 40, padding: '4px 22px', borderRadius: 8, transform: `scale(${1 + 0.05 * Math.sin(f / 6)})`}}>AUJOURD’HUI</div> : null}
          <div style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 40, padding: '4px 22px', borderRadius: 8}}>{x.competition.toUpperCase()}</div>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 60}}>
          <div style={{textAlign: 'center', transform: `translateX(${(1 - rs(lf, 4)) * -200}px)`}}><Pastille code={x.code} couleur={x.couleur} taille={210} /><div style={{fontFamily: T, fontSize: 54, color: K.blanc, marginTop: 18}}>{x.club.toUpperCase()}</div></div>
          <div style={{fontFamily: T, fontSize: 110, color: K.lime, transform: `scale(${rs(lf, 10)})`}}>VS</div>
          <div style={{textAlign: 'center', transform: `translateX(${(1 - rs(lf, 4)) * 200}px)`}}><Pastille code={x.codeAdv ?? x.adversaire.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase()} couleur={x.couleurAdv ?? null} taille={210} /><div style={{fontFamily: T, fontSize: 54, color: K.blanc, marginTop: 18}}>{x.adversaire.toUpperCase()}</div></div>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 60, textAlign: 'center', fontFamily: S, fontWeight: 800, fontSize: 52, color: K.or, opacity: pr(lf, 14, 26)}}>
          {x.aujourdhui ? 'AUJOURD’HUI' : `${x.jour.toUpperCase()} ${Number(x.date.slice(8))}`} · {x.heureGMT} GMT · {x.aDomicile ? 'À DOMICILE' : 'À L’EXTÉRIEUR'}</div>
      </div>) : null}
      <div style={{position: 'absolute', right: 60, top: 175, width: 600}}>
        {l.slice(0, 10).map((y, i) => { const on = i === k; return (
          <div key={y.club} style={{display: 'flex', alignItems: 'center', gap: 12, height: 64, marginBottom: 8, padding: '0 14px', borderRadius: 12, background: on ? 'rgba(198,255,0,.22)' : 'rgba(0,0,0,.45)', border: on ? `2px solid ${K.lime}` : '2px solid transparent', opacity: pr(f, 4 + i * 3, 14 + i * 3)}}>
            <Pastille code={y.code} couleur={y.couleur} taille={44} />
            <span style={{flex: 1, fontFamily: S, fontWeight: 800, fontSize: 26, color: on ? K.blanc : K.gris, whiteSpace: 'nowrap', overflow: 'hidden'}}>{y.club} – {y.adversaire}</span>
            <span style={{fontFamily: B, fontWeight: 500, fontSize: 22, color: K.or}}>{y.aujourdhui ? 'auj.' : `${y.jour.slice(0, 3)} ${Number(y.date.slice(8))}`}</span>
          </div>); })}
      </div>
    </AbsoluteFill>
  );
};

const Fin: React.FC<{f: number; p: HebdoProps}> = ({f, p}) => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
    {Array.from({length: 40}, (_, i) => (<div key={i} style={{position: 'absolute', left: alea(i) * 1920, top: -40 + ((f * (3 + alea(i + 3) * 5) + alea(i + 7) * 1200) % 1200), width: 14, height: 26, background: [K.lime, K.blanc, K.or][i % 3], transform: `rotate(${f * (4 + i % 5)}deg)`, opacity: 0.8}} />))}
    <div style={{fontFamily: T, fontSize: 190, color: K.blanc, transform: `scale(${0.7 + 0.3 * rs(f, 4)})`, textAlign: 'center', lineHeight: 1}}>{p.finLignes?.[0] ?? (p.partie === 'avant' ? 'BONNE SEMAINE' : 'DEMAIN MATIN')}<br /><span style={{color: K.lime}}>{p.finLignes?.[1] ?? (p.partie === 'avant' ? 'DE FOOT' : 'LA SUITE')}</span></div>
    <div style={{marginTop: 40, background: K.lime, color: K.noir, fontFamily: T, fontSize: 60, padding: '8px 44px', opacity: pr(f, 22, 36), transform: `scale(${1 + 0.03 * sin(f, 40)})`}}>ABONNE-TOI · {p.compte.toUpperCase()}</div>
  </AbsoluteFill>
);

// ---------- Plans : un écran ne reste jamais plus de 5 s ----------
// Styles en alternance d'un jour à l'autre : A photo plein écran (vert citron), B studio télé (bleu nuit, verre), C magazine (noir profond, rouge, serif)
const STYLES = {A: {accent: '#C6FF00', fond: '#0E3B22', fond2: '#12522D'}, B: {accent: '#4DE3FF', fond: '#060B1E', fond2: '#0D1A3D'}, C: {accent: '#E0533A', fond: '#0B0B0B', fond2: '#1A1A1A'}};
const P_SERIF = '"Playfair Display", serif';
const PLAN = 150;
const styleDu = (p: HebdoProps): 'A' | 'B' | 'C' => p.style ?? (['A', 'B', 'C'] as const)[Math.floor(Date.parse(`${p.date}T12:00:00Z`) / 86400000) % 3];
// Plan photo : la personne ou le club dont on parle, en grand, avec un fait du chapitre
const PlanPhoto: React.FC<{lf: number; k: number; ch: Chapitre; st: 'A' | 'B' | 'C'}> = ({lf, k, ch, st}) => {
  const photos: PhotoH[] = (ch as any).photos ?? [];
  const ph = photos.length ? photos[k % photos.length] : null;
  const textes = [ch.titre, ...(ch.puces ?? [])].filter(Boolean);
  const brut = textes[k % Math.max(1, textes.length)] ?? '';
  const texte = st === 'C' ? brut : brut.toUpperCase(); // magazine : casse normale, en italique
  const e = rs(lf, 0, 140), z = 1.12 + 0.1 * (lf / PLAN), dx = (k % 2 ? -1 : 1) * 40 * (lf / PLAN);
  const img = ph ? <Img src={staticFile(ph.src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 22%', transform: `scale(${z}) translateX(${dx}px)`, filter: st === 'C' ? 'grayscale(1) contrast(1.15)' : 'none'}} /> : null;
  const credit = ph ? <div style={{position: 'absolute', right: 24, top: 14, fontFamily: B, fontSize: 18, color: 'rgba(255,255,255,.75)', zIndex: 5}}>{ph.credit.length > 100 ? ph.credit.slice(0, 99) + '…' : ph.credit}</div> : null;
  const mots = texte.split(' ');
  // Sans photo libre : plan typographique, fond qui défile, mot géant en contour, texte qui arrive mot par mot
  if (!ph) return (
    <AbsoluteFill style={{background: K.gazon, overflow: 'hidden'}}>
      <AbsoluteFill style={{background: `repeating-linear-gradient(-30deg, ${K.gazon2} 0 90px, transparent 90px 180px)`, transform: `translateX(${(lf * 3) % 208}px)`, opacity: 0.8}} />
      <div style={{position: 'absolute', top: 120, left: 0, whiteSpace: 'nowrap', fontFamily: T, fontSize: 330, color: 'transparent', WebkitTextStroke: `3px ${K.lime}55`, transform: `translateX(${-300 - lf * 6}px)`}}>{`${(ch.badge ?? 'COUP D’ENVOI').toUpperCase()} · `.repeat(4)}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', padding: '0 160px', fontFamily: st === 'C' ? P_SERIF : T, fontStyle: st === 'C' ? 'italic' : 'normal', fontWeight: st === 'C' ? 800 : 400, fontSize: 110, lineHeight: 1.02, color: K.blanc}}>
        {mots.map((m, i) => <span key={i} style={{display: 'inline-block', margin: '0 16px', color: i === mots.length - 1 ? K.lime : K.blanc, opacity: pr(lf, 4 + i * 3, 12 + i * 3), transform: `translateY(${(1 - pr(lf, 4 + i * 3, 12 + i * 3)) * 70}px) scale(${1 + 0.02 * sin(lf + i * 7, 40)})`}}>{m}</span>)}
      </div>
      <div style={{position: 'absolute', left: '50%', top: 720, width: 260 * e, height: 8, background: K.lime, transform: 'translateX(-50%)'}} />
    </AbsoluteFill>);
  if (st === 'B') return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 30% 110%, #1d3a8a, ${K.noir} 70%)`}}>
      {Array.from({length: 6}, (_, i) => <div key={i} style={{position: 'absolute', left: -200 + ((lf * (4 + i) + i * 400) % 2400), top: 120 + i * 150, width: 300, height: 2, background: K.lime, opacity: 0.35}} />)}
      <div style={{position: 'absolute', left: 110, top: 150, width: 760, height: 760, borderRadius: 30, overflow: 'hidden', border: `3px solid ${K.lime}`, boxShadow: `0 0 40px ${K.lime}66`, transform: `translateX(${(1 - e) * -300}px) rotate(${(1 - e) * -4}deg)`, background: '#0d1a3d'}}>{img}</div>
      <div style={{position: 'absolute', left: 960, right: 110, top: 300, padding: '40px 46px', borderRadius: 26, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(77,227,255,.45)', opacity: e, transform: `translateY(${(1 - e) * 60}px)`}}>
        <div style={{fontFamily: S, fontWeight: 800, fontSize: 34, color: K.lime, letterSpacing: 6}}>{(ch.badge ?? '').toUpperCase()}</div>
        <div style={{fontFamily: T, fontSize: 78, lineHeight: 1.02, color: K.blanc, marginTop: 14}}>{texte}</div>
      </div>{credit}
    </AbsoluteFill>);
  if (st === 'C') return (
    <AbsoluteFill style={{background: K.noir}}>
      <div style={{position: 'absolute', right: 0, top: 0, width: 1150, height: 1080, overflow: 'hidden', clipPath: `inset(0 0 0 ${(1 - e) * 100}%)`}}>{img}<AbsoluteFill style={{background: 'linear-gradient(90deg, #0b0b0b 0%, transparent 45%)'}} /></div>
      <div style={{position: 'absolute', left: 110, top: 210, fontFamily: S, fontWeight: 800, fontSize: 30, color: K.lime, letterSpacing: 8, opacity: e}}>{(ch.badge ?? 'COUP D’ENVOI').toUpperCase()}</div>
      <div style={{position: 'absolute', left: 110, top: 270, width: 120 * e, height: 4, background: K.lime}} />
      <div style={{position: 'absolute', left: 110, top: 310, width: 900, fontFamily: P_SERIF, fontStyle: 'italic', fontWeight: 800, fontSize: 92, lineHeight: 1.04, color: '#F3EFE6'}}>
        {mots.map((m, i) => <span key={i} style={{display: 'inline-block', marginRight: 22, opacity: pr(lf, 6 + i * 3, 16 + i * 3), transform: `translateY(${(1 - pr(lf, 6 + i * 3, 16 + i * 3)) * 40}px)`}}>{m}</span>)}
      </div>{credit}
    </AbsoluteFill>);
  return (
    <AbsoluteFill style={{background: K.noir}}>
      {img}
      <AbsoluteFill style={{background: `linear-gradient(90deg, ${K.noir} 0%, ${K.noir}d9 32%, transparent 72%)`}} />
      <div style={{position: 'absolute', left: 0, top: 230, height: 70, width: 620 * e, background: K.lime, clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)', display: 'flex', alignItems: 'center', paddingLeft: 110}}>
        <span style={{fontFamily: T, fontSize: 44, color: K.noir, whiteSpace: 'nowrap'}}>{(ch.badge ?? 'COUP D’ENVOI').toUpperCase()}</span></div>
      <div style={{position: 'absolute', left: 110, top: 340, width: 860, fontFamily: T, fontSize: 104, lineHeight: 1.0, color: K.blanc}}>
        {mots.map((m, i) => <span key={i} style={{display: 'inline-block', marginRight: 24, color: i === mots.length - 1 ? K.lime : K.blanc, opacity: pr(lf, 4 + i * 3, 12 + i * 3), transform: `translateX(${(1 - pr(lf, 4 + i * 3, 12 + i * 3)) * -80}px)`}}>{m}</span>)}
      </div>{credit}
    </AbsoluteFill>);
};

// ---------- Plans qui suivent la voix, phrase par phrase ----------
// Chaque phrase dite a son écran : la phrase s'écrit en grand au rythme de la voix, et le dessin dépend de ce qu'elle dit
// (un chiffre, une source citée, une personne dont on a la photo, une question, sinon trois mises en page qui tournent).
// Une phrase longue change d'image toutes les 5 s, pour que rien ne reste figé.
const SOUS_PLAN = 150;
const VIDES = new Set(['le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'a', 'à', 'au', 'aux', 'en', 'pour', 'par', 'sur', 'dans', 'avec', 'que', 'qui', 'son', 'sa', 'ses', 'il', 'elle', 'est', 'ce', 'cette']);
type Genre = 'chiffre' | 'source' | 'personne' | 'question' | 'texte';
const genrePhrase = (t: string, photos: PhotoH[]): {g: Genre; ph?: PhotoH; nombre?: string; source?: string} => {
  const n = norm(t);
  // le nom de famille (« Fernández »), pas le prénom : « Enzo Maresca » ne doit pas montrer Enzo Fernández
  const ph = photos.find((p) => { const w = p.nom?.split(' ').at(-1) ?? ''; return w.length > 2 && n.includes(` ${norm(w).trim()} `); });
  const source = t.match(/\b[Ss]elon (?:le |la |l'|les )?([A-ZÉ][\p{L}'’ .-]{2,40}?)(?:,|\s(?:qui|le|la|les|il|elle))/u)?.[1];
  const nombre = t.match(/(?<![\p{L}\d])(\d{1,3}(?:[ .]\d{3})*(?:,\d+)?)(?![\d])/u)?.[1];
  if (ph) return {g: 'personne', ph};
  if (source) return {g: 'source', source};
  if (/\?\s*$/.test(t)) return {g: 'question'};
  if (nombre && Number(nombre.replace(/[ .]/g, '').replace(',', '.')) > 1) return {g: 'chiffre', nombre};
  return {g: 'texte'};
};
// la phrase en grand, mot par mot au rythme de la voix ; chiffres et noms propres dans la couleur de l'émission
const PhraseVive: React.FC<{texte: string; avance: number; accent: string; taille: number; police?: string; italique?: boolean; couleur?: string}> = ({texte, avance, accent, taille, police = T, italique, couleur = K.blanc}) => {
  const mots = texte.split(/\s+/).filter(Boolean);
  return (<div style={{fontFamily: police, fontStyle: italique ? 'italic' : 'normal', fontWeight: police === P_SERIF ? 800 : 400, fontSize: taille, lineHeight: 1.08, color: couleur}}>
    {mots.map((m, i) => { const vu = i / mots.length <= avance + 0.02; const fort = /\d/.test(m) || (i > 0 && /^\p{Lu}/u.test(m) && !VIDES.has(m.toLowerCase()));
      return <span key={i} style={{display: 'inline-block', marginRight: taille * 0.24, color: fort ? accent : couleur, opacity: vu ? 1 : 0.16, transform: `translateY(${vu ? 0 : 10}px)`}}>{m}</span>; })}
  </div>);
};
const ImgPlan: React.FC<{ph: PhotoH | null; lf: number; sens: number; gris?: boolean; pos?: string}> = ({ph, lf, sens, gris, pos = '50% 25%'}) => ph
  ? <Img src={staticFile(ph.src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${1.08 + 0.08 * (lf / SOUS_PLAN)}) translateX(${sens * 30 * (lf / SOUS_PLAN)}px)`, filter: gris ? 'grayscale(1) contrast(1.1)' : 'none'}} />
  : null;
// Les photos d'une phrase : celles du club qu'elle nomme ; sinon du dernier club nommé avant elle ; sinon du club du sujet.
// Une personne trouvée par son nom (« seul ») ne sort que sur les phrases qui la nomment.
const clubsNommes = (t: string, photos: PhotoH[]) => { const n = norm(t); return [...new Set(photos.filter((p) => p.club && (p.mots ?? [p.club]).some((m) => n.includes(` ${norm(m).trim()} `))).map((p) => p.club as string))]; };
const photosDePhrase = (segs: {texte: string}[], k: number, photos: PhotoH[]) => {
  const generales = photos.filter((p) => !p.seul);
  for (let j = k; j >= 0; j--) { const c = clubsNommes(segs[j]?.texte ?? '', generales); const pool = generales.filter((p) => p.club && c.includes(p.club)); if (pool.length) return pool; }
  const sujet = generales.find((p) => p.club)?.club;
  const pool = sujet ? generales.filter((p) => p.club === sujet || !p.club) : generales;
  return pool.length ? pool : photos;
};
const PlanPhrase: React.FC<{seg: {texte: string; debut: number; fin: number}; segs: {texte: string; debut: number; fin: number}[]; k: number; f: number; ch: Chapitre; st: 'A' | 'B' | 'C'; graine: number}> = ({seg, segs, k, f, ch, st, graine}) => {
  const toutes: PhotoH[] = (ch as any).photos ?? [];
  const photos = photosDePhrase(segs, k, toutes);
  const t = (f - MARGE_VOIX) / 30;
  const avance = Math.min(1, Math.max(0, (t - seg.debut) / Math.max(0.5, seg.fin - seg.debut)));
  const lf0 = f - (MARGE_VOIX + Math.round(seg.debut * 30));
  const sub = Math.max(0, Math.floor(lf0 / SOUS_PLAN)), lf = Math.max(0, lf0 - sub * SOUS_PLAN);
  const {g, ph: phNom, nombre, source} = genrePhrase(seg.texte, toutes);
  const ph = phNom && sub === 0 ? phNom : photos.length ? photos[(k + sub * 2 + graine) % photos.length] : null;
  const accent = STYLES[st].accent, e = rs(lf, 0, 140), sens = (k + sub) % 2 ? -1 : 1;
  const v = (k + graine + sub) % 3;
  const longueur = seg.texte.length, taille = longueur > 150 ? 58 : longueur > 100 ? 68 : 80;
  const credit = ph ? <div style={{position: 'absolute', right: 24, top: 14, fontFamily: B, fontSize: 18, color: 'rgba(255,255,255,.75)', zIndex: 5}}>{ph.credit.length > 100 ? ph.credit.slice(0, 99) + '…' : ph.credit}</div> : null;
  const badge = (<div style={{display: 'inline-block', background: accent, color: K.noir, fontFamily: S, fontWeight: 800, fontSize: 34, letterSpacing: 4, padding: '4px 18px', opacity: e}}>{(ch.badge ?? "COUP D'ENVOI").toUpperCase()}</div>);
  if (g === 'personne' && phNom) return (
    <AbsoluteFill style={{background: K.noir}}>
      <div style={{position: 'absolute', left: sens > 0 ? 0 : undefined, right: sens > 0 ? undefined : 0, top: 0, width: 860, height: 1080, overflow: 'hidden', clipPath: `inset(0 ${(1 - e) * 100}% 0 0)`}}><ImgPlan ph={ph} lf={lf} sens={sens} gris={st === 'C'} /></div>
      <div style={{position: 'absolute', left: sens > 0 ? 940 : 90, width: 890, top: 170}}>
        {badge}
        <div style={{fontFamily: T, fontSize: Math.min(150, 1700 / Math.max(6, (phNom.nom ?? '').length)), lineHeight: 0.95, color: accent, marginTop: 24, transform: `translateX(${(1 - e) * 200 * sens}px)`}}>{(phNom.nom ?? '').toUpperCase()}</div>
        <div style={{marginTop: 34}}><PhraseVive texte={seg.texte} avance={avance} accent={K.blanc} taille={taille * 0.62} police={B} /></div>
      </div>{credit}
    </AbsoluteFill>);
  if (g === 'chiffre' && nombre) return (
    <AbsoluteFill style={{background: K.noir}}>
      <AbsoluteFill style={{opacity: 0.35}}><ImgPlan ph={ph} lf={lf} sens={sens} gris /></AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(90deg, ${K.noir} 10%, transparent 90%)`}} />
      <div style={{position: 'absolute', left: 100, top: 150}}>{badge}</div>
      <div style={{position: 'absolute', left: 90, top: 240, fontFamily: T, fontSize: nombre.length > 4 ? 300 : 420, lineHeight: 1, color: accent, transform: `scale(${0.7 + 0.3 * e})`, transformOrigin: 'left center'}}>{nombre}</div>
      <div style={{position: 'absolute', left: 100, right: 120, top: 720}}><PhraseVive texte={seg.texte} avance={avance} accent={accent} taille={taille * 0.6} police={B} /></div>{credit}
    </AbsoluteFill>);
  if (g === 'source') return (
    <AbsoluteFill style={{background: st === 'C' ? '#F3EFE6' : K.noir}}>
      {ph && st !== 'C' ? <AbsoluteFill style={{opacity: 0.22}}><ImgPlan ph={ph} lf={lf} sens={sens} gris /></AbsoluteFill> : null}
      <div style={{position: 'absolute', left: 90, top: 40, fontFamily: P_SERIF, fontSize: 520, lineHeight: 1, color: accent, opacity: 0.5 * e}}>“</div>
      <div style={{position: 'absolute', left: 260, right: 200, top: 300}}><PhraseVive texte={seg.texte} avance={avance} accent={accent} taille={taille * 0.85} police={P_SERIF} italique couleur={st === 'C' ? '#141414' : K.blanc} /></div>
      <div style={{position: 'absolute', left: 260, top: 200, fontFamily: S, fontWeight: 800, fontSize: 38, letterSpacing: 6, color: accent, opacity: e}}>SELON {String(source).toUpperCase()}</div>{credit}
    </AbsoluteFill>);
  if (g === 'question') return (
    <AbsoluteFill style={{background: accent}}>
      <div style={{position: 'absolute', right: 40, top: -120, fontFamily: T, fontSize: 1300, lineHeight: 1, color: 'rgba(0,0,0,.12)', transform: `rotate(${8 * sin(f, 200)}deg)`}}>?</div>
      <div style={{position: 'absolute', left: 120, right: 420, top: 300}}><PhraseVive texte={seg.texte} avance={avance} accent={K.blanc} taille={taille * 1.05} couleur={K.noir} /></div>
    </AbsoluteFill>);
  if (v === 0) return (
    <AbsoluteFill style={{background: K.noir}}>
      <ImgPlan ph={ph} lf={lf} sens={sens} gris={st === 'C'} />
      <AbsoluteFill style={{background: `linear-gradient(${sens > 0 ? 90 : 270}deg, ${K.noir} 0%, ${K.noir}e6 40%, transparent 80%)`}} />
      <div style={{position: 'absolute', [sens > 0 ? 'left' : 'right']: 110, top: 200, width: 980, textAlign: sens > 0 ? 'left' : 'right'}}>{badge}<div style={{marginTop: 30}}><PhraseVive texte={seg.texte} avance={avance} accent={accent} taille={taille} /></div></div>{credit}
    </AbsoluteFill>);
  if (v === 1) return (
    <AbsoluteFill style={{background: STYLES[st].fond}}>
      <AbsoluteFill style={{background: `repeating-linear-gradient(-30deg, rgba(255,255,255,.04) 0 90px, transparent 90px 180px)`, transform: `translateX(${(f * 2) % 208}px)`}} />
      <div style={{position: 'absolute', right: 110, top: 150, width: 700, height: 780, borderRadius: 26, overflow: 'hidden', border: `4px solid ${accent}`, transform: `rotate(${(1 - e) * 6 + 2 * sens}deg) translateY(${(1 - e) * 200}px)`}}><ImgPlan ph={ph} lf={lf} sens={sens} gris={st === 'C'} /></div>
      <div style={{position: 'absolute', left: 110, top: 220, width: 960}}>{badge}<div style={{marginTop: 30}}><PhraseVive texte={seg.texte} avance={avance} accent={accent} taille={taille * 0.92} /></div></div>{credit}
    </AbsoluteFill>);
  return (
    <AbsoluteFill style={{background: K.noir}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 560, overflow: 'hidden', clipPath: `inset(0 0 ${(1 - e) * 100}% 0)`}}><ImgPlan ph={ph} lf={lf} sens={sens} gris={st === 'C'} pos="50% 20%" /><AbsoluteFill style={{background: `linear-gradient(0deg, ${K.noir}, transparent 60%)`}} /></div>
      <div style={{position: 'absolute', left: 120, right: 120, top: 520, textAlign: 'center'}}><PhraseVive texte={seg.texte} avance={avance} accent={accent} taille={taille * 0.9} /></div>{credit}
    </AbsoluteFill>);
};

// ---------- Vidéo ----------
const Chap: React.FC<{p: HebdoProps; ch: Chapitre; i: number; duree: number}> = ({p, ch, i, duree}) => {
  const f = useCurrentFrame();
  const piste = p.voix?.[i] ?? null;
  const teinte = styleDu(p) !== 'A' ? K.gazon : ch.type === 'histoire' ? '#0a2a3a' : ch.type === 'chiffres' || ch.type === 'buteurs' ? '#1a1f12' : ch.type === 'tops' ? '#10243a' : K.gazon;
  // caméra : lent zoom + dérive, pour que l'image ne soit jamais figée
  const prog = f / Math.max(1, duree);
  const cam = `scale(${1 + 0.035 * prog}) translate(${(-14 + 28 * prog)}px, ${(6 - 12 * prog)}px)`;
  // balayage de transition (comme les Shorts) au début et à la fin de chaque chapitre
  const T_ = 12;
  const entree = interpolate(f, [duree - T_, duree], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const sortie = interpolate(f, [0, T_], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const aSortie = i > 0 && f < T_, aEntree = ch.type !== 'fin' && f > duree - T_;
  const x = aSortie ? -5 + sortie * 130 : -130 + entree * 125;
  // Plans de 5 s : un plan sur deux montre une photo en grand (la personne, le club), l'autre l'écran de données qui suit la voix
  const kp = Math.floor(f / PLAN), lfp = f - kp * PLAN, dernier = Math.floor((duree - 1) / PLAN);
  const tV = (f - MARGE_VOIX) / 30;
  const segs = piste?.segments ?? [];
  // la phrase en cours, ou la dernière commencée : pendant les silences entre deux phrases, son écran reste
  // (avant, l'écran du titre revenait à chaque pause, toujours le même)
  let kSeg = -1;
  for (let k = 0; k < segs.length; k++) if (tV >= segs[k].debut - 0.05) kSeg = k;
  // chapitres de texte (dossier, histoire, en bref) : chaque phrase a son écran, sauf la première (titre du chapitre) ;
  // chapitres de données : une phrase sur deux, l'écran de données (qui suit déjà la voix) pour les autres
  const TEXTE = ['histoire', 'bref', 'fin'].includes(ch.type); // la fin aussi : ses phrases (la question) ont leur écran
  const phrasePlan = segs.length > 0 && kSeg >= 0 && ch.type !== 'intro' && (TEXTE ? kSeg > 0 : kSeg % 2 === 1);
  const photoPlan = !segs.length && kp % 2 === 1 && !(ch.type === 'intro' && kp === 0) && duree - kp * PLAN > 45;
  const debutSeg = kSeg >= 0 ? MARGE_VOIX + Math.round(segs[kSeg].debut * 30) : 0;
  const coupure = kp > 0 && lfp < 10 && !aSortie && !phrasePlan;
  return (
    <AbsoluteFill>
      <Fond f={f} teinte={teinte} photos={(ch as any).photos ?? ((ch as any).fond ? [{src: (ch as any).fond, credit: ''}] : undefined)} />
      <Dessins f={f} type={ch.id === 'enjeux' ? 'classement' : ch.type} graine={i} />
      <AbsoluteFill style={{transform: `${cam} scale(${1 + 0.04 * ((Math.floor(f / PLAN) / 2) % 2)})`, transformOrigin: (Math.floor(f / PLAN) / 2) % 2 ? '30% 40%' : '50% 50%'}}>
        {ch.type === 'intro' ? <Intro f={f} p={p} ch={ch} piste={piste} />
          : ch.type === 'resultats' ? <Resultats f={f} ch={ch} piste={piste} />
          : ch.type === 'bref' ? <Bref f={f} ch={ch} piste={piste} />
          : ch.type === 'classement' ? <Classement f={f} ch={ch} piste={piste} />
          : ch.type === 'histoire' ? <Histoire f={f} ch={ch} />
          : ch.type === 'tops' ? <Tops f={f} ch={ch} piste={piste} />
          : ch.type === 'chiffres' ? <Chiffres f={f} ch={ch} />
          : ch.type === 'buteurs' ? <Buteurs f={f} ch={ch} piste={piste} />
          : ch.type === 'prochaines' ? <Prochaines f={f} ch={ch} piste={piste} />
          : ch.type === 'agenda' ? <Agenda f={f} ch={ch} piste={piste} />
          : <Fin f={f} p={p} />}
      </AbsoluteFill>
      {ch.type !== 'intro' && ch.type !== 'fin' ? <Entete f={f} ch={ch} /> : null}
      {ch.type !== 'intro' && ch.type !== 'fin' ? <Pied source={ch.source} compte={p.compte} /> : null}
      {photoPlan ? <AbsoluteFill style={{opacity: Math.min(1, lfp / 8, (PLAN - lfp) / 8 + (kp === dernier ? 1 : 0))}}><PlanPhoto lf={lfp} k={(kp - 1) / 2} ch={ch} st={styleDu(p)} /></AbsoluteFill> : null}
      {phrasePlan ? <AbsoluteFill style={{opacity: Math.min(1, (f - debutSeg) / 6)}}><PlanPhrase seg={segs[kSeg]} segs={segs} k={kSeg} f={f} ch={ch} st={styleDu(p)} graine={i} /></AbsoluteFill> : null}
      {coupure ? <div style={{position: 'absolute', top: -60, bottom: -60, left: `${-40 + (lfp / 10) * 160}%`, width: '30%', background: K.lime, transform: 'skewX(-14deg)', opacity: 0.9}} /> : null}
      {phrasePlan ? null : <SousTitres piste={piste} f={f} />}
      {aSortie || aEntree ? (<>
        <div style={{position: 'absolute', top: -100, bottom: -100, left: `${x - 12}%`, width: '125%', background: K.blanc, transform: 'skewX(-14deg)'}} />
        <div style={{position: 'absolute', top: -100, bottom: -100, left: `${x}%`, width: '125%', background: K.lime, transform: 'skewX(-14deg)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{fontFamily: T, fontSize: 170, color: K.noir, transform: 'skewX(14deg)', whiteSpace: 'nowrap', opacity: 0.9}}>COUP D'ENVOI</div>
        </div>
      </>) : null}
    </AbsoluteFill>
  );
};

export const HebdoVideo: React.FC<HebdoProps> = (p) => {
  const st = STYLES[styleDu(p)];
  Object.assign(K, {lime: st.accent, gazon: st.fond, gazon2: st.fond2});
  const t = dureesHebdo(p.chapitres, p.voix);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: K.noir}}>
      {p.musique ? <Audio src={staticFile(p.musique)} volume={0.08} loop /> : null}
      {p.chapitres.map((ch, i) => (
        <Sequence key={ch.id} from={t.debuts[i]} durationInFrames={t.durees[i]} name={`${i + 1}. ${ch.id}`}>
          <Chap p={p} ch={ch} i={i} duree={t.durees[i]} />
          {p.voix?.[i] ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(p.voix[i]!.src)} /></Sequence> : null}
        </Sequence>
      ))}
      <div style={{position: 'absolute', top: 0, left: 0, height: 8, width: `${(frame / Math.max(1, t.total - 1)) * 100}%`, background: K.lime}} />
    </AbsoluteFill>
  );
};
