import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow/500.css';

const K = {noir: '#0A0D0B', gazon: '#0E3B22', gazon2: '#12522D', lime: '#C6FF00', rouge: '#FF3D2E', blanc: '#FFFFFF', gris: '#9DB3A5', or: '#FFC400'};
const T = '"Anton", sans-serif';
const S = '"Barlow Condensed", sans-serif';
const B = '"Barlow", sans-serif';
const NOM = "COUP D'ENVOI";

const rs = (f: number, d = 0, stiff = 140) => spring({frame: f - d, fps: 30, config: {damping: 14, stiffness: stiff, mass: 0.7}});
const pr = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

// Fond : bandes de pelouse + diagonale + lignes de terrain (remplace une photo Pexels pour la maquette)
const Pelouse: React.FC<{f: number; teinte?: string}> = ({f, teinte = K.gazon}) => (
  <AbsoluteFill style={{background: teinte}}>
    <AbsoluteFill style={{background: `repeating-linear-gradient(0deg, ${K.gazon2} 0 160px, ${teinte} 160px 320px)`, opacity: 0.55, transform: `translateY(${(f * 0.8) % 320}px)`}} />
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, transparent 30%, rgba(0,0,0,.65) 100%)'}} />
    <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.12}}>
      <circle cx="540" cy="960" r="260" stroke="#fff" strokeWidth="6" fill="none" />
      <line x1="0" y1="960" x2="1080" y2="960" stroke="#fff" strokeWidth="6" />
    </svg>
  </AbsoluteFill>
);

const Bandeau: React.FC<{f: number; label: string}> = ({f, label}) => {
  const x = (1 - rs(f, 0)) * -500;
  return (
    <div style={{position: 'absolute', top: 90, left: 0, transform: `translateX(${x}px)`, display: 'flex', alignItems: 'center'}}>
      <div style={{background: K.lime, color: K.noir, fontFamily: T, fontSize: 46, padding: '10px 36px 10px 56px', clipPath: 'polygon(0 0, 100% 0, 92% 100%, 0 100%)', letterSpacing: 2}}>{NOM}</div>
      <div style={{color: K.blanc, fontFamily: S, fontWeight: 800, fontSize: 40, marginLeft: 22, letterSpacing: 3}}>{label}</div>
    </div>
  );
};
const Pied: React.FC = () => (
  <div style={{position: 'absolute', bottom: 70, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 600, fontSize: 34, color: K.gris, letterSpacing: 2}}>
    <span>SOURCE : RMC SPORT</span><span style={{color: K.lime}}>@coupdenvoi</span>
  </div>
);

export const Intro: React.FC<{f?: number}> = ({f: fo}) => {
  const fr = useCurrentFrame(); const f = fo ?? Math.max(fr, 40);
  const a = rs(f, 0), b = rs(f, 6), c = rs(f, 12);
  return (<AbsoluteFill>
    <Pelouse f={f} />
    <div style={{position: 'absolute', top: 0, bottom: 0, left: -200, width: 1050 * a, background: K.lime, transform: 'skewX(-14deg)', opacity: 0.96}} />
    <AbsoluteFill style={{justifyContent: 'center', padding: 70}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 54, color: K.noir, letterSpacing: 6, transform: `translateX(${(1 - a) * -300}px)`}}>CE MATIN · 11 DÉC.</div>
      <div style={{fontFamily: T, fontSize: 250, lineHeight: 0.9, color: K.noir, transform: `translateX(${(1 - b) * -700}px)`}}>COUP</div>
      <div style={{fontFamily: T, fontSize: 250, lineHeight: 0.9, color: K.gazon, transform: `translateX(${(1 - c) * -900}px)`}}>D'ENVOI</div>
      <div style={{marginTop: 40, fontFamily: B, fontWeight: 500, fontSize: 48, color: K.noir, opacity: pr(f, 16, 26), maxWidth: 800}}>Le foot et le sport de l'Afrique, en 1 minute chaque matin.</div>
    </AbsoluteFill>
    <Pied />
  </AbsoluteFill>);
};

const Equipe: React.FC<{nom: string; code: string; couleur: string}> = ({nom, code, couleur}) => (
  <div style={{textAlign: 'center', width: 360}}>
    <div style={{width: 200, height: 200, borderRadius: 100, background: couleur, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: 80, color: K.blanc, border: '8px solid #fff', boxShadow: '0 12px 30px rgba(0,0,0,.5)'}}>{code}</div>
    <div style={{fontFamily: S, fontWeight: 800, fontSize: 56, color: K.blanc, marginTop: 20, letterSpacing: 2}}>{nom}</div>
  </div>
);

export const Score: React.FC<{f?: number}> = ({f: fo}) => {
  const fr = useCurrentFrame(); const f = fo ?? Math.max(fr, 60);
  const p = rs(f, 0), s1 = rs(f, 14, 200), s2 = rs(f, 24, 200);
  return (<AbsoluteFill>
    <Pelouse f={f} teinte="#0B2F1C" />
    <Bandeau f={f} label="LE RÉSULTAT" />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 44, color: K.lime, letterSpacing: 8, opacity: pr(f, 0, 8), marginBottom: 30}}>LIGUE DES CHAMPIONS · TERMINÉ</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 20, transform: `scale(${0.7 + 0.3 * p})`, opacity: p}}>
        <Equipe nom="MARSEILLE" code="OM" couleur="#1E88C8" />
        <div style={{display: 'flex', gap: 14}}>
          {[['2', s1], ['1', s2]].map(([n, s], i) => (
            <div key={i} style={{background: K.blanc, color: K.noir, fontFamily: T, fontSize: 230, width: 180, height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 14, transform: `translateY(${(1 - (s as number)) * -200}px) rotateX(${(1 - (s as number)) * 80}deg)`, boxShadow: '0 14px 0 rgba(0,0,0,.4)'}}>{n as string}</div>
          ))}
        </div>
        <Equipe nom="LENS" code="RCL" couleur="#D92B2B" />
      </div>
      <div style={{marginTop: 70, background: 'rgba(0,0,0,.55)', borderLeft: `10px solid ${K.lime}`, padding: '24px 40px', width: 880}}>
        <div style={{fontFamily: S, fontWeight: 800, fontSize: 52, color: K.blanc}}>⚽ 23' Dupont · 58' Martin · 81' Silva</div>
        <div style={{fontFamily: B, fontSize: 38, color: K.gris, marginTop: 8}}>Match fictif pour la maquette</div>
      </div>
    </AbsoluteFill>
    <Pied />
  </AbsoluteFill>);
};

export const Chiffre: React.FC<{f?: number}> = ({f: fo}) => {
  const fr = useCurrentFrame(); const f = fo ?? Math.max(fr, 70);
  const n = Math.round(pr(f, 0, 40) * 38);
  return (<AbsoluteFill>
    <AbsoluteFill style={{background: K.lime}} />
    <AbsoluteFill style={{background: `repeating-linear-gradient(-45deg, rgba(0,0,0,.06) 0 40px, transparent 40px 80px)`}} />
    <div style={{position: 'absolute', top: 90, left: 0, background: K.noir, color: K.lime, fontFamily: T, fontSize: 46, padding: '10px 56px 10px 56px', clipPath: 'polygon(0 0, 100% 0, 94% 100%, 0 100%)', letterSpacing: 2}}>{NOM} · LE CHIFFRE</div>
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{fontFamily: T, fontSize: 620, lineHeight: 0.85, color: K.noir, transform: `scale(${0.8 + 0.2 * rs(f, 0)})`}}>{n}</div>
      <div style={{fontFamily: T, fontSize: 96, color: K.noir, textAlign: 'center', padding: '0 70px', lineHeight: 1.0, marginTop: 20}}>BUTS EN 14 MATCHS</div>
      <div style={{fontFamily: B, fontWeight: 500, fontSize: 46, color: K.noir, opacity: pr(f, 30, 45), marginTop: 36, textAlign: 'center', padding: '0 90px'}}>Le meilleur attaquant de la saison, selon les chiffres de la ligue. (Exemple)</div>
    </AbsoluteFill>
    <div style={{position: 'absolute', bottom: 70, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: S, fontWeight: 800, fontSize: 34, color: K.noir, letterSpacing: 2}}><span>SOURCE : BBC SPORT</span><span>@coupdenvoi</span></div>
  </AbsoluteFill>);
};

export const Afrique: React.FC<{f?: number}> = ({f: fo}) => {
  const fr = useCurrentFrame(); const f = fo ?? Math.max(fr, 60);
  const a = rs(f, 0);
  return (<AbsoluteFill>
    <Pelouse f={f} teinte="#241006" />
    <AbsoluteFill style={{background: `linear-gradient(180deg, transparent 40%, ${K.noir} 100%)`}} />
    <Bandeau f={f} label="ÉPERVIERS & AFRIQUE" />
    <div style={{position: 'absolute', top: 260, left: 60, display: 'flex', gap: 0, transform: `scaleX(${a})`, transformOrigin: 'left'}}>
      {[K.or, '#2E8B3A', K.rouge].map((c, i) => <div key={i} style={{width: 90, height: 18, background: c}} />)}
    </div>
    <AbsoluteFill style={{justifyContent: 'flex-end', padding: '0 70px 220px'}}>
      <div style={{fontFamily: S, fontWeight: 800, fontSize: 48, color: K.or, letterSpacing: 6, opacity: pr(f, 4, 12)}}>CAN · QUALIFICATIONS</div>
      <div style={{fontFamily: T, fontSize: 150, lineHeight: 0.95, color: K.blanc, marginTop: 14, transform: `translateY(${(1 - a) * 140}px)`, opacity: a}}>LES ÉPERVIERS<br/>EN <span style={{color: K.lime}}>FINALE</span> ?</div>
      <div style={{fontFamily: B, fontWeight: 500, fontSize: 46, color: K.gris, marginTop: 30, opacity: pr(f, 18, 30)}}>Titre d'exemple : ici, une photo libre Pexels sous la couleur.</div>
    </AbsoluteFill>
    <Pied />
  </AbsoluteFill>);
};

// Petit clip : les 4 scènes d'affilée pour voir les transitions (balayage lime)
export const Clip: React.FC = () => {
  const f = useCurrentFrame();
  const scenes = [Intro, Score, Chiffre, Afrique]; const L = 38;
  const i = Math.min(3, Math.floor(f / L)); const lf = f - i * L;
  const C = scenes[i];
  const wipe = interpolate(lf, [0, 7], [0, 1], {extrapolateRight: 'clamp'});
  return (<AbsoluteFill>
    <C f={lf + 6} />
    <div style={{position: 'absolute', top: 0, bottom: 0, left: `${-30 + wipe * 160}%`, width: '40%', background: K.lime, transform: 'skewX(-14deg)', opacity: i === 0 && lf > 8 ? 0 : lf < 8 ? 1 : 0}} />
  </AbsoluteFill>);
};
