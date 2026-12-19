// Éléments « vivants » : photos libres (Wikimedia) en mouvement, maillots dessinés, tribunes animées, ballon.
// Tout est dessiné par le code, sauf les photos, qui sont sous licence libre et créditées à l'écran.
import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile} from 'remotion';

export type Photo = {src: string; credit: string};
const BARLOW = '"Barlow Condensed", sans-serif';

// Photo plein écran avec un lent zoom et un léger glissement (effet « Ken Burns »), assombrie pour lire le texte
export const PhotoFond: React.FC<{photo: Photo; f: number; duree?: number; sombre?: number; teinte?: string; nb?: boolean; sens?: number}> = ({photo, f, duree = 240, sombre = 0.55, teinte, nb, sens = 1}) => {
  const t = Math.min(1, f / Math.max(60, duree));
  const zoom = 1.08 + 0.12 * t;
  const x = sens * (-2 + 4 * t);
  return (<AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
    <Img src={staticFile(photo.src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom}) translateX(${x}%)`, filter: nb ? 'grayscale(1) contrast(1.15)' : 'saturate(1.1)'}} />
    {teinte ? <AbsoluteFill style={{background: teinte, mixBlendMode: 'multiply', opacity: 0.5}} /> : null}
    <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(0,0,0,${sombre * 0.7}) 0%, rgba(0,0,0,${sombre * 0.5}) 40%, rgba(0,0,0,${Math.min(0.95, sombre + 0.3)}) 100%)`}} />
  </AbsoluteFill>);
};

// Crédit de la photo (obligatoire pour les licences CC BY et CC BY-SA), discret, le long du bord droit
export const Credit: React.FC<{photo?: Photo; f: number; clair?: boolean}> = ({photo, f, clair}) => photo ? (
  <div style={{position: 'absolute', right: 18, top: 260, transformOrigin: 'right top', transform: 'rotate(-90deg) translateX(0) translateY(-100%)', whiteSpace: 'nowrap', fontFamily: BARLOW, fontWeight: 600, fontSize: 22, letterSpacing: 1, color: clair ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)', opacity: interpolate(f, [6, 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
    {photo.credit.length > 90 ? photo.credit.slice(0, 89) + '…' : photo.credit}
  </div>
) : null;

// Maillot dessiné aux couleurs du club (pas de logo : aucun problème de droits), qui flotte légèrement
const clair = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? ''); if (!m) return false; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.6; };
export const Maillot: React.FC<{couleur: string; code: string; f: number; decalage?: number; taille?: number}> = ({couleur, code, f, decalage = 0, taille = 260}) => {
  const c = /^#?[0-9a-f]{6}$/i.test(couleur ?? '') ? (couleur.startsWith('#') ? couleur : `#${couleur}`) : '#1A3A8F';
  const texte = clair(c) ? '#111' : '#fff';
  const bord = clair(c) ? '#111' : '#fff';
  const flotte = Math.sin((f + decalage) / 14) * 4;
  return (<svg width={taille} height={taille} viewBox="0 0 200 200" style={{transform: `translateY(${flotte}px) rotate(${flotte * 0.6}deg)`, filter: 'drop-shadow(0 14px 22px rgba(0,0,0,.55))'}}>
    <path d="M62 18 L84 10 Q100 26 116 10 L138 18 L186 46 L168 88 L146 78 L146 188 L54 188 L54 78 L32 88 L14 46 Z" fill={c} stroke={bord} strokeWidth="5" strokeLinejoin="round" />
    <path d="M84 10 Q100 34 116 10" fill="none" stroke={bord} strokeWidth="6" />
    <path d="M54 78 L54 188 L146 188 L146 78" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="12" />
    <text x="100" y="138" textAnchor="middle" fontFamily='"Anton", sans-serif' fontSize={code.length > 3 ? 40 : 52} fill={texte}>{code}</text>
  </svg>);
};

// Tribunes en silhouette : des rangées de supporters qui sautent, écharpes aux couleurs des deux clubs, fumigènes
export const Tribunes: React.FC<{f: number; couleurs: string[]; ferveur?: number}> = ({f, couleurs, ferveur = 1}) => {
  const rangs = [0, 1, 2, 3];
  return (<AbsoluteFill style={{overflow: 'hidden'}}>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #05070a 0%, #0c1420 55%, #111a14 100%)'}} />
    {/* projecteurs */}
    {[160, 920].map((x, i) => <div key={i} style={{position: 'absolute', left: x - 260, top: -200, width: 520, height: 1300, background: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.22), transparent 65%)', transform: `rotate(${(i ? -1 : 1) * (14 + Math.sin(f / 40) * 3)}deg)`}} />)}
    {/* fumigènes */}
    {couleurs.slice(0, 2).map((c, i) => <div key={`fum${i}`} style={{position: 'absolute', left: i ? 640 : 80, bottom: 560 + Math.sin((f + i * 30) / 25) * 20, width: 420, height: 420, borderRadius: '50%', background: `radial-gradient(circle, ${c}88, transparent 70%)`, filter: 'blur(30px)', transform: `scale(${1 + 0.15 * Math.sin((f + i * 20) / 18)})`}} />)}
    {rangs.map((r) => {
      const y = 1180 + r * 150;
      return (<div key={r} style={{position: 'absolute', left: -40, right: -40, top: y, height: 400}}>
        {Array.from({length: 16}, (_, k) => {
          const saut = Math.max(0, Math.sin((f * (0.22 + ((k * 7 + r * 3) % 5) * 0.02)) + k * 1.7 + r)) * 26 * ferveur;
          const x = k * 72 + (r % 2) * 36;
          const echarpe = (k + r) % 3 === 0;
          const c = couleurs[(k + r) % couleurs.length] ?? '#fff';
          return (<div key={k} style={{position: 'absolute', left: x, top: -saut, width: 64}}>
            <div style={{width: 34, height: 34, borderRadius: 17, background: '#020304', margin: '0 auto'}} />
            <div style={{width: 60, height: 120, borderRadius: '26px 26px 0 0', background: '#020304', marginTop: 4}} />
            {echarpe ? <div style={{position: 'absolute', left: -14, top: -30 - Math.abs(Math.sin(f / 6 + k)) * 14, width: 92, height: 16, background: `repeating-linear-gradient(90deg, ${c} 0 16px, #fff 16px 26px)`, transform: `rotate(${Math.sin(f / 5 + k) * 12}deg)`}} /> : null}
          </div>);
        })}
      </div>);
    })}
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, transparent 30%, rgba(0,0,0,.55) 100%)'}} />
  </AbsoluteFill>);
};

// Ballon dessiné (motif classique noir et blanc) ; tourne selon `angle`
export const Ballon: React.FC<{taille?: number; angle?: number}> = ({taille = 90, angle = 0}) => (
  <svg width={taille} height={taille} viewBox="0 0 100 100" style={{transform: `rotate(${angle}deg)`, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}}>
    <circle cx="50" cy="50" r="47" fill="#fff" stroke="#111" strokeWidth="3" />
    <polygon points="50,30 66,42 60,61 40,61 34,42" fill="#111" />
    {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a} 50 50)`}><line x1="50" y1="30" x2="50" y2="12" stroke="#111" strokeWidth="3" /><path d="M38 6 L50 12 L62 6 L58 -2 L42 -2 Z" fill="#111" transform="translate(0 4)" /></g>)}
  </svg>
);
