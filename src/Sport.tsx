import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow/500.css';
import {calculer, MARGE_VOIX, Piste, SceneSport, Script} from './timing';
import {Frise, Duel, Compo, Classement, Joueur} from './Ecrans';
import {PhotoFond, Credit, Maillot, Tribunes, Ballon} from './Vivant';
import {MODELES as SERIE12, CLAIRS as CLAIRS12, POUR_CHIFFRES as CHIFFRES12, Contenu} from './Modeles';
import {MODELES2, CLAIRS2, POUR_CHIFFRES2} from './Modeles2';
import {VARIANTES} from './Donnees2';
// 100 modèles d'écran : séries 1 et 2 (src/Modeles.tsx), puis série 3 (src/Modeles2.tsx)
const MODELES = [...SERIE12, ...MODELES2];
const CLAIRS = new Set([...CLAIRS12, ...[...CLAIRS2].map((i) => i + SERIE12.length)]);
const POUR_CHIFFRES = [...CHIFFRES12, ...POUR_CHIFFRES2.map((i) => i + SERIE12.length)];

export const K = {noir: '#0A0D0B', gazon: '#0E3B22', gazon2: '#12522D', lime: '#C6FF00', rouge: '#FF3D2E', blanc: '#FFFFFF', gris: '#9DB3A5', or: '#FFC400'};
// Thèmes : chaque édition / format a sa palette et son décor (la vidéo ne se ressemble pas tous les jours)
export const THEMES: Record<string, {gazon: string; gazon2: string; lime: string; decor: 'rayures' | 'diagonale' | 'points' | 'tribune' | 'etoiles'}> = {
  europe: {gazon: '#06103A', gazon2: '#0D1F66', lime: '#7FD8FF', decor: 'etoiles'},
  coupe: {gazon: '#1E1606', gazon2: '#33260B', lime: '#FFC83D', decor: 'diagonale'},
  stade: {gazon: '#0E3B22', gazon2: '#12522D', lime: '#C6FF00', decor: 'rayures'},
  nuit: {gazon: '#0B1530', gazon2: '#12214A', lime: '#4DE3FF', decor: 'points'},
  braise: {gazon: '#2B0F12', gazon2: '#43161B', lime: '#FFB300', decor: 'diagonale'},
  tribune: {gazon: '#14202B', gazon2: '#1D3144', lime: '#FF6B8B', decor: 'tribune'},
  aube: {gazon: '#1B1236', gazon2: '#2C1D5A', lime: '#B6FF3B', decor: 'diagonale'},
};
let DECOR: 'rayures' | 'diagonale' | 'points' | 'tribune' | 'etoiles' = 'rayures';
const T_FONT = '"Anton", sans-serif';
const T = T_FONT, S = '"Barlow Condensed", sans-serif', B = '"Barlow", sans-serif';
export type VideoProps = Script & {nom: string; compte: string; voix: (Piste | null)[] | null; voixPiste?: string | null; musique: string | null};

const rs = (f: number, d = 0, stiff = 140) => spring({frame: f - d, fps: 30, config: {damping: 14, stiffness: stiff, mass: 0.7}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

const Pelouse: React.FC<{f: number; teinte?: string}> = ({f, teinte = K.gazon}) => (
  <AbsoluteFill style={{background: teinte}}>
    {DECOR === 'rayures' ? <AbsoluteFill style={{background: `repeating-linear-gradient(0deg, ${K.gazon2} 0 160px, ${teinte} 160px 320px)`, opacity: 0.55, transform: `translateY(${(f * 0.8) % 320}px)`}} /> : null}
    {DECOR === 'diagonale' ? <AbsoluteFill style={{background: `repeating-linear-gradient(-35deg, ${K.gazon2} 0 120px, ${teinte} 120px 240px)`, opacity: 0.6, transform: `translateX(${(f * 1.2) % 240}px)`}} /> : null}
    {DECOR === 'points' ? <AbsoluteFill style={{background: `radial-gradient(${K.gazon2} 6px, transparent 7px)`, backgroundSize: '70px 70px', opacity: 0.9, transform: `translateY(${(f * 0.6) % 70}px)`}} /> : null}
    {DECOR === 'etoiles' ? <AbsoluteFill>{Array.from({length: 40}, (_, i) => { const x = (i * 137) % 1080, y = (i * 251) % 1920; const b = 0.35 + 0.65 * Math.abs(Math.sin(f / 18 + i)); return <svg key={i} width="34" height="34" viewBox="0 0 24 24" style={{position: 'absolute', left: x, top: (y + f * 0.4) % 1920, opacity: b * 0.6}}><path d="M12 2l2.9 6.9L22 9.3l-5.5 4.8L18.2 22 12 18.3 5.8 22l1.7-7.9L2 9.3l7.1-.4z" fill="#fff" /></svg>; })}</AbsoluteFill> : null}
    {DECOR === 'tribune' ? <AbsoluteFill style={{background: `repeating-linear-gradient(90deg, ${K.gazon2} 0 30px, ${teinte} 30px 90px)`, opacity: 0.5, transform: `translateY(${Math.sin(f / 25) * 30}px)`}} /> : null}
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, transparent 30%, rgba(0,0,0,.65) 100%)'}} />
    <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.12}}>
      <circle cx="540" cy="960" r="260" stroke="#fff" strokeWidth="6" fill="none" /><line x1="0" y1="960" x2="1080" y2="960" stroke="#fff" strokeWidth="6" />
    </svg>
  </AbsoluteFill>
);
const Bandeau: React.FC<{f: number; nom: string; label: string}> = ({f, nom, label}) => (
  <div style={{position: 'absolute', top: 90, left: 0, transform: `translateX(${(1 - rs(f, 0)) * -500}px)`, display: 'flex', alignItems: 'center'}}>
    <div style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 46, padding: '10px 36px 10px 56px', clipPath: 'polygon(0 0, 100% 0, 92% 100%, 0 100%)', letterSpacing: 2}}>{nom.toUpperCase()}</div>
    <div style={{color: K.blanc, fontFamily: S, fontWeight: 800, fontSize: 40, marginLeft: 22, letterSpacing: 3}}>{label}</div>
  </div>
);
// Bas de l'écran : sur mobile, YouTube, Facebook et Instagram y posent le titre, la chaîne et les boutons
// (environ 380 px en bas, 150 px à droite). Sous-titres, source et textes restent au-dessus.
const ZONE_BAS = 400;
const Pied: React.FC<{source?: string; compte: string; sombre?: boolean}> = ({source, compte, sombre}) => (
  <div style={{position: 'absolute', bottom: ZONE_BAS - 70, left: 60, right: 170, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 600, fontSize: 34, color: sombre ? K.noir : K.gris, letterSpacing: 2}}>
    <span>{source ? `SOURCE : ${source.toUpperCase()}` : ''}</span><span style={{color: sombre ? K.noir : K.lime}}>{compte}</span>
  </div>
);
// Sous-titres : la phrase en cours
const SousTitres: React.FC<{piste: Piste; f: number; sombre?: boolean}> = ({piste, f, sombre}) => {
  const t = (f - MARGE_VOIX) / 30;
  const seg = piste.segments?.find((s) => t >= s.debut - 0.05 && t <= s.fin + 0.25);
  if (!seg) return null;
  const mots = seg.texte.split(/\s+/).filter(Boolean);
  const total = mots.reduce((n, m) => n + m.length + 1, 0);
  // repères (voix Gemini) : position réelle morceau par morceau ; sinon au prorata de la phrase
  const reps = (seg as any).reperes as {c: number; n: number; t0: number; t1: number}[] | undefined;
  let car = 0;
  if (reps) for (const r of reps) { if (t >= r.t1) car = r.c + r.n; else if (t >= r.t0) car = r.c + ((t - r.t0) / Math.max(0.05, r.t1 - r.t0)) * r.n; }
  const avance = reps ? car / Math.max(1, total) : Math.max(0, Math.min(1, (t - seg.debut) / Math.max(0.3, seg.fin - seg.debut)));
  let cumul = 0;
  return (
    <div style={{position: 'absolute', left: 70, right: 170, bottom: ZONE_BAS, textAlign: 'center'}}>
      <span style={{display: 'inline-block', background: sombre ? 'rgba(10,13,11,.88)' : 'rgba(0,0,0,.62)', color: K.blanc, fontFamily: B, fontWeight: 500, fontSize: 46, lineHeight: 1.3, padding: '14px 26px', borderRadius: 12}}>
        {mots.map((m, i) => {
          const debut = cumul / total; cumul += m.length + 1; const fin = cumul / total;
          const dit = avance >= debut;
          const enCours = avance >= debut && avance < fin;
          const fort = /\d|^[A-ZÀ-Ý][a-zà-ÿ]{2,}/.test(m) && i > 0;
          return <span key={i} style={{display: 'inline-block', margin: '0 8px', opacity: dit ? 1 : 0.45, color: enCours || (dit && fort) ? K.lime : K.blanc, fontWeight: fort ? 800 : 500, transform: enCours ? 'scale(1.08) translateY(-3px)' : 'none'}}>{m}</span>;
        })}
      </span>
    </div>
  );
};

type P = {f: number; nom: string; compte: string; piste: Piste | null};

// Taille du titre choc selon la ligne la plus longue (il doit tenir dans 940 px)
const tailleTitre = (lignes: string[]) => Math.min(230, Math.floor(1700 / Math.max(4, ...lignes.map((l) => l.length))));
const Marque: React.FC<{f: number; couleur?: string}> = ({f, couleur = K.blanc}) => (
  <div style={{position: 'absolute', top: 90, left: 0, right: 0, textAlign: 'center', fontFamily: T, fontSize: 44, letterSpacing: 10, color: couleur, opacity: pr(f, 4, 14)}}>COUP D'ENVOI</div>
);
const Intro: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = (props) => {
  let v = props.s.variante ?? 0;
  if (v === 4) return <IntroJournal {...props} />;
  if (props.s.photo && (v === 0 || v === 2)) v = v === 0 ? 1 : 3; // avec une photo : intros qui la laissent voir
  return v === 1 ? <IntroChute {...props} /> : v === 2 ? <IntroDuel {...props} /> : v === 3 ? <IntroZoom {...props} /> : <IntroBiseau {...props} />;
};
// 1. Les mots tombent un par un, une barre de couleur souligne
const IntroChute: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const fs = tailleTitre(s.lignes);
  return (<AbsoluteFill>
    {s.photo ? <><PhotoFond photo={s.photo} f={f} sombre={0.5} /><AbsoluteFill style={{background: K.blanc, opacity: interpolate(f, [0, 6], [0.8, 0], {extrapolateRight: 'clamp'})}} /></> : <><Pelouse f={f} /><AbsoluteFill style={{background: 'rgba(0,0,0,.45)'}} /></>}
    <Credit photo={s.photo} f={f} />
    <Marque f={f} couleur={K.lime} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: `60px 60px ${ZONE_BAS + 60}px`}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 50, color: K.lime, letterSpacing: 8, opacity: pr(f, 0, 8), marginBottom: 20}}>{s.surtitre.toUpperCase()}</div>
      {s.lignes.map((l, i) => { const t = rs(f, 4 + i * 7, 220); return (
        <div key={i} style={{fontFamily: T, fontSize: fs, lineHeight: 1.08, color: i === 1 ? K.lime : K.blanc, transform: `translateY(${(1 - t) * -700}px) rotate(${(1 - t) * (i % 2 ? 8 : -8)}deg)`, textShadow: '0 10px 0 rgba(0,0,0,.35)'}}>{l.toUpperCase()}</div>); })}
      <div style={{height: 16, width: 700 * pr(f, 18, 34), background: K.lime, marginTop: 26, borderRadius: 8}} />
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied compte={compte} />
  </AbsoluteFill>);
};
// 2. L'écran se coupe en deux aux couleurs des deux équipes, le titre arrive au centre
const IntroDuel: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const [c1, c2] = (s.couleurs ?? [K.gazon2, K.rouge]).map(sombre);
  const o = rs(f, 0, 120), t = rs(f, 10, 160), fs = tailleTitre(s.lignes);
  return (<AbsoluteFill style={{background: K.noir}}>
    <div style={{position: 'absolute', inset: 0, background: c1, clipPath: 'polygon(0 0, 100% 0, 0 100%)', transform: `translate(${(1 - o) * -1100}px, ${(1 - o) * -600}px)`}} />
    <div style={{position: 'absolute', inset: 0, background: c2, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)', transform: `translate(${(1 - o) * 1100}px, ${(1 - o) * 600}px)`}} />
    <div style={{position: 'absolute', left: -100, right: -100, top: 955, height: 10, background: K.blanc, transform: `rotate(-60.6deg) scaleX(${o})`}} />
    <Marque f={f} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: `60px 60px ${ZONE_BAS + 60}px`}}>
      <div style={{background: K.noir, padding: '18px 40px 28px', transform: `scale(${t})`, boxShadow: '0 20px 50px rgba(0,0,0,.5)', textAlign: 'center'}}>
        <div style={{fontFamily: S, fontWeight: 800, fontSize: 44, color: K.lime, letterSpacing: 6}}>{s.surtitre.toUpperCase()}</div>
        {s.lignes.map((l, i) => <div key={i} style={{fontFamily: T, fontSize: Math.min(fs, 190), lineHeight: 1.08, color: K.blanc}}>{l.toUpperCase()}</div>)}
      </div>
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied compte={compte} />
  </AbsoluteFill>);
};
// 3. Éclair blanc, le titre arrive de très près (zoom arrière) avec un anneau qui tourne
const IntroZoom: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const z = rs(f, 2, 90), fs = tailleTitre(s.lignes);
  return (<AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.55} /> : <Pelouse f={f} />}
    <Credit photo={s.photo} f={f} />
    <svg width="1080" height="1920" style={{position: 'absolute'}}>
      <circle cx="540" cy="900" r={420 + Math.sin(f / 10) * 12} stroke={K.lime} strokeWidth="14" fill="none" strokeDasharray="60 40" transform={`rotate(${f * 2} 540 900)`} opacity={pr(f, 6, 18)} />
    </svg>
    <AbsoluteFill style={{background: K.blanc, opacity: interpolate(f, [0, 8], [1, 0], {extrapolateRight: 'clamp'})}} />
    <Marque f={f} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: `60px 60px ${ZONE_BAS + 60}px`, transform: `scale(${4 - 3 * z})`, filter: `blur(${(1 - z) * 12}px)`}}>
      {s.lignes.map((l, i) => <div key={i} style={{fontFamily: T, fontSize: fs, lineHeight: 1.08, color: i === s.lignes.length - 1 ? K.lime : K.blanc, textShadow: '0 8px 30px rgba(0,0,0,.6)'}}>{l.toUpperCase()}</div>)}
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: K.blanc, letterSpacing: 8, marginTop: 24, background: 'rgba(0,0,0,.5)', padding: '6px 24px'}}>{s.surtitre.toUpperCase()}</div>
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied compte={compte} />
  </AbsoluteFill>);
};
// 0. Le biseau de couleur qui balaie l'écran (l'intro historique, avec le titre choc)
const IntroJournal: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const a = rs(f, 0), t = rs(f, 18, 220);
  const papier = '#F2ECDF', encre = '#141414';
  return (<AbsoluteFill style={{background: papier}}>
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.03) 0 2px, transparent 2px 6px)'}} />
    <div style={{position: 'absolute', top: 120, left: 60, right: 60, borderTop: `10px solid ${encre}`, borderBottom: `3px solid ${encre}`, padding: '16px 0', textAlign: 'center', fontFamily: T, fontSize: 92, color: encre, letterSpacing: 6, opacity: pr(f, 0, 10)}}>COUP D'ENVOI</div>
    <div style={{position: 'absolute', top: 335, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 600, fontSize: 32, color: '#555', letterSpacing: 2}}><span>ÉDITION SPÉCIALE</span><span>{s.surtitre.toUpperCase()}</span></div>
    <div style={{position: 'absolute', top: 420, left: 60, right: 60, transform: `translateY(${(1 - a) * 80}px)`, opacity: a}}>
      {s.lignes.map((l, i) => <div key={i} style={{fontFamily: T, fontSize: Math.min(250, tailleTitre(s.lignes) * 1.05), lineHeight: 0.95, color: encre}}>{l.toUpperCase()}</div>)}
    </div>
    <div style={{position: 'absolute', top: 1180, left: 60, right: 60, columnCount: 2, columnGap: 40, fontFamily: B, fontSize: 30, lineHeight: 1.35, color: '#444', opacity: pr(f, 10, 24) * 0.8}}>{(piste?.segments ?? []).map((x) => x.texte).join(' ')}</div>
    <div style={{position: 'absolute', top: 1200, right: 190, transform: `rotate(-10deg) scale(${2.2 - 1.2 * t})`, opacity: t, border: `10px solid ${K.rouge}`, color: K.rouge, fontFamily: T, fontSize: 110, padding: '4px 30px', letterSpacing: 6, mixBlendMode: 'multiply'}}>SURPRISE</div>
    <Pied compte={compte} sombre />
  </AbsoluteFill>);
};

const IntroBiseau: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const a = rs(f, 0), b = rs(f, 6), c = rs(f, 12);
  return (<AbsoluteFill>
    <Pelouse f={f} />
    <div style={{position: 'absolute', top: 0, bottom: 0, left: -200, width: 1050 * a, background: K.lime, transform: 'skewX(-14deg)'}} />
    <AbsoluteFill style={{justifyContent: 'center', padding: `70px 70px ${ZONE_BAS + 160}px`}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 54, color: K.noir, letterSpacing: 6, transform: `translateX(${(1 - a) * -300}px)`}}>{s.surtitre.toUpperCase()}</div>
      {s.lignes.map((l, i) => (
        <div key={i} style={{fontFamily: T, fontSize: tailleTitre(s.lignes), lineHeight: 1.05, color: K.noir, transform: `translateX(${(1 - [b, c, c][Math.min(i, 2)]) * -900}px)`}}>{l.toUpperCase()}</div>
      ))}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} sombre /> : null}
    <Pied compte={compte} sombre />
  </AbsoluteFill>);
};

const sombre = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? ''); if (!m) return '#1A3A8F'; const n = parseInt(m[1], 16); const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.75 ? '#1A1A1A' : '#' + m[1]; };
const Equipe: React.FC<{nom: string; code: string; couleur: string; f?: number; decalage?: number}> = ({nom, code, couleur: c0, f = 0, decalage = 0}) => { return (
  <div style={{textAlign: 'center', width: 340}}>
    <div style={{display: 'flex', justifyContent: 'center'}}><Maillot couleur={c0} code={code} f={f} decalage={decalage} taille={250} /></div>
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 56, color: K.blanc, marginTop: 20, letterSpacing: 2}}>{nom.toUpperCase()}</div>
  </div>
); };
const Affiche: React.FC<P & {s: Extract<SceneSport, {type: 'affiche'}>}> = ({f, s, nom, compte, piste}) => {
  const p = rs(f, 0), v = rs(f, 16, 180);
  return (<AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.6} /> : <Tribunes f={f} couleurs={[s.couleurD, s.couleurE]} ferveur={s.scoreD != null ? 1.3 : 0.8} />}
    <Credit photo={s.photo} f={f} />
    {s.photo && s.stade ? <div style={{position: 'absolute', top: 200, left: 60, fontFamily: S, fontWeight: 600, fontSize: 36, color: K.gris, letterSpacing: 3, opacity: pr(f, 20, 34)}}>📍 {s.stade.toUpperCase()}</div> : null}
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 44, color: K.lime, letterSpacing: 8, opacity: pr(f, 0, 8), marginBottom: 40, textAlign: 'center'}}>{s.competition.toUpperCase()}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, transform: `scale(${0.7 + 0.3 * p})`, opacity: p}}>
        <Equipe nom={s.domicile} code={s.codeD} couleur={s.couleurD} f={f} />
        {s.scoreD != null && s.scoreE != null ? (
          <div style={{display: 'flex', gap: 12}}>
            {[s.scoreD, s.scoreE].map((n, i) => { const t = rs(f, 14 + i * 10, 200); return (
              <div key={i} style={{background: K.blanc, color: K.noir, fontFamily: T, fontSize: 190, width: 150, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 14, transform: `translateY(${(1 - t) * -200}px) rotateX(${(1 - t) * 80}deg)`, boxShadow: '0 12px 0 rgba(0,0,0,.4)'}}>{n}</div>); })}
          </div>
        ) : <div style={{fontFamily: T, fontSize: 130, color: K.lime, width: 140, textAlign: 'center', transform: `scale(${0.5 + 0.5 * v})`}}>VS</div>}
        <Equipe nom={s.exterieur} code={s.codeE} couleur={s.couleurE} f={f} decalage={20} />
      </div>
      <div style={{marginTop: 60, background: K.blanc, color: K.noir, fontFamily: T, fontSize: 86, padding: '12px 50px', transform: `translateY(${(1 - pr(f, 18, 30)) * 120}px)`, opacity: pr(f, 18, 30)}}>{s.quand.toUpperCase()}</div>
      {s.contexte ? <div style={{marginTop: 30, fontFamily: B, fontSize: 42, color: K.gris, opacity: pr(f, 30, 44)}}>{s.contexte}</div> : null}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

const ChiffreLed: React.FC<P & {s: Extract<SceneSport, {type: 'chiffre'}>}> = ({f, s, nom, compte, piste}) => {
  const n = Math.round(pr(f, 0, 30) * s.valeur);
  const ambre = '#FFB627';
  const led = {backgroundImage: `radial-gradient(circle, ${ambre} 38%, transparent 42%)`, backgroundSize: '14px 14px', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', textShadow: 'none', filter: `drop-shadow(0 0 12px ${ambre}aa)`} as React.CSSProperties;
  const defile = `${s.texte.toUpperCase()}  ·  ${(s.detail ?? s.texte).toUpperCase()}  ·  `;
  return (<AbsoluteFill style={{background: '#050505'}}>
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(circle, #1b1406 38%, transparent 42%)', backgroundSize: '14px 14px'}} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 380, left: 50, right: 50, height: 760, border: '8px solid #222', borderRadius: 18, boxShadow: 'inset 0 0 60px rgba(0,0,0,.9)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: T, fontSize: 560, lineHeight: 1, ...led, opacity: f % 8 < 1 && f < 20 ? 0.4 : 1}}>{n}</div>
    </div>
    <div style={{position: 'absolute', top: 1180, left: 50, right: 50, height: 130, border: '6px solid #222', borderRadius: 12, overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
      <div style={{whiteSpace: 'nowrap', fontFamily: T, fontSize: 104, letterSpacing: 6, ...led, backgroundSize: '7px 7px', transform: `translateX(${900 - ((f * 9) % (defile.length * 48 + 900))}px)`}}>{defile}{defile}</div>
    </div>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};
const Chiffre: React.FC<P & {s: Extract<SceneSport, {type: 'chiffre'}>; dispo?: number}> = ({f, s, nom, compte, piste, dispo = 0}) => {
  if (dispo % 2 === 1) return <ChiffreLed f={f} s={s} nom={nom} compte={compte} piste={piste} />;
  const n = Math.round(pr(f, 0, 30) * s.valeur);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: K.lime}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(-45deg, rgba(0,0,0,.06) 0 40px, transparent 40px 80px)'}} />
    <div style={{position: 'absolute', top: 90, left: 0, background: K.noir, color: K.lime, fontFamily: T, fontSize: 46, padding: '10px 56px', clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)', letterSpacing: 2}}>{nom.toUpperCase()} · {s.etiquette.toUpperCase()}</div>
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 300}}>
      <div style={{fontFamily: T, fontSize: 620, lineHeight: 0.85, color: K.noir, transform: `scale(${0.8 + 0.2 * rs(f, 0)})`}}>{n}</div>
      <div style={{fontFamily: T, fontSize: 96, color: K.noir, textAlign: 'center', padding: '0 70px', lineHeight: 1.0, marginTop: 20}}>{s.texte.toUpperCase()}</div>
      {s.detail ? <div style={{fontFamily: B, fontWeight: 500, fontSize: 46, color: K.noir, opacity: pr(f, 30, 45), marginTop: 30, textAlign: 'center', padding: '0 90px'}}>{s.detail}</div> : null}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} sombre /> : null}
    <Pied source={s.source} compte={compte} sombre />
  </AbsoluteFill>);
};

const Info: React.FC<P & {s: Extract<SceneSport, {type: 'info'}>; dispo?: number}> = ({f, s, nom, compte, piste, dispo = 0}) => {
  const a = rs(f, 0);
  const couleur = s.afrique ? K.or : K.lime;
  if (dispo === 1) return <InfoCentre f={f} s={s} nom={nom} compte={compte} piste={piste} couleur={couleur} />;
  if (dispo === 2) return <InfoHaut f={f} s={s} nom={nom} compte={compte} piste={piste} couleur={couleur} />;
  return (<AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.5} sens={dispo === 3 ? -1 : 1} /> : <Pelouse f={f} teinte={s.afrique ? '#241006' : '#0B2F1C'} />}
    <Credit photo={s.photo} f={f} />
    <AbsoluteFill style={{background: `linear-gradient(180deg, transparent 35%, ${K.noir} 100%)`}} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    {s.afrique ? <div style={{position: 'absolute', top: 260, left: 60, display: 'flex', transform: `scaleX(${a})`, transformOrigin: 'left'}}>
      {[K.or, '#2E8B3A', K.rouge].map((c, i) => <div key={i} style={{width: 90, height: 18, background: c}} />)}</div> : null}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: dispo === 3 ? 'flex-end' : 'flex-start', textAlign: dispo === 3 ? 'right' : 'left', padding: `0 ${dispo === 3 ? 170 : 70}px ${ZONE_BAS + 380}px 70px`}}>
      {s.badge ? <div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: couleur, letterSpacing: 6, opacity: pr(f, 4, 12)}}>{s.badge.toUpperCase()}</div> : null}
      <div style={{fontFamily: T, fontSize: 138, lineHeight: 0.98, color: K.blanc, marginTop: 14, transform: dispo === 3 ? `translateX(${(1 - a) * 500}px)` : `translateY(${(1 - a) * 140}px)`, opacity: a}}>
        {s.titre.map((l, i) => <div key={i} style={{color: i === s.surligne ? couleur : K.blanc}}>{l.toUpperCase()}</div>)}
      </div>
      {s.detail ? <div style={{fontFamily: B, fontWeight: 500, fontSize: 44, color: K.gris, marginTop: 26, opacity: pr(f, 18, 30)}}>{s.detail}</div> : null}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

// Info, mise en page « centre » : un bloc de couleur penché au milieu de l'écran
const InfoCentre: React.FC<P & {s: Extract<SceneSport, {type: 'info'}>; couleur: string}> = ({f, s, nom, compte, piste, couleur}) => {
  const a = rs(f, 0, 160);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: K.noir}} />
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.65} nb /> : <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${K.gazon2} 0%, ${K.noir} 70%)`}} />}
    <Credit photo={s.photo} f={f} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 380}}>
      {s.badge ? <div style={{fontFamily: S, fontWeight: 800, fontSize: 46, color: couleur, letterSpacing: 8, marginBottom: 26, opacity: pr(f, 4, 12)}}>{s.badge.toUpperCase()}</div> : null}
      <div style={{background: couleur, padding: '36px 56px', transform: `rotate(-3deg) scale(${0.6 + 0.4 * a})`, opacity: a, boxShadow: '0 20px 50px rgba(0,0,0,.5)', maxWidth: 960}}>
        {s.titre.map((l, i) => <div key={i} style={{fontFamily: T, fontSize: 124, lineHeight: 1.0, color: K.noir, textAlign: 'center', opacity: i === s.surligne ? 1 : 0.92, textDecoration: i === s.surligne ? 'underline' : 'none', textDecorationThickness: 8}}>{l.toUpperCase()}</div>)}
      </div>
      {s.detail ? <div style={{fontFamily: B, fontWeight: 500, fontSize: 44, color: K.gris, marginTop: 50, padding: '0 90px', textAlign: 'center', opacity: pr(f, 18, 30)}}>{s.detail}</div> : null}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};
// Info, mise en page « haut » : grande barre verticale à gauche, texte en haut, ligne par ligne
const InfoHaut: React.FC<P & {s: Extract<SceneSport, {type: 'info'}>; couleur: string}> = ({f, s, nom, compte, piste, couleur}) => (
  <AbsoluteFill>
    {s.photo ? <PhotoFond photo={s.photo} f={f} sombre={0.45} sens={-1} /> : <Pelouse f={f} teinte={s.afrique ? '#241006' : K.gazon} />}
    <Credit photo={s.photo} f={f} />
    <AbsoluteFill style={{background: `linear-gradient(0deg, transparent 40%, ${K.noir} 100%)`}} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <div style={{position: 'absolute', top: 280, left: 60, width: 22, height: 120 + s.titre.length * 150 * pr(f, 0, 16), background: couleur}} />
    <div style={{position: 'absolute', top: 300, left: 120, right: 60}}>
      {s.badge ? <div style={{fontFamily: S, fontWeight: 800, fontSize: 46, color: couleur, letterSpacing: 6, opacity: pr(f, 2, 10)}}>{s.badge.toUpperCase()}</div> : null}
      {s.titre.map((l, i) => { const b = rs(f, 4 + i * 6, 170); return <div key={i} style={{fontFamily: T, fontSize: 150, lineHeight: 1.0, color: i === s.surligne ? couleur : K.blanc, transform: `translateX(${(1 - b) * 600}px)`, opacity: b}}>{l.toUpperCase()}</div>; })}
      {s.detail ? <div style={{fontFamily: B, fontWeight: 500, fontSize: 44, color: K.gris, marginTop: 30, opacity: pr(f, 20, 32)}}>{s.detail}</div> : null}
    </div>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>
);

const Trio: React.FC<P & {s: Extract<SceneSport, {type: 'trio'}>}> = ({f, s, nom, compte, piste}) => (
  <AbsoluteFill>
    <Pelouse f={f} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <AbsoluteFill style={{justifyContent: 'center', padding: '0 70px 120px', gap: 46}}>
      {s.elements.slice(0, 3).map((e, i) => {
        const a = rs(f, 6 + i * 14);
        return (<div key={i} style={{display: 'flex', alignItems: 'center', gap: 36, transform: `translateX(${(1 - a) * 900}px)`, opacity: a, background: 'rgba(0,0,0,.45)', borderLeft: `14px solid ${K.lime}`, padding: '26px 34px'}}>
          <div style={{fontFamily: T, fontSize: 210, lineHeight: 0.9, color: K.lime, minWidth: 260, textAlign: 'center'}}>{Math.round(pr(f, 10 + i * 14, 40 + i * 14) * e.valeur)}</div>
          <div style={{fontFamily: T, fontSize: 70, lineHeight: 1.0, color: K.blanc}}>{e.texte.toUpperCase()}</div>
        </div>);
      })}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>
);

const Question: React.FC<P & {s: Extract<SceneSport, {type: 'question'}>}> = ({f, s, nom, compte, piste}) => {
  const a = rs(f, 0);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: K.lime}} />
    {s.photo ? <AbsoluteFill style={{opacity: 0.35, mixBlendMode: 'multiply'}}><PhotoFond photo={s.photo} f={f} sombre={0} nb /></AbsoluteFill> : null}
    <AbsoluteFill style={{background: 'repeating-linear-gradient(-45deg, rgba(0,0,0,.06) 0 40px, transparent 40px 80px)', transform: `translateX(${(f * 1.5) % 80}px)`}} />
    <Credit photo={s.photo} f={f} clair />
    <div style={{position: 'absolute', top: 90, left: 0, background: K.noir, color: K.lime, fontFamily: T, fontSize: 46, padding: '10px 56px', clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)', letterSpacing: 4}}>{s.etiquette.toUpperCase()}</div>
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 70px 160px', textAlign: 'center'}}>
      <div style={{fontFamily: T, fontSize: 130, lineHeight: 1.0, color: K.noir, transform: `scale(${0.8 + 0.2 * a}) rotate(${(1 - a) * -4}deg)`}}>{s.question.toUpperCase()}</div>
      {(s.options ?? []).slice(0, 3).map((o, i) => (
        <div key={i} style={{marginTop: 30, background: K.noir, color: K.lime, fontFamily: T, fontSize: 70, padding: '8px 40px', opacity: pr(f, 24 + i * 10, 36 + i * 10), transform: `translateY(${(1 - pr(f, 24 + i * 10, 36 + i * 10)) * 60}px)`}}>{o.toUpperCase()}</div>
      ))}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} sombre /> : null}
    <Pied compte={compte} sombre />
  </AbsoluteFill>);
};

const Fin: React.FC<P & {s: Extract<SceneSport, {type: 'fin'}>}> = ({f, s, nom, compte, piste}) => {
  const a = rs(f, 0);
  const q = (s as any).question as string | undefined;
  if (q) {
    // Une vraie question posée : étiquette « LE DÉBAT », la question en grand, une bulle de commentaire qui pulse, puis le compte
    const taille = q.length > 90 ? 64 : q.length > 60 ? 74 : 86;
    const bulle = rs(f, 22);
    return (<AbsoluteFill>
      <Pelouse f={f} />
      <AbsoluteFill style={{background: 'rgba(5,10,8,.55)'}} />
      <div style={{position: 'absolute', top: 300, left: 70, right: 70}}>
        <div style={{display: 'inline-block', background: K.lime, color: K.noir, fontFamily: T, fontSize: 64, padding: '6px 34px', letterSpacing: 3, transform: `translateX(${(1 - a) * -400}px)`, clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)'}}>LE DÉBAT</div>
        <div style={{marginTop: 50, position: 'relative', background: '#fff', color: K.noir, borderRadius: 34, padding: '44px 150px 50px 50px', fontFamily: S, fontWeight: 800, fontSize: taille, lineHeight: 1.12, opacity: pr(f, 4, 14), transform: `scale(${0.92 + 0.08 * rs(f, 4)})`, boxShadow: '0 20px 60px rgba(0,0,0,.45)'}}>
          {q}
          <div style={{position: 'absolute', left: 90, bottom: -46, width: 0, height: 0, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderTop: '50px solid #fff'}} />
          <div style={{position: 'absolute', right: -26, top: -60, fontFamily: T, fontSize: 210, color: K.lime, lineHeight: 1, transform: `rotate(${12 + 4 * Math.sin(f / 9)}deg)`, textShadow: '0 6px 0 rgba(0,0,0,.35)'}}>?</div>
        </div>
        <div style={{marginTop: 90, display: 'flex', alignItems: 'center', gap: 26, opacity: bulle, transform: `translateY(${(1 - bulle) * 40}px)`}}>
          <svg width={110} height={100} viewBox="0 0 24 24" style={{transform: `scale(${1 + 0.06 * Math.sin(f / 6)})`}}><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill={K.lime} /><circle cx="8" cy="10.5" r="1.4" fill={K.noir} /><circle cx="12" cy="10.5" r="1.4" fill={K.noir} /><circle cx="16" cy="10.5" r="1.4" fill={K.noir} /></svg>
          <div style={{fontFamily: T, fontSize: 60, color: K.blanc, letterSpacing: 2, whiteSpace: 'nowrap'}}>TA RÉPONSE EN COMMENTAIRE</div>
        </div>
      </div>
      <div style={{position: 'absolute', bottom: ZONE_BAS + 240, left: 0, right: 0, textAlign: 'center', opacity: pr(f, 34, 46)}}>
        <span style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 70, padding: '8px 44px'}}>{compte}</span>
        <div style={{marginTop: 22, fontFamily: S, fontWeight: 800, fontSize: 44, color: K.lime, letterSpacing: 5}}>{nom.toUpperCase()} · {(Array.isArray(s.titre) ? (s.titre as string[]).join(' ') : s.titre).toUpperCase()}</div>
      </div>
      {/* la question est déjà à l'écran : sous-titres seulement pour l'invitation qui suit */}
      {piste ? <SousTitres piste={{...piste, segments: (piste.segments ?? []).filter((x) => !x.texte.includes('?') && !q.includes(x.texte.trim()))}} f={f} /> : null}
    </AbsoluteFill>);
  }
  return (<AbsoluteFill>
    <Pelouse f={f} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', textAlign: 'center'}}>
      <div style={{fontFamily: T, fontSize: 200, lineHeight: 0.95, color: K.blanc, transform: `scale(${0.7 + 0.3 * a})`}}>{(Array.isArray(s.titre) ? (s.titre as string[]).join(' ') : s.titre).toUpperCase()}</div>
      <div style={{marginTop: 50, background: K.lime, color: K.noir, fontFamily: T, fontSize: 80, padding: '10px 50px', opacity: pr(f, 10, 20)}}>{compte}</div>
      <div style={{marginTop: 30, fontFamily: S, fontWeight: 800, fontSize: 54, color: K.lime, letterSpacing: 6, opacity: pr(f, 16, 28)}}>{nom.toUpperCase()} · TON FOOT, TOUS LES JOURS</div>
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
  </AbsoluteFill>);
};

export const SportVideo: React.FC<VideoProps> = (props) => {
  const t = calculer(props.scenes, props.voix);
  const frame = useCurrentFrame();
  const theme = THEMES[props.theme ?? 'stade'] ?? THEMES.stade;
  Object.assign(K, {gazon: theme.gazon, gazon2: theme.gazon2, lime: theme.lime}); DECOR = theme.decor;
  return (
    <AbsoluteFill style={{backgroundColor: K.noir}}>
      {props.musique ? <Audio src={staticFile(props.musique)} volume={0.14} /> : null}
      {props.voixPiste ? <Audio src={staticFile(props.voixPiste)} /> : null}
      {props.scenes.map((s, i) => (
        <Sequence key={i} from={t.debuts[i]} durationInFrames={t.durees[i]} name={`${i + 1}. ${s.type}`}>
          <Scene s={s} nom={props.nom} compte={props.compte} piste={props.voix?.[i] ?? null} duree={t.durees[i]} index={i} nInfo={i + (Number(String(props.date ?? '').slice(8, 10)) || 0)} date={props.date} modele={(s as any).modele ?? (props as any).modele} />
          {props.voix?.[i] && !props.voixPiste ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(props.voix[i]!.src)} /></Sequence> : null}
        </Sequence>
      ))}
      <AbsoluteFill style={{pointerEvents: 'none'}}><div style={{position: 'absolute', top: 0, left: 0, height: 10, width: `${(frame / Math.max(1, t.total - 1)) * 100}%`, background: K.lime}} /></AbsoluteFill>
      {props.statut === 'brouillon' ? <div style={{position: 'absolute', top: 40, right: 40, background: K.rouge, color: '#fff', fontFamily: S, fontWeight: 800, fontSize: 36, padding: '4px 18px'}}>BROUILLON</div> : null}
    </AbsoluteFill>
  );
};

const OUTILS = {K, T: T_FONT, S, B, Pelouse, Bandeau, Pied, SousTitres, sombre};
// Un des 100 modèles d'écran (src/Modeles.tsx et src/Modeles2.tsx), avec le bandeau, le crédit photo, les sous-titres et la source
const coupe = (t: string, n = 20) => { const out: string[] = []; let l = ''; for (const m of t.split(' ')) { if ((l + ' ' + m).trim().length > n && l) { out.push(l); l = m; } else l = (l + ' ' + m).trim(); } if (l) out.push(l); return out; };
const ModeleScene: React.FC<P & {s: any; m: number; date?: string}> = ({f, s, nom, compte, piste, m, date}) => {
  const c: Contenu = s.type === 'chiffre'
    ? {etiquette: s.etiquette, badge: s.etiquette, lignes: [String(s.valeur), ...coupe(s.texte).slice(0, 2)], surligne: 0, detail: s.detail, photo: s.photo, date}
    : {etiquette: s.etiquette, badge: s.badge, lignes: s.titre, surligne: s.surligne ?? -1, detail: s.detail, photo: s.photo, date};
  const Mod = MODELES[m % MODELES.length], clair = CLAIRS.has(m % MODELES.length);
  return (<AbsoluteFill style={{background: K.noir}}>
    <Mod f={f} c={c} a={s.afrique ? K.or : K.lime} K={K} />
    <Credit photo={s.photo} f={f} clair={clair} />
    <Bandeau f={f} nom={nom} label={clair ? '' : s.etiquette.toUpperCase()} />
    {piste ? <SousTitres piste={piste} f={f} sombre={clair} /> : null}
    <Pied source={s.source} compte={compte} sombre={clair} />
  </AbsoluteFill>);
};
// Choix de l'écran : sur 104 mises en page (les 4 d'origine et les 100 modèles), sans répétition dans une même vidéo,
// et un départ différent chaque jour. « modele » (dans le script) force un modèle précis, pour les aperçus.
const Scene: React.FC<{s: SceneSport; nom: string; compte: string; piste: Piste | null; duree: number; index: number; nInfo: number; date?: string; modele?: number}> = ({s, nom, compte, piste, duree, index, nInfo, date, modele}) => {
  const jour = nInfo - index, choixInfo = modele ?? (jour * 7 + index * 11) % (4 + MODELES.length), choixChiffre = (jour + index) % 4;
  const f = useCurrentFrame();
  const p = {f, nom, compte, piste};
  const q = {...p, duree, o: OUTILS};
  const style = index % 4; // quatre transitions qui tournent : balayage, éclair blanc, rideau vertical, ballon
  const styleSortie = (index + 3) % 4; // l'entrée d'une scène termine la transition commencée par la précédente
  const T = 11; // durée du balayage (images)
  // le panneau lime entre par la gauche à la fin de la scène (couvre l'écran), puis sort par la droite au début de la suivante
  const entree = interpolate(f, [duree - T, duree], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const sortie = interpolate(f, [0, T], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const aSortie = s.type !== 'intro' && f < T;
  const aEntree = s.type !== 'fin' && f > duree - T;
  const x = aSortie ? -5 + sortie * 130 : -130 + entree * 125; // en % de la largeur
  // écrans de données (score, film du match, stats, classement, homme du match) : l'écran d'origine ou un des 21 dessins,
  // tiré selon le jour et la place de la scène. « variante » (dans le script) force un dessin précis : 0 = écran d'origine.
  const jeu = VARIANTES[s.type];
  const variante = jeu ? ((s as any).variante as number | undefined) ?? (jour * 3 + index * 2) % (jeu.length + 1) : 0;
  const V = variante ? jeu?.[variante - 1] : undefined;
  return (<AbsoluteFill>
    {V ? <V {...q} s={s} /> : s.type === 'intro' ? <Intro {...p} s={s} /> : s.type === 'affiche' ? <Affiche {...p} s={s} /> : s.type === 'chiffre' ? (modele !== undefined || choixChiffre >= 2 ? <ModeleScene {...p} s={s} m={modele ?? POUR_CHIFFRES[(jour * 3 + index) % POUR_CHIFFRES.length]} date={date} /> : <Chiffre {...p} s={s} dispo={nInfo} />)
      : s.type === 'info' ? (choixInfo >= 4 ? <ModeleScene {...p} s={s} m={choixInfo - 4} date={date} /> : <Info {...p} s={s} dispo={choixInfo} />) : s.type === 'trio' ? <Trio {...p} s={s} />
      : s.type === 'question' ? <Question {...p} s={s} /> : s.type === 'frise' ? <Frise {...q} s={s} /> : s.type === 'duel' ? <Duel {...q} s={s} /> : s.type === 'compo' ? <Compo {...q} s={s} /> : s.type === 'classement' ? <Classement {...q} s={s} /> : s.type === 'joueur' ? <Joueur {...q} s={s} /> : <Fin {...p} s={s as Extract<SceneSport, {type: 'fin'}>} />}
    {((aSortie && styleSortie === 3) || (aEntree && style === 3)) ? (() => { const p = aSortie ? 1 : entree; const xB = -200 + p * 1480; return (<>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.max(0, xB + 60), background: K.lime, opacity: aSortie ? 1 - sortie : 1}} />
      <div style={{position: 'absolute', left: xB - 70, top: 890}}><Ballon taille={140} angle={p * 900} /></div></>); })() : null}
    {(aSortie ? styleSortie : style) === 1 && (aSortie || aEntree) ? <AbsoluteFill style={{background: '#fff', opacity: aSortie ? 1 - sortie : entree}} /> : null}
    {(aSortie ? styleSortie : style) === 2 && (aSortie || aEntree) ? <div style={{position: 'absolute', left: 0, right: 0, height: '100%', top: `${aSortie ? -sortie * 100 : (1 - entree) * 100}%`, background: K.lime, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><div style={{fontFamily: T_FONT, fontSize: 150, color: K.noir, opacity: 0.9}}>COUP D'ENVOI</div></div> : null}
    {(aSortie ? styleSortie : style) === 0 && (aSortie || aEntree) ? (<>
      <div style={{position: 'absolute', top: -100, bottom: -100, left: `${x - 12}%`, width: '125%', background: K.blanc, transform: 'skewX(-14deg)'}} />
      <div style={{position: 'absolute', top: -100, bottom: -100, left: `${x}%`, width: '125%', background: K.lime, transform: 'skewX(-14deg)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: T_FONT, fontSize: 170, color: K.noir, transform: 'skewX(14deg)', whiteSpace: 'nowrap', opacity: 0.9}}>COUP D'ENVOI</div>
      </div>
    </>) : null}
  </AbsoluteFill>);
};
