import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow/500.css';
import {calculer, MARGE_VOIX, Piste, SceneSport, Script} from './timing';
import {Frise, Duel, Compo, Classement, Joueur} from './Ecrans';

export const K = {noir: '#0A0D0B', gazon: '#0E3B22', gazon2: '#12522D', lime: '#C6FF00', rouge: '#FF3D2E', blanc: '#FFFFFF', gris: '#9DB3A5', or: '#FFC400'};
// Thèmes : chaque édition / format a sa palette et son décor (la vidéo ne se ressemble pas tous les jours)
export const THEMES: Record<string, {gazon: string; gazon2: string; lime: string; decor: 'rayures' | 'diagonale' | 'points' | 'tribune'}> = {
  stade: {gazon: '#0E3B22', gazon2: '#12522D', lime: '#C6FF00', decor: 'rayures'},
  nuit: {gazon: '#0B1530', gazon2: '#12214A', lime: '#4DE3FF', decor: 'points'},
  braise: {gazon: '#2B0F12', gazon2: '#43161B', lime: '#FFB300', decor: 'diagonale'},
  tribune: {gazon: '#14202B', gazon2: '#1D3144', lime: '#FF6B8B', decor: 'tribune'},
  aube: {gazon: '#1B1236', gazon2: '#2C1D5A', lime: '#B6FF3B', decor: 'diagonale'},
};
let DECOR: 'rayures' | 'diagonale' | 'points' | 'tribune' = 'rayures';
const T_FONT = '"Anton", sans-serif';
const T = T_FONT, S = '"Barlow Condensed", sans-serif', B = '"Barlow", sans-serif';
export type VideoProps = Script & {nom: string; compte: string; voix: (Piste | null)[] | null; musique: string | null};

const rs = (f: number, d = 0, stiff = 140) => spring({frame: f - d, fps: 30, config: {damping: 14, stiffness: stiff, mass: 0.7}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

const Pelouse: React.FC<{f: number; teinte?: string}> = ({f, teinte = K.gazon}) => (
  <AbsoluteFill style={{background: teinte}}>
    {DECOR === 'rayures' ? <AbsoluteFill style={{background: `repeating-linear-gradient(0deg, ${K.gazon2} 0 160px, ${teinte} 160px 320px)`, opacity: 0.55, transform: `translateY(${(f * 0.8) % 320}px)`}} /> : null}
    {DECOR === 'diagonale' ? <AbsoluteFill style={{background: `repeating-linear-gradient(-35deg, ${K.gazon2} 0 120px, ${teinte} 120px 240px)`, opacity: 0.6, transform: `translateX(${(f * 1.2) % 240}px)`}} /> : null}
    {DECOR === 'points' ? <AbsoluteFill style={{background: `radial-gradient(${K.gazon2} 6px, transparent 7px)`, backgroundSize: '70px 70px', opacity: 0.9, transform: `translateY(${(f * 0.6) % 70}px)`}} /> : null}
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
const Pied: React.FC<{source?: string; compte: string; sombre?: boolean}> = ({source, compte, sombre}) => (
  <div style={{position: 'absolute', bottom: 70, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 600, fontSize: 34, color: sombre ? K.noir : K.gris, letterSpacing: 2}}>
    <span>{source ? `SOURCE : ${source.toUpperCase()}` : ''}</span><span style={{color: sombre ? K.noir : K.lime}}>{compte}</span>
  </div>
);
// Sous-titres : la phrase en cours
const SousTitres: React.FC<{piste: Piste; f: number; sombre?: boolean}> = ({piste, f, sombre}) => {
  const t = (f - MARGE_VOIX) / 30;
  const seg = piste.segments?.find((s) => t >= s.debut - 0.05 && t <= s.fin + 0.25);
  if (!seg) return null;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, bottom: 170, textAlign: 'center'}}>
      <span style={{display: 'inline-block', background: sombre ? 'rgba(10,13,11,.88)' : 'rgba(0,0,0,.62)', color: K.blanc, fontFamily: B, fontWeight: 500, fontSize: 46, lineHeight: 1.25, padding: '14px 26px', borderRadius: 12}}>{seg.texte}</span>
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
  const v = props.s.variante ?? 0;
  return v === 1 ? <IntroChute {...props} /> : v === 2 ? <IntroDuel {...props} /> : v === 3 ? <IntroZoom {...props} /> : <IntroBiseau {...props} />;
};
// 1. Les mots tombent un par un, une barre de couleur souligne
const IntroChute: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const fs = tailleTitre(s.lignes);
  return (<AbsoluteFill>
    <Pelouse f={f} />
    <AbsoluteFill style={{background: 'rgba(0,0,0,.45)'}} />
    <Marque f={f} couleur={K.lime} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 60}}>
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
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 60}}>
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
    <Pelouse f={f} />
    <svg width="1080" height="1920" style={{position: 'absolute'}}>
      <circle cx="540" cy="900" r={420 + Math.sin(f / 10) * 12} stroke={K.lime} strokeWidth="14" fill="none" strokeDasharray="60 40" transform={`rotate(${f * 2} 540 900)`} opacity={pr(f, 6, 18)} />
    </svg>
    <AbsoluteFill style={{background: K.blanc, opacity: interpolate(f, [0, 8], [1, 0], {extrapolateRight: 'clamp'})}} />
    <Marque f={f} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: 60, transform: `scale(${4 - 3 * z})`, filter: `blur(${(1 - z) * 12}px)`}}>
      {s.lignes.map((l, i) => <div key={i} style={{fontFamily: T, fontSize: fs, lineHeight: 1.08, color: i === s.lignes.length - 1 ? K.lime : K.blanc, textShadow: '0 8px 30px rgba(0,0,0,.6)'}}>{l.toUpperCase()}</div>)}
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: K.blanc, letterSpacing: 8, marginTop: 24, background: 'rgba(0,0,0,.5)', padding: '6px 24px'}}>{s.surtitre.toUpperCase()}</div>
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied compte={compte} />
  </AbsoluteFill>);
};
// 0. Le biseau de couleur qui balaie l'écran (l'intro historique, avec le titre choc)
const IntroBiseau: React.FC<P & {s: Extract<SceneSport, {type: 'intro'}>}> = ({f, s, compte, piste}) => {
  const a = rs(f, 0), b = rs(f, 6), c = rs(f, 12);
  return (<AbsoluteFill>
    <Pelouse f={f} />
    <div style={{position: 'absolute', top: 0, bottom: 0, left: -200, width: 1050 * a, background: K.lime, transform: 'skewX(-14deg)'}} />
    <AbsoluteFill style={{justifyContent: 'center', padding: 70}}>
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
const Equipe: React.FC<{nom: string; code: string; couleur: string}> = ({nom, code, couleur: c0}) => { const couleur = sombre(c0); return (
  <div style={{textAlign: 'center', width: 340}}>
    <div style={{width: 200, height: 200, borderRadius: 100, background: couleur, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: code.length > 3 ? 56 : 76, color: K.blanc, border: '8px solid #fff', boxShadow: '0 12px 30px rgba(0,0,0,.5)'}}>{code}</div>
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 56, color: K.blanc, marginTop: 20, letterSpacing: 2}}>{nom.toUpperCase()}</div>
  </div>
); };
const Affiche: React.FC<P & {s: Extract<SceneSport, {type: 'affiche'}>}> = ({f, s, nom, compte, piste}) => {
  const p = rs(f, 0), v = rs(f, 16, 180);
  return (<AbsoluteFill>
    <Pelouse f={f} teinte="#0B2F1C" />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 44, color: K.lime, letterSpacing: 8, opacity: pr(f, 0, 8), marginBottom: 40, textAlign: 'center'}}>{s.competition.toUpperCase()}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 10, transform: `scale(${0.7 + 0.3 * p})`, opacity: p}}>
        <Equipe nom={s.domicile} code={s.codeD} couleur={s.couleurD} />
        {s.scoreD != null && s.scoreE != null ? (
          <div style={{display: 'flex', gap: 12}}>
            {[s.scoreD, s.scoreE].map((n, i) => { const t = rs(f, 14 + i * 10, 200); return (
              <div key={i} style={{background: K.blanc, color: K.noir, fontFamily: T, fontSize: 190, width: 150, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 14, transform: `translateY(${(1 - t) * -200}px) rotateX(${(1 - t) * 80}deg)`, boxShadow: '0 12px 0 rgba(0,0,0,.4)'}}>{n}</div>); })}
          </div>
        ) : <div style={{fontFamily: T, fontSize: 130, color: K.lime, width: 140, textAlign: 'center', transform: `scale(${0.5 + 0.5 * v})`}}>VS</div>}
        <Equipe nom={s.exterieur} code={s.codeE} couleur={s.couleurE} />
      </div>
      <div style={{marginTop: 60, background: K.blanc, color: K.noir, fontFamily: T, fontSize: 86, padding: '12px 50px', transform: `translateY(${(1 - pr(f, 18, 30)) * 120}px)`, opacity: pr(f, 18, 30)}}>{s.quand.toUpperCase()}</div>
      {s.contexte ? <div style={{marginTop: 30, fontFamily: B, fontSize: 42, color: K.gris, opacity: pr(f, 30, 44)}}>{s.contexte}</div> : null}
    </AbsoluteFill>
    {piste ? <SousTitres piste={piste} f={f} /> : null}
    <Pied source={s.source} compte={compte} />
  </AbsoluteFill>);
};

const Chiffre: React.FC<P & {s: Extract<SceneSport, {type: 'chiffre'}>}> = ({f, s, nom, compte, piste}) => {
  const n = Math.round(pr(f, 0, 30) * s.valeur);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: K.lime}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(-45deg, rgba(0,0,0,.06) 0 40px, transparent 40px 80px)'}} />
    <div style={{position: 'absolute', top: 90, left: 0, background: K.noir, color: K.lime, fontFamily: T, fontSize: 46, padding: '10px 56px', clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)', letterSpacing: 2}}>{nom.toUpperCase()} · {s.etiquette.toUpperCase()}</div>
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 120}}>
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
    <Pelouse f={f} teinte={s.afrique ? '#241006' : '#0B2F1C'} />
    <AbsoluteFill style={{background: `linear-gradient(180deg, transparent 35%, ${K.noir} 100%)`}} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    {s.afrique ? <div style={{position: 'absolute', top: 260, left: 60, display: 'flex', transform: `scaleX(${a})`, transformOrigin: 'left'}}>
      {[K.or, '#2E8B3A', K.rouge].map((c, i) => <div key={i} style={{width: 90, height: 18, background: c}} />)}</div> : null}
    <AbsoluteFill style={{justifyContent: 'flex-end', padding: '0 70px 440px'}}>
      {s.badge ? <div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: couleur, letterSpacing: 6, opacity: pr(f, 4, 12)}}>{s.badge.toUpperCase()}</div> : null}
      <div style={{fontFamily: T, fontSize: 138, lineHeight: 0.98, color: K.blanc, marginTop: 14, transform: `translateY(${(1 - a) * 140}px)`, opacity: a}}>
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
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${K.gazon2} 0%, ${K.noir} 70%)`}} />
    <Bandeau f={f} nom={nom} label={s.etiquette.toUpperCase()} />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 200}}>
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
    <Pelouse f={f} teinte={s.afrique ? '#241006' : K.gazon} />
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
    <AbsoluteFill style={{background: 'repeating-linear-gradient(-45deg, rgba(0,0,0,.06) 0 40px, transparent 40px 80px)', transform: `translateX(${(f * 1.5) % 80}px)`}} />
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
      {props.musique ? <Audio src={staticFile(props.musique)} volume={0.14} loop /> : null}
      {props.scenes.map((s, i) => (
        <Sequence key={i} from={t.debuts[i]} durationInFrames={t.durees[i]} name={`${i + 1}. ${s.type}`}>
          <Scene s={s} nom={props.nom} compte={props.compte} piste={props.voix?.[i] ?? null} duree={t.durees[i]} index={i} nInfo={props.scenes.slice(0, i).filter((x) => x.type === 'info').length} />
          {props.voix?.[i] ? <Sequence from={MARGE_VOIX}><Audio src={staticFile(props.voix[i]!.src)} /></Sequence> : null}
        </Sequence>
      ))}
      <AbsoluteFill style={{pointerEvents: 'none'}}><div style={{position: 'absolute', top: 0, left: 0, height: 10, width: `${(frame / Math.max(1, t.total - 1)) * 100}%`, background: K.lime}} /></AbsoluteFill>
      {props.statut === 'brouillon' ? <div style={{position: 'absolute', top: 40, right: 40, background: K.rouge, color: '#fff', fontFamily: S, fontWeight: 800, fontSize: 36, padding: '4px 18px'}}>BROUILLON</div> : null}
    </AbsoluteFill>
  );
};

const OUTILS = {K, T: T_FONT, S, B, Pelouse, Bandeau, Pied, SousTitres, sombre};
const Scene: React.FC<{s: SceneSport; nom: string; compte: string; piste: Piste | null; duree: number; index: number; nInfo: number}> = ({s, nom, compte, piste, duree, index, nInfo}) => {
  const f = useCurrentFrame();
  const p = {f, nom, compte, piste};
  const q = {...p, duree, o: OUTILS};
  const style = index % 3; // trois transitions qui tournent : balayage, éclair blanc, rideau vertical
  const T = 11; // durée du balayage (images)
  // le panneau lime entre par la gauche à la fin de la scène (couvre l'écran), puis sort par la droite au début de la suivante
  const entree = interpolate(f, [duree - T, duree], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  const sortie = interpolate(f, [0, T], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const aSortie = s.type !== 'intro' && f < T;
  const aEntree = s.type !== 'fin' && f > duree - T;
  const x = aSortie ? -5 + sortie * 130 : -130 + entree * 125; // en % de la largeur
  return (<AbsoluteFill>
    {s.type === 'intro' ? <Intro {...p} s={s} /> : s.type === 'affiche' ? <Affiche {...p} s={s} /> : s.type === 'chiffre' ? <Chiffre {...p} s={s} /> : s.type === 'info' ? <Info {...p} s={s} dispo={nInfo % 3} /> : s.type === 'trio' ? <Trio {...p} s={s} />
      : s.type === 'question' ? <Question {...p} s={s} /> : s.type === 'frise' ? <Frise {...q} s={s} /> : s.type === 'duel' ? <Duel {...q} s={s} /> : s.type === 'compo' ? <Compo {...q} s={s} /> : s.type === 'classement' ? <Classement {...q} s={s} /> : s.type === 'joueur' ? <Joueur {...q} s={s} /> : <Fin {...p} s={s as Extract<SceneSport, {type: 'fin'}>} />}
    {(aSortie || aEntree) && style === 1 ? <AbsoluteFill style={{background: '#fff', opacity: aSortie ? 1 - sortie : entree}} /> : null}
    {(aSortie || aEntree) && style === 2 ? <div style={{position: 'absolute', left: 0, right: 0, height: '100%', top: `${aSortie ? -sortie * 100 : (1 - entree) * 100}%`, background: K.lime, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><div style={{fontFamily: T_FONT, fontSize: 150, color: K.noir, opacity: 0.9}}>COUP D'ENVOI</div></div> : null}
    {(aSortie || aEntree) && style === 0 ? (<>
      <div style={{position: 'absolute', top: -100, bottom: -100, left: `${x - 12}%`, width: '125%', background: K.blanc, transform: 'skewX(-14deg)'}} />
      <div style={{position: 'absolute', top: -100, bottom: -100, left: `${x}%`, width: '125%', background: K.lime, transform: 'skewX(-14deg)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: T_FONT, fontSize: 170, color: K.noir, transform: 'skewX(14deg)', whiteSpace: 'nowrap', opacity: 0.9}}>COUP D'ENVOI</div>
      </div>
    </>) : null}
  </AbsoluteFill>);
};
